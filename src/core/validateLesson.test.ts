import { describe, expect, it } from 'vitest'
import { brokenLesson } from './fixtures/broken'
import { validLesson } from './fixtures/valid'
import { validateLesson } from './validateLesson'

describe('lesson integrity', () => {
  it('accepts the clean lesson including highlights on the last line of each file', () => {
    expect(validateLesson(validLesson)).toEqual([])
  })

  it('reports all independent failures with structured paths', () => {
    const issues = validateLesson(brokenLesson)
    expect(issues).toHaveLength(3)
    expect(issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: 'invalid_range', path: ['steps', 0, 'active', 'django'] }),
      expect.objectContaining({ code: 'unknown_file', path: ['steps', 1, 'active', 'express', 'file'] }),
      expect.objectContaining({ code: 'invalid_answer_index', path: ['steps', 2, 'predict', 'answerIndex'] }),
    ]))
  })

  it.each([
    { start: 0, end: 1 },
    { start: 6, end: 5 },
    { start: 9, end: 10 },
  ])('rejects invalid one-based inclusive Express lines $start–$end', ({ start, end }) => {
    const [route, ...rest] = validLesson.steps
    const active = { ...route.active, express: { file: 'app.mjs', start, end } }
    const issues = validateLesson({ ...validLesson, steps: [{ ...route, active }, ...rest] })
    expect(issues).toContainEqual(expect.objectContaining({
      code: 'invalid_range', path: ['steps', 0, 'active', 'express'],
    }))
  })

  it('rejects a file key that exists only on the opposite stack', () => {
    const [route, ...rest] = validLesson.steps
    const active = { ...route.active, django: { file: 'app.mjs', start: 1, end: 1 } }
    const issues = validateLesson({ ...validLesson, steps: [{ ...route, active }, ...rest] })
    expect(issues).toContainEqual(expect.objectContaining({
      code: 'unknown_file', path: ['steps', 0, 'active', 'django', 'file'],
    }))
  })

  it.each([-1, 0.5, 2])('rejects answer index %s for two options', (answerIndex) => {
    const [route, handler, greeting, response] = validLesson.steps
    const predict = { ...greeting.predict, answerIndex }
    const steps = [route, handler, { ...greeting, predict }, response]
    expect(validateLesson({ ...validLesson, steps })).toContainEqual(expect.objectContaining({
      code: 'invalid_answer_index', path: ['steps', 2, 'predict', 'answerIndex'],
    }))
  })
})
