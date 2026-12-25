import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import express from 'express'

const { fetch, AbortSignal, URL } = globalThis

async function serve(t, app) {
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server[Symbol.asyncDispose]())
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  return async (path, options) => {
    const response = await fetch(base + path, { signal: AbortSignal.timeout(5000), ...options })
    const body = response.headers.get('content-type')?.includes('application/json')
      ? await response.json() : await response.text()
    return { status: response.status, body }
  }
}

test('01 — capture req.params.name', async t => {
  const app = express()
  app.get('/hello/:name/', (req, res) => {
    res.json({ greeting: `Hello, ${req.params.name}!` })
  })
  const request = await serve(t, app)
  assert.deepEqual(await request('/hello/Ada/'), { status: 200, body: { greeting: 'Hello, Ada!' } })
})

test('02 — middleware order and early return (lesson 400 and a 401 variant)', async t => {
  for (const status of [400, 401]) {
    const app = express()
    const calls = []
    app.use((req, res, next) => {
      calls.push('readRegion')
      req.region = req.get('X-Region')
      next()
    })
    app.use((req, res, next) => {
      calls.push('requireRegion')
      if (!req.region) return res.status(status).json({ error: 'Region required' })
      next()
    })
    app.get('/prices/', (req, res) => {
      calls.push('prices')
      res.json({ region: req.region })
    })
    const request = await serve(t, app)
    assert.deepEqual(await request('/prices/'), { status, body: { error: 'Region required' } })
    assert.deepEqual(calls, ['readRegion', 'requireRegion'])
    calls.length = 0
    assert.deepEqual(await request('/prices/', { headers: { 'X-Region': 'EU' } }),
      { status: 200, body: { region: 'EU' } })
    assert.deepEqual(calls, ['readRegion', 'requireRegion', 'prices'])
  }
})

test('03 — express.json() must precede the handler', async t => {
  const app = express()
  const bodies = []
  function preview(req, res) {
    bodies.push(req.body)
    const title = req.body?.title
    if (typeof title !== 'string') return res.status(422).json({ error: 'Expected a title' })
    res.json({ title: title.trim() })
  }
  app.post('/before/', preview)
  app.use(express.json())
  app.post('/preview/', preview)
  const request = await serve(t, app)
  const post = (path, title) => request(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title }),
  })
  const invalid = { status: 422, body: { error: 'Expected a title' } }
  assert.deepEqual(await post('/before/', 'Ada'), invalid)
  assert.deepEqual(await post('/preview/', 42), invalid)
  assert.deepEqual(await post('/preview/', ' Ada '), { status: 200, body: { title: 'Ada' } })
  assert.deepEqual(bodies, [undefined, { title: 42 }, { title: ' Ada ' }])
})

test('04 — read-only req.query getter and simple parser', async t => {
  const app = express()
  assert.equal(app.get('query parser'), 'simple')
  app.get('/search/', (req, res) => {
    const query = req.query
    assert.throws(() => { req.query = {} }, TypeError)
    assert.equal(query.sort, undefined)
    const order = query['sort[by]'].toLowerCase()
    // The getter has no setter, but its result is a fresh, writable object.
    query['sort[by]'] = 'edited'
    assert.equal(req.query['sort[by]'], 'TITLE')
    res.json({ tags: query.tag, order })
  })
  const request = await serve(t, app)
  assert.deepEqual(await request('/search/?tag=js&tag=py&sort%5Bby%5D=TITLE'),
    { status: 200, body: { tags: ['js', 'py'], order: 'title' } })
})

test('05 — named wildcards and first matching route', async t => {
  const app = express()
  const health = (req, res) => res.send('healthy')
  const page = (req, res) => {
    if (req.path === '/Guides/Intro') assert.deepEqual(req.params.splat, ['Guides', 'Intro'])
    res.json({ page: req.params.splat.join('/').toLowerCase() })
  }
  assert.throws(() => app.get('/*', page), error => error.constructor.name === 'PathError')
  app.get('/health', health)
  app.get('/*splat', page)
  const request = await serve(t, app)
  assert.deepEqual(await request('/health'), { status: 200, body: 'healthy' })
  assert.deepEqual(await request('/Guides/Intro'), { status: 200, body: { page: 'guides/intro' } })
  assert.equal((await request('/')).status, 404)

  const reversed = express()
  reversed.get('/*splat', page)
  reversed.get('/health', health)
  reversed.get('/{*splat}', (req, res) => res.json(req.params))
  const fallback = await serve(t, reversed)
  assert.deepEqual(await fallback('/health'), { status: 200, body: { page: 'health' } })
  assert.deepEqual(await fallback('/'), { status: 200, body: {} })
})

test('06 — async rejection reaches four-argument error middleware', async t => {
  const app = express()
  app.get('/report/', async (req, res) => {
    const text = await readFile(new URL('./daily.txt', import.meta.url), 'utf8')
    res.json({ text })
  })
  app.use((err, req, res, next) => {
    if (err.code !== 'ENOENT') return next(err)
    assert.throws(() => res.status(err.code), TypeError)
    res.status(404).json({ error: 'Report missing' })
  })
  const request = await serve(t, app)
  assert.deepEqual(await request('/report/'), { status: 404, body: { error: 'Report missing' } })
})

// Lessons 07–08 count calls to illustrative JS services. Express provides no ORM.
test('07 — JS catalog batches three authors in two service calls', async t => {
  const calls = []
  const catalog = {
    async booksById() {
      calls.push('books')
      return [{ authorId: 3 }, { authorId: 1 }, { authorId: 2 }]
    },
    async authorsByIds(ids) {
      calls.push(ids)
      const names = new Map([[1, 'Grace'], [2, 'Lin'], [3, 'Ada']])
      return new Map(ids.map(id => [id, { name: names.get(id) }]))
    },
  }
  const app = express()
  app.get('/credits/', async (req, res) => {
    const books = await catalog.booksById()
    const authors = await catalog.authorsByIds(books.map(book => book.authorId))
    res.json({ authors: books.map(book => authors.get(book.authorId).name) })
  })
  const request = await serve(t, app)
  assert.deepEqual(await request('/credits/'), { status: 200, body: { authors: ['Ada', 'Grace', 'Lin'] } })
  assert.deepEqual(calls, ['books', [3, 1, 2]])
})

test('08 — login guard and owner-scoped JS delete service', async t => {
  const app = express()
  let user
  const owners = new Map([['7', 12]])
  const calls = []
  async function deleteOwned(pk, ownerId) {
    calls.push([pk, ownerId])
    if (owners.get(pk) === ownerId) owners.delete(pk)
  }
  function requireLogin(req, res, next) {
    if (!req.user) return res.status(403).end()
    next()
  }
  app.use((req, res, next) => {
    req.user = user
    next()
  })
  app.delete('/projects/:pk/', requireLogin, async (req, res) => {
    await deleteOwned(req.params.pk, req.user.id)
    res.status(204).end()
  })
  const request = await serve(t, app)
  const remove = () => request('/projects/7/', { method: 'DELETE' })
  assert.deepEqual(await remove(), { status: 403, body: '' })
  assert.deepEqual(calls, [])
  user = { id: 13 }
  assert.deepEqual(await remove(), { status: 204, body: '' })
  assert.equal(owners.has('7'), true)
  user = { id: 12 }
  assert.deepEqual(await remove(), { status: 204, body: '' })
  assert.equal(owners.has('7'), false)
  assert.deepEqual(calls, [['7', 13], ['7', 12]])
})
