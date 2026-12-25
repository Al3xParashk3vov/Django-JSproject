import type { Lesson } from '../core/lesson'

const reader = { django: ['ReadRegion.__call__'], express: ['readRegion'] }
const guard = {
  django: [...reader.django, 'RequireRegion.__call__'],
  express: [...reader.express, 'requireRegion'],
}

export const middleware = {
  id: 'middleware',
  title: 'Short-circuit a middleware chain',
  files: {
    django: {
      'middleware.py': `from django.http import JsonResponse

class ReadRegion:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.region = request.headers.get("X-Region")
        return self.get_response(request)

class RequireRegion:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if not request.region:
            error = {"error": "Region required"}
            return JsonResponse(error, status=400)
        return self.get_response(request)`,
    },
    express: {
      'app.mjs': `function readRegion(req, res, next) {
  req.region = req.get('X-Region')
  next()
}

function requireRegion(req, res, next) {
  if (!req.region) {
    const error = { error: 'Region required' }
    return res.status(400).json(error)
  }
  next()
}

app.use(readRegion)
app.use(requireRegion)
app.get('/prices/', prices)`,
    },
  },
  initialRequest: { method: 'GET', path: '/prices/', params: {} },
  bridge: {
    django: 'return self.get_response(request)',
    express: 'next()',
    explanation: 'Middleware order matters. Django hands a response back through each wrapper. Express next() passes control onward without giving you a completed response.',
  },
  steps: [
    {
      active: {
        django: { file: 'middleware.py', start: 7, end: 7 },
        express: { file: 'app.mjs', start: 14, end: 15 },
      },
      callStack: { django: reader.django, express: [] },
      diff: {},
      sqlCount: 0,
      explanation: 'A pricing request arrives without X-Region. Django lists ReadRegion before RequireRegion in MIDDLEWARE. The two app.use() calls established the same order at startup.',
    },
    {
      active: {
        django: { file: 'middleware.py', start: 8, end: 8 },
        express: { file: 'app.mjs', start: 1, end: 2 },
      },
      callStack: reader,
      diff: {},
      sqlCount: 0,
      explanation: 'The reader stores the missing header on the request. Python gets None and JavaScript gets undefined. Neither reader has sent a response.',
      predict: {
        prompt: 'What if readRegion ends here without next()?',
        options: ['Express calls requireRegion automatically', 'The request hangs', 'Express sends a 400'],
        answerIndex: 1,
      },
    },
    {
      active: {
        django: { file: 'middleware.py', start: 9, end: 9 },
        express: { file: 'app.mjs', start: 3, end: 3 },
      },
      callStack: reader,
      diff: {},
      sqlCount: 0,
      explanation: 'Finishing a JS function alone leaves the client waiting. Calling next() runs the guard, just as calling get_response enters the next Django layer.',
    },
    {
      active: {
        django: { file: 'middleware.py', start: 15, end: 17 },
        express: { file: 'app.mjs', start: 6, end: 8 },
      },
      callStack: guard,
      diff: {},
      sqlCount: 0,
      explanation: 'Both missing values pass the negative test. The guard builds an error before the prices handler can run.',
      predict: {
        prompt: 'If you remove only return before res.status(400), what happens?',
        options: ['The guard sends the error and still calls next()', 'Sending JSON exits the function'],
        answerIndex: 0,
      },
    },
    {
      active: {
        django: { file: 'middleware.py', start: 18, end: 18 },
        express: { file: 'app.mjs', start: 9, end: 9 },
      },
      callStack: guard,
      diff: { response: { status: 400, body: { error: 'Region required' } } },
      sqlCount: 0,
      explanation: 'res.json() sends the error. The return skips the next() below it, preventing a second response. Django returns the 400 through ReadRegion without calling the view.',
    },
  ],
} as const satisfies Lesson
