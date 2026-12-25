import type { Lesson } from '../core/lesson'

const handler = { django: ['CreditsView.get'], express: ['credits'] }

export const fetchModes = {
  id: 'fetch-modes',
  title: 'Avoid N+1 queries with fetch modes',
  files: {
    django: {
      'views.py': `from django.db import models
from django.http import JsonResponse
from django.views import View
from .models import Book

class CreditsView(View):
    def get(self, request):
        rows = Book.objects.order_by("pk")
        rows = rows.fetch_mode(models.FETCH_PEERS)
        books = list(rows)
        names = [
            book.author.name for book in books
        ]
        return JsonResponse({"authors": names})`,
    },
    express: {
      'app.mjs': `// App query service, one SELECT per call
import { catalog } from './catalog.mjs'

async function credits(req, res) {
  const books = await catalog.booksById()
  const ids = books.map(b => b.authorId)
  const authors = await catalog.authorsByIds(ids)
  const names = books.map(book =>
    authors.get(book.authorId).name
  )
  res.json({ authors: names })
}

app.get('/credits/', credits)`,
    },
  },
  initialRequest: { method: 'GET', path: '/credits/', params: {} },
  bridge: {
    django: 'rows.fetch_mode(models.FETCH_PEERS)',
    express: 'await catalog.authorsByIds(ids)',
    explanation: 'Django 6.1 batches related rows on first access. In JS you schedule that batch yourself. The illustrative catalog service belongs to the app. Express supplies the HTTP handler.',
  },
  steps: [
    {
      active: {
        django: { file: 'views.py', start: 6, end: 7 },
        express: { file: 'app.mjs', start: 14, end: 14 },
      },
      callStack: { django: [], express: [] },
      diff: {},
      sqlCount: 0,
      explanation: 'GET /credits/ lists three books in primary key order. Each has a different author and no relations are cached. The counter shows cumulative SQL statements per stack.',
    },
    {
      active: {
        django: { file: 'views.py', start: 8, end: 9 },
        express: { file: 'app.mjs', start: 4, end: 4 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'Building a QuerySet and choosing FETCH_PEERS still costs zero queries. The Express handler will use our catalog service to make each database round trip explicit.',
      predict: {
        prompt: 'How many SELECTs have run just after list(rows) finishes?',
        options: ['Zero', 'One for the books', 'Two for books and authors'],
        answerIndex: 1,
      },
    },
    {
      active: {
        django: { file: 'views.py', start: 10, end: 10 },
        express: { file: 'app.mjs', start: 5, end: 5 },
      },
      callStack: { django: [...handler.django, 'list'], express: [...handler.express, 'catalog.booksById'] },
      diff: {},
      sqlCount: 1,
      explanation: 'Query 1 loads all three books, including their author IDs. list() evaluates the QuerySet. The service returns equivalent rows. Neither side has read an author name yet.',
    },
    {
      active: {
        django: { file: 'views.py', start: 11, end: 12 },
        express: { file: 'app.mjs', start: 6, end: 6 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 1,
      explanation: 'Python starts the comprehension with the first book. JS collects the three IDs in memory. Pause just before the first related object lookup.',
      predict: {
        prompt: 'With models.FETCH_RAISE instead of FETCH_PEERS, what would the first book.author do?',
        options: ['Load one author', 'Fetch all three authors', 'Raise FieldFetchBlocked before query 2'],
        answerIndex: 2,
      },
    },
    {
      active: {
        django: { file: 'views.py', start: 12, end: 12 },
        express: { file: 'app.mjs', start: 7, end: 7 },
      },
      callStack: { django: [...handler.django, 'book.author'], express: [...handler.express, 'catalog.authorsByIds'] },
      diff: {},
      sqlCount: 2,
      explanation: 'FETCH_RAISE would block the implicit fetch with FieldFetchBlocked at one query. Here FETCH_PEERS loads authors for all three books on first access. Query 2 in JS uses WHERE id IN (…) and returns a Map keyed by ID.',
    },
    {
      active: {
        django: { file: 'views.py', start: 12, end: 13 },
        express: { file: 'app.mjs', start: 8, end: 10 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 2,
      explanation: 'The remaining books use cached authors. JS looks up each name in the Map. With the default models.FETCH_ONE, each uncached book would fetch its own author, giving 1 + 3 = 4 queries. Awaiting a lookup per book repeats that mistake.',
    },
    {
      active: {
        django: { file: 'views.py', start: 14, end: 14 },
        express: { file: 'app.mjs', start: 11, end: 11 },
      },
      callStack: handler,
      diff: { response: { status: 200, body: { authors: ['Ada', 'Grace', 'Lin'] } } },
      sqlCount: 2,
      explanation: 'Both handlers return names in book order. Serializing the completed list adds no SQL, so the final count stays at two.',
    },
  ],
} as const satisfies Lesson
