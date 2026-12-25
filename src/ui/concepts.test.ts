import { describe, expect, it } from 'vitest'
import { concepts, filterConcepts } from './concepts'

describe('concept search', () => {
  it('keeps the original order for a blank search', () => {
    expect(filterConcepts('  ', 'All')).toEqual(concepts)
  })

  it('matches terms across both snippets regardless of case, spacing or order', () => {
    expect(filterConcepts('  req.QUERY.q   request.get  ', 'All'))
      .toMatchObject([{ title: 'Request and response objects' }])
  })

  it('combines a category with text from the explanation', () => {
    expect(filterConcepts('event loop', 'Async')).toMatchObject([{ title: 'Async execution' }])
    expect(filterConcepts('event loop', 'Data')).toEqual([])
  })

  it('limits results by category even without a query', () => {
    expect(filterConcepts('', 'Routing')).toEqual(concepts.filter(item => item.category === 'Routing'))
  })

  it('treats punctuation literally and returns an empty list for no match', () => {
    expect(filterConcepts('.*[', 'All')).toEqual([])
  })
})
