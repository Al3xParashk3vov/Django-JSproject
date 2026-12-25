import { describe, expect, it } from 'vitest'
import { brokenLesson } from '../core/fixtures/broken'
import { validLesson } from '../core/fixtures/valid'
import { validateLesson } from '../core/validateLesson'
import { lessons, validateRegistry } from './registry'

describe('lesson registry', () => {
  it('publishes eight unique lessons in curriculum order', () => {
    const ids = lessons.map(lesson => lesson.id)
    expect(new Set(ids).size).toBe(8)
    expect(ids).toEqual([
      'hello', 'middleware', 'json-body', 'query-strings',
      'wildcards', 'async-errors', 'fetch-modes', 'deletion',
    ])
  })

  it('validates every registered lesson', () => {
    expect(validateRegistry(lessons)).toEqual([])
    for (const lesson of lessons) {
      expect(validateLesson(lesson), lesson.id).toEqual([])
    }
  })

  it('includes five to seven steps and a prediction after lesson 01', () => {
    for (const { id, steps } of lessons.slice(1)) {
      expect(steps.length, id).toBeGreaterThanOrEqual(5)
      expect(steps.length, id).toBeLessThanOrEqual(7)
      expect(steps.slice(1).some(step => step.predict), id).toBe(true)
    }
  })

  it('avoids legacy Express async wrappers and unnamed wildcards', () => {
    for (const { id, files } of lessons) {
      for (const snippet of Object.values(files.express)) {
        expect(snippet, id).not.toMatch(/express-async-(?:handler|errors)/)
        expect(snippet, id).not.toMatch(/app\.get\s*\(\s*['"`]\/\*['"`]/)
      }
    }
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
