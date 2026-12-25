import type { Lesson } from '../lesson'

const handler = { django: ['HelloView.get'], express: ['hello'] }

export const validLesson = {
  id: 'hello',
  title: 'Read a route parameter',
  files: {
    django: {
      'urls.py': `from django.http import JsonResponse
from django.urls import path
from django.views import View

class HelloView(View):
    def get(self, request, name):
        greeting = f"Hello, {name}!"
        return JsonResponse({"greeting": greeting})

urlpatterns = [path("hello/<str:name>/", HelloView.as_view())]`,
    },
    express: {
      'app.mjs': `import express from 'express'
const app = express()

function hello(req, res) {
  const greeting = 'Hello, ' + req.params.name + '!'
  res.json({ greeting })
}

app.get('/hello/:name/', hello)`,
    },
  },
  initialRequest: { method: 'GET', path: '/hello/Ada/', params: {} },
  bridge: {
    django: 'get(self, request, name)',
    express: 'req.params.name',
    explanation: 'Django passes the captured name as a keyword argument. Express puts it on req.params.',
  },
  steps: [
    {
      active: {
        django: { file: 'urls.py', start: 10, end: 10 },
        express: { file: 'app.mjs', start: 9, end: 9 },
      },
      callStack: { django: [], express: [] },
      diff: {},
      sqlCount: 0,
      explanation: 'The GET request matches the registered greeting route.',
    },
    {
      active: {
        django: { file: 'urls.py', start: 5, end: 6 },
        express: { file: 'app.mjs', start: 4, end: 4 },
      },
      callStack: handler,
      diff: { request: { params: { name: 'Ada' } } },
      sqlCount: 0,
      explanation: 'The handler receives Ada from the URL.',
    },
    {
      active: {
        django: { file: 'urls.py', start: 7, end: 7 },
        express: { file: 'app.mjs', start: 5, end: 5 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'Both handlers build the same greeting.',
      predict: {
        prompt: 'What value will greeting hold?',
        options: ['Hello, name!', 'Hello, Ada!'],
        answerIndex: 1,
      },
    },
    {
      active: {
        django: { file: 'urls.py', start: 8, end: 8 },
        express: { file: 'app.mjs', start: 6, end: 6 },
      },
      callStack: handler,
      diff: { response: { status: 200, body: { greeting: 'Hello, Ada!' } } },
      sqlCount: 0,
      explanation: 'The response carries the greeting as JSON.',
    },
  ],
} as const satisfies Lesson
