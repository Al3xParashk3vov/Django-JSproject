import type { Lesson } from '../core/lesson'

const handler = { django: ['PreviewView.post'], express: ['preview'] }

export const jsonBody = {
  id: 'json-body',
  title: 'Validate a POST JSON body',
  files: {
    django: {
      'views.py': `import json
from django.http import JsonResponse
from django.views import View

class PreviewView(View):
    def post(self, request):
        try:
            data = json.loads(request.body)
        except ValueError:
            return JsonResponse({}, status=400)

        title = None
        if isinstance(data, dict):
            title = data.get("title")
        if not isinstance(title, str):
            error = {"error": "Expected a title"}
            return JsonResponse(error, status=422)
        return JsonResponse({"title": title.strip()})`,
    },
    express: {
      'app.mjs': `app.use(express.json())
app.post('/preview/', preview)

function preview(req, res) {
  const title = req.body?.title
  if (typeof title !== 'string') {
    const error = { error: 'Expected a title' }
    return res.status(422).json(error)
  }
  res.json({ title: title.trim() })
}`,
    },
  },
  initialRequest: { method: 'POST', path: '/preview/', params: {} },
  bridge: {
    django: 'json.loads(request.body)',
    express: 'app.use(express.json())',
    explanation: 'JSON body parsing moves out of post() and into middleware. The handler still owns validation, even when the parser succeeds.',
  },
  steps: [
    {
      active: {
        django: { file: 'views.py', start: 5, end: 6 },
        express: { file: 'app.mjs', start: 1, end: 2 },
      },
      callStack: { django: handler.django, express: [] },
      diff: {},
      sqlCount: 0,
      explanation: 'The client posts {"title": 42} with Content-Type application/json. Django dispatches to post(). Express reaches the parser registered ahead of the route.',
    },
    {
      active: {
        django: { file: 'views.py', start: 7, end: 8 },
        express: { file: 'app.mjs', start: 1, end: 1 },
      },
      callStack: { django: handler.django, express: ['express.json'] },
      diff: {},
      sqlCount: 0,
      explanation: 'Express 5 leaves req.body undefined until middleware parses it. Here the media type matches, so express.json() decodes the bytes. Django reads request.body directly because request.POST holds form data.',
      predict: {
        prompt: 'If the route ran before the only parser, what would req.body be?',
        options: ['An empty object', 'The raw JSON string', 'undefined'],
        answerIndex: 2,
      },
    },
    {
      active: {
        django: { file: 'views.py', start: 12, end: 14 },
        express: { file: 'app.mjs', start: 4, end: 5 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'The JSON is well formed. Django finds a dictionary and Express passes the decoded object to preview. Both read 42. The ?. operator also lets JS handle a missing body safely.',
      predict: {
        prompt: 'What happens to 42 before the response?',
        options: ['The parser converts it to "42"', 'The type check rejects it', 'trim() throws'],
        answerIndex: 1,
      },
    },
    {
      active: {
        django: { file: 'views.py', start: 15, end: 16 },
        express: { file: 'app.mjs', start: 6, end: 7 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'JSON preserves numbers. typeof title is "number", so the guard catches the same mistake as the Python isinstance check before either string method runs.',
    },
    {
      active: {
        django: { file: 'views.py', start: 17, end: 17 },
        express: { file: 'app.mjs', start: 8, end: 8 },
      },
      callStack: handler,
      diff: { response: { status: 422, body: { error: 'Expected a title' } } },
      sqlCount: 0,
      explanation: 'This endpoint uses 422 for a valid JSON document with an invalid field. The early return keeps both handlers out of the success branch.',
    },
  ],
} as const satisfies Lesson
