import type { Lesson, Stack } from './lesson'

export interface ValidationIssue {
  path: readonly (string | number)[]
  code: 'unknown_file' | 'invalid_range' | 'invalid_answer_index'
}

const stacks: readonly Stack[] = ['django', 'express']

export function validateLesson(lesson: Lesson): readonly ValidationIssue[] {
  const issues: ValidationIssue[] = []

  lesson.steps.forEach((step, index) => {
    for (const stack of stacks) {
      const { file, start, end } = step.active[stack]
      const snippet = lesson.files[stack][file]
      const path = ['steps', index, 'active', stack]
      if (typeof snippet !== 'string') {
        issues.push({ code: 'unknown_file', path: [...path, 'file'] })
        continue
      }

      const lineCount = snippet.split(/\r\n?|\n/).length
      if (!Number.isInteger(start) || !Number.isInteger(end) ||
          start < 1 || end < start || end > lineCount) {
        issues.push({ code: 'invalid_range', path })
      }
    }

    if (step.predict) {
      const { answerIndex, options } = step.predict
      if (!Number.isInteger(answerIndex) || answerIndex < 0 || answerIndex >= options.length) {
        issues.push({ code: 'invalid_answer_index', path: ['steps', index, 'predict', 'answerIndex'] })
      }
    }
  })

  return issues
}
