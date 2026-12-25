import type { Lesson } from '../core/lesson'

const guard = { django: ['ProjectView.delete'], express: ['requireLogin'] }
const handler = { django: guard.django, express: ['requireLogin', 'remove'] }

export const deletion = {
  id: 'deletion',
  title: 'Guard a delete before cascading',
  files: {
    django: {
      'views.py': `from django.http import HttpResponse
from django.views import View
from .models import Project

class ProjectView(View):
    def delete(self, request, pk):
        user = request.user
        if not user.is_authenticated:
            return HttpResponse(status=403)

        owned = Project.objects.filter(
            pk=pk, owner_id=user.pk,
        )
        owned.delete()
        return HttpResponse(status=204)`,
      'models.py': `class Task(models.Model):
    project = models.ForeignKey(
        Project, on_delete=models.DB_CASCADE,
    )`,
    },
    express: {
      'app.mjs': `// App service, tasks have ON DELETE CASCADE
import { projects } from './projects.mjs'

function requireLogin(req, res, next) {
  if (!req.user) return res.status(403).end()
  next()
}

async function remove(req, res) {
  const { pk } = req.params
  const ownerId = req.user.id
  await projects.deleteOwned(pk, ownerId)
  res.status(204).end()
}

app.delete('/projects/:pk/', requireLogin, remove)`,
    },
  },
  initialRequest: { method: 'DELETE', path: '/projects/7/', params: {} },
  bridge: {
    django: 'owned.delete() with models.DB_CASCADE',
    express: 'await projects.deleteOwned(pk, ownerId)',
    explanation: 'Place authentication guards before destructive work. The illustrative projects service issues an owner-scoped DELETE. The database handles dependent rows in both apps.',
  },
  steps: [
    {
      active: {
        django: { file: 'views.py', start: 5, end: 6 },
        express: { file: 'app.mjs', start: 16, end: 16 },
      },
      callStack: { django: [], express: [] },
      diff: { request: { params: { pk: '7' } } },
      sqlCount: 0,
      explanation: 'DELETE /projects/7/ matches the project route. Earlier authentication middleware has already resolved user 12, who owns project 7. Count data statements from here, excluding transaction control.',
    },
    {
      active: {
        django: { file: 'views.py', start: 7, end: 8 },
        express: { file: 'app.mjs', start: 4, end: 5 },
      },
      callStack: guard,
      diff: {},
      sqlCount: 0,
      explanation: 'Express runs callbacks in registration order. A handler that ends the response never reaches a later guard. Here an anonymous request would stop at 403 before either app touches the project.',
      predict: {
        prompt: 'If remove came before requireLogin, would the guard protect the delete?',
        options: ['Yes, Express runs guards first', 'No, the first callback can delete before any guard runs'],
        answerIndex: 1,
      },
    },
    {
      active: {
        django: { file: 'views.py', start: 11, end: 11 },
        express: { file: 'app.mjs', start: 6, end: 6 },
      },
      callStack: guard,
      diff: {},
      sqlCount: 0,
      explanation: 'User 12 passes. Python falls through to the ownership filter. Express needs an explicit next() to enter remove.',
    },
    {
      active: {
        django: { file: 'views.py', start: 11, end: 13 },
        express: { file: 'app.mjs', start: 9, end: 11 },
      },
      callStack: handler,
      diff: {},
      sqlCount: 0,
      explanation: 'The URL supplies project 7. Only the authenticated identity supplies owner 12. The lazy filter and JS arguments prepare both conditions without a SELECT.',
      predict: {
        prompt: 'The project has two tasks. With DB_CASCADE, how often does a Task post_delete receiver run?',
        options: ['Zero times', 'Once per task', 'Once for the batch'],
        answerIndex: 0,
      },
    },
    {
      active: {
        django: { file: 'views.py', start: 14, end: 14 },
        express: { file: 'app.mjs', start: 12, end: 12 },
      },
      callStack: { django: [...guard.django, 'QuerySet.delete'], express: ['remove', 'projects.deleteOwned'] },
      diff: {},
      sqlCount: 1,
      explanation: 'Each app issues one DELETE matching project and owner together. Project has no signal listeners or other dependents, so Django can delete directly. The JS service waits for the database to finish.',
    },
    {
      active: {
        django: { file: 'models.py', start: 1, end: 4 },
        express: { file: 'app.mjs', start: 1, end: 2 },
      },
      callStack: { django: [...guard.django, 'QuerySet.delete'], express: ['remove', 'projects.deleteOwned'] },
      diff: {},
      sqlCount: 1,
      explanation: 'The foreign key shown here was configured before the request. The database removes both tasks within that DELETE. DB_CASCADE skips Python pre_delete and post_delete for the cascaded tasks, so a Task receiver cannot perform cleanup.',
    },
    {
      active: {
        django: { file: 'views.py', start: 15, end: 15 },
        express: { file: 'app.mjs', start: 13, end: 13 },
      },
      callStack: { django: guard.django, express: ['remove'] },
      diff: { response: { status: 204 } },
      sqlCount: 1,
      explanation: 'Only after the delete finishes do the handlers send 204 with no body. This endpoint also returns 204 when no owned project matches, keeping other users’ projects private.',
    },
  ],
} as const satisfies Lesson
