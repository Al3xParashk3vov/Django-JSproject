import type { Lesson } from '../core/lesson'

const routing = { django: [], express: [] }
const handler = { django: ['page'], express: ['page'] }

export const wildcards = {
  id: 'wildcards',
  title: 'Order routes before a named wildcard',
  files: {
    django: {
      'urls.py': `from django.http import JsonResponse
from django.urls import path
from .views import health

def page(request, splat):
    slug = splat.lower()
    return JsonResponse({"page": slug})

urlpatterns = [
    path("health", health),
    path("<path:splat>", page),
]`,
    },
    express: {
      'app.mjs': `import { health } from './health.mjs'

function page(req, res) {
  const path = req.params.splat.join('/')
  const slug = path.toLowerCase()
  res.json({ page: slug })
}

app.get('/health', health)
app.get('/*splat', page)`,
    },
  },
  initialRequest: { method: 'GET', path: '/Guides/Intro', params: {} },
  bridge: {
    django: 'path("<path:splat>", page)',
    express: "app.get('/*splat', page)",
    explanation: 'Both routers try paths in order. Django passes one string across slashes. Express 5 requires a wildcard name and gives the handler an array of segments.',
  },
  steps: [
    {
      active: {
        django: { file: 'urls.py', start: 9, end: 12 },
        express: { file: 'app.mjs', start: 9, end: 10 },
      },
      callStack: routing,
      diff: {},
      sqlCount: 0,
      explanation: 'GET /Guides/Intro arrives. Read urlpatterns from the top, then read the app.get() registrations in the same direction. The position of the function definitions above them makes no difference.',
    },
    {
      active: {
        django: { file: 'urls.py', start: 10, end: 10 },
        express: { file: 'app.mjs', start: 9, end: 9 },
      },
      callStack: routing,
      diff: {},
      sqlCount: 0,
      explanation: 'The routers check the health endpoint first. /Guides/Intro misses it, so they continue to the next registered pattern.',
      predict: {
        prompt: 'If page were registered first, who would answer GET /health?',
        options: ['health because the literal path is more specific', 'page in both stacks', 'Only Django would use page'],
        answerIndex: 1,
      },
    },
    {
      active: {
        django: { file: 'urls.py', start: 11, end: 11 },
        express: { file: 'app.mjs', start: 10, end: 10 },
      },
      callStack: routing,
      diff: {},
      sqlCount: 0,
      explanation: 'Django stops at the first match. Express page sends JSON without calling next(), so a later health handler would never run. Here the fallback matches both segments.',
      predict: {
        prompt: 'What would happen for GET / with these patterns?',
        options: ['page receives an empty array in Express', 'Both call health', 'Neither fallback matches'],
        answerIndex: 2,
      },
    },
    {
      active: {
        django: { file: 'urls.py', start: 5, end: 5 },
        express: { file: 'app.mjs', start: 3, end: 3 },
      },
      callStack: handler,
      diff: { request: { params: { splat: 'Guides/Intro' } } },
      sqlCount: 0,
      explanation: 'Both patterns require a nonempty path. To include / in Express, use /{*splat} and handle an absent splat. For this request the trace shows the capture as text, while JS receives ["Guides", "Intro"].',
    },
    {
      active: {
        django: { file: 'urls.py', start: 6, end: 6 },
        express: { file: 'app.mjs', start: 4, end: 5 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'Django already has the slash in its string. JS joins the two segments with a slash before lowercasing, so both produce guides/intro.',
    },
    {
      active: {
        django: { file: 'urls.py', start: 7, end: 7 },
        express: { file: 'app.mjs', start: 6, end: 6 },
      },
      callStack: handler,
      diff: { response: { status: 200, body: { page: 'guides/intro' } } },
      sqlCount: 0,
      explanation: 'The page handler sends the normalized slug. The original URL and its mixed-case capture stay intact.',
    },
  ],
} as const satisfies Lesson
