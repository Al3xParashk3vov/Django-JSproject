import type { Lesson } from '../core/lesson'

const handler = { django: ['SearchView.get'], express: ['search'] }

export const queryStrings = {
  id: 'query-strings',
  title: 'Read query strings without mutation',
  files: {
    django: {
      'views.py': `class SearchView(View):
    def get(self, request):
        query = request.GET
        tags = query.getlist("tag")
        raw = query.get("sort[by]", "date")
        order = raw.lower()
        return JsonResponse({
            "tags": tags, "order": order,
        })`,
    },
    express: {
      'app.mjs': `app.get('/search/', search)

function search(req, res) {
  const query = req.query
  const tags = [].concat(query.tag ?? [])
  const value = query['sort[by]']
  const raw = Array.isArray(value)
    ? value.at(-1) : value ?? 'date'
  const order = raw.toLowerCase()
  res.json({ tags, order })
}`,
    },
  },
  initialRequest: {
    method: 'GET', path: '/search/?tag=js&tag=py&sort%5Bby%5D=TITLE', params: {},
  },
  bridge: {
    django: 'request.GET.getlist("tag")',
    express: 'req.query.tag',
    explanation: 'Django gives you an immutable QueryDict in a normal request. Express 5 exposes a read-only getter. Keep normalized values in local variables so other code can still read the original input.',
  },
  steps: [
    {
      active: {
        django: { file: 'views.py', start: 1, end: 2 },
        express: { file: 'app.mjs', start: 1, end: 1 },
      },
      callStack: { django: [], express: [] },
      diff: {},
      sqlCount: 0,
      explanation: 'The route matches /search/. Everything after the question mark belongs to the query string, so the route parameters stay empty.',
    },
    {
      active: {
        django: { file: 'views.py', start: 3, end: 3 },
        express: { file: 'app.mjs', start: 3, end: 4 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'Read the query once. Django gives you a QueryDict. The Express getter runs the default simple parser on the query string.',
      predict: {
        prompt: 'What do query.get("tag") in Django and query.tag in JS give here?',
        options: ['Both give "py"', 'Both give ["js", "py"]', 'Django gives "py", JS gives ["js", "py"]'],
        answerIndex: 2,
      },
    },
    {
      active: {
        django: { file: 'views.py', start: 4, end: 4 },
        express: { file: 'app.mjs', start: 5, end: 5 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'Django get() takes the last value. getlist() keeps both. The simple parser already groups repeated keys into an array. concat also handles a single string, and ?? supplies an empty list for a missing tag.',
      predict: {
        prompt: 'Which expression reads TITLE with the simple parser?',
        options: ["query['sort[by]']", 'query.sort.by', 'query.by'],
        answerIndex: 0,
      },
    },
    {
      active: {
        django: { file: 'views.py', start: 5, end: 5 },
        express: { file: 'app.mjs', start: 6, end: 8 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'The encoded brackets decode to a literal key, sort[by]. The parser builds no nested object. If this key repeats, at(-1) selects the last value just like Django get().',
    },
    {
      active: {
        django: { file: 'views.py', start: 6, end: 6 },
        express: { file: 'app.mjs', start: 9, end: 9 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'Both handlers lowercase TITLE locally. Django requires a copy for edits. Express has no req.query setter, and reading the getter again parses the URL afresh.',
    },
    {
      active: {
        django: { file: 'views.py', start: 7, end: 9 },
        express: { file: 'app.mjs', start: 10, end: 10 },
      },
      callStack: handler,
      diff: { response: { status: 200, body: { tags: ['js', 'py'], order: 'title' } } },
      sqlCount: 0,
      explanation: 'The response preserves both tags in their original order. Only the derived sort value changed case.',
    },
  ],
} as const satisfies Lesson
