import type { Lesson } from './lesson'

export interface ValidationIssue {
  path: readonly (string | number)[]
  code: 'unknown_file' | 'invalid_range' | 'invalid_answer_index'
}

export function validateLesson(_lesson: Lesson): readonly ValidationIssue[] {
  throw new Error('Not implemented: validateLesson')
}
