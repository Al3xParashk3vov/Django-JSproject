import type { Lesson } from '../core/lesson'

const handler = { django: ['ReportView.get'], express: ['report'] }
const failure = { django: handler.django, express: ['reportError'] }

export const asyncErrors = {
  id: 'async-errors',
  title: 'Handle a rejected async request',
  files: {
    django: {
      'views.py': `from asyncio import to_thread
from pathlib import Path
from django.http import JsonResponse
from django.views import View

class ReportView(View):
    async def get(self, request):
        path = Path("daily.txt")
        try:
            text = await to_thread(path.read_text)
        except FileNotFoundError:
            error = {"error": "Report missing"}
            return JsonResponse(error, status=404)
        return JsonResponse({"text": text})`,
    },
    express: {
      'app.mjs': `import { readFile } from 'node:fs/promises'

async function report(req, res) {
  const path = 'daily.txt'
  const text = await readFile(path, 'utf8')
  res.json({ text })
}

function reportError(err, req, res, next) {
  if (err.code !== 'ENOENT') return next(err)
  const error = { error: 'Report missing' }
  res.status(404).json(error)
}

app.get('/report/', report)
app.use(reportError)`,
    },
  },
  initialRequest: { method: 'GET', path: '/report/', params: {} },
  bridge: {
    django: 'except FileNotFoundError',
    express: 'function reportError(err, req, res, next)',
    explanation: 'A local except block can handle a failed await. In Express 5 a rejection that escapes the async handler reaches error middleware registered after the route.',
  },
  steps: [
    {
      active: {
        django: { file: 'views.py', start: 6, end: 8 },
        express: { file: 'app.mjs', start: 3, end: 4 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'GET /report/ reaches the async get() method or the report callback. Both want daily.txt, which has yet to be generated.',
    },
    {
      active: {
        django: { file: 'views.py', start: 9, end: 10 },
        express: { file: 'app.mjs', start: 5, end: 5 },
      },
      callStack: { django: [...handler.django, 'to_thread'], express: [...handler.express, 'readFile'] },
      diff: {},
      sqlCount: 0,
      explanation: 'Python moves the blocking read to a worker thread. Node returns a promise. Each handler suspends at await while the file system looks for the report.',
      predict: {
        prompt: 'The read fails. How does reportError receive the failure?',
        options: ['Express 5 forwards the rejected handler promise', 'It needs a wrapper around report', 'It runs after res.json sends text'],
        answerIndex: 0,
      },
    },
    {
      active: {
        django: { file: 'views.py', start: 11, end: 11 },
        express: { file: 'app.mjs', start: 16, end: 16 },
      },
      callStack: { django: handler.django, express: [] },
      diff: {},
      sqlCount: 0,
      explanation: 'Python catches FileNotFoundError. In JS the failed await exits report before res.json(). Express 5 forwards the rejection as if the route called next(err), with no wrapper needed.',
    },
    {
      active: {
        django: { file: 'views.py', start: 11, end: 12 },
        express: { file: 'app.mjs', start: 9, end: 11 },
      },
      callStack: failure,
      diff: {},
      sqlCount: 0,
      explanation: 'Express recognizes error middleware by all four parameters. ENOENT means the file is missing. Other failures pass to next(err), just as other Python exceptions escape this except block.',
      predict: {
        prompt: 'What if the last line used res.status(err.code) for ENOENT?',
        options: ['Express maps the code to 404', 'res.status() throws a TypeError', 'Express sends 200'],
        answerIndex: 1,
      },
    },
    {
      active: {
        django: { file: 'views.py', start: 13, end: 13 },
        express: { file: 'app.mjs', start: 12, end: 12 },
      },
      callStack: failure,
      diff: { response: { status: 404, body: { error: 'Report missing' } } },
      sqlCount: 0,
      explanation: 'Express 5 requires an integer status. Passing the string ENOENT would throw a TypeError. Both handlers explicitly map this missing file to HTTP 404.',
    },
  ],
} as const satisfies Lesson
