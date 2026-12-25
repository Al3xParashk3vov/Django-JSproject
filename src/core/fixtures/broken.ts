import type { Lesson } from '../lesson'
import { validLesson } from './valid'

const [route, handler, greeting, response] = validLesson.steps

export const brokenLesson = {
  ...validLesson,
  steps: [
    {
      ...route,
      active: { ...route.active, django: { ...route.active.django, end: 11 } },
    },
    {
      ...handler,
      active: { ...handler.active, express: { ...handler.active.express, file: 'missing.mjs' } },
    },
    { ...greeting, predict: { ...greeting.predict, answerIndex: 2 } },
    response,
  ],
} as const satisfies Lesson
