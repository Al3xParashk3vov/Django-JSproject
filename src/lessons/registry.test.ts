import { describe, expect, it } from 'vitest'
import { brokenLesson } from '../core/fixtures/broken'
import { validLesson } from '../core/fixtures/valid'
import { lessons, validateRegistry } from './registry'

describe('lesson registry', () => {
  it('validates every registered lesson', () => {
    expect(validateRegistry(lessons)).toEqual([])
  })

  it('reports paths for all invalid lessons, including those after a valid one', () => {
    const issues = validateRegistry([
      { ...brokenLesson, id: 'first' }, validLesson, { ...brokenLesson, id: 'last' },
    ])
    expect(issues).toHaveLength(6)
    expect(issues).toContain('first · steps.0.active.django — invalid range')
    expect(issues).toContain('last · steps.2.predict.answerIndex — invalid answer index')
  })

  it('requires unique, nonempty IDs and a playable trace', () => {
    const issues = validateRegistry([
      validLesson, validLesson, { ...validLesson, id: ' ' }, { ...validLesson, id: 'empty', steps: [] },
    ])
    expect(issues).toEqual(['hello — duplicate lesson ID', 'Missing lesson ID', 'empty — no trace steps'])
  })
})
