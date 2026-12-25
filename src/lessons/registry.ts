import { validLesson } from '../core/fixtures/valid'
import type { Lesson } from '../core/lesson'
import { validateLesson } from '../core/validateLesson'
import { middleware } from './middleware'
import { jsonBody } from './jsonBody'
import { queryStrings } from './queryStrings'
import { wildcards } from './wildcards'
import { asyncErrors } from './asyncErrors'
import { fetchModes } from './fetchModes'
import { deletion } from './deletion'

export const lessons: readonly [Lesson, ...Lesson[]] = [
  validLesson, middleware, jsonBody, queryStrings, wildcards, asyncErrors, fetchModes, deletion,
]

export function validateRegistry(entries: readonly Lesson[]) {
  const issues: string[] = []
  const ids = new Set<string>()
  for (const lesson of entries) {
    const { id } = lesson
    if (!id.trim()) issues.push('Missing lesson ID')
    if (ids.has(id)) issues.push(`${id} — duplicate lesson ID`)
    ids.add(id)
    if (!lesson.steps.length) issues.push(`${id} — no trace steps`)
    for (const { path, code } of validateLesson(lesson)) {
      issues.push(`${id} · ${path.join('.')} — ${code.replaceAll('_', ' ')}`)
    }
  }
  return issues
}
