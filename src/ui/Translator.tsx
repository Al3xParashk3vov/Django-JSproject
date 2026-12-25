import { useState } from 'react'
import { Listing } from './CodePane'
import { categories, concepts, filterConcepts, type Category } from './concepts'
import { Icon } from './Icon'
import code from './CodePane.module.css'
import styles from './Translator.module.css'

function Comparison({ concept }: { concept: typeof concepts[number] }) {
  return (
    <article className={styles.card}>
      <div className={styles.title}>
        <h2>{concept.title}</h2>
        <span>{concept.category}</span>
      </div>
      <div className={styles.pair}>
        <section>
          <h3><span className={code.dj} aria-hidden="true">dj</span>Django <span className={code.version}>6.1</span></h3>
          <p>{concept.django}</p>
          <Listing file="example.py" code={concept.python} />
        </section>
        <section>
          <h3><span className={code.ex} aria-hidden="true">ex</span>Express <span className={code.version}>5.3</span></h3>
          <p>{concept.express}</p>
          <Listing file="example.js" code={concept.javascript} />
        </section>
      </div>
      <div className={styles.note}>
        <h3><Icon name="predict" />Why JS feels different here</h3>
        <p>{concept.explanation}</p>
      </div>
    </article>
  )
}

export function Translator() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<Category>('All')
  const results = filterConcepts(query, category)

  return (
    <main>
      <div className={styles.heading}>
        <div>
          <h1>Concept Translator</h1>
          <p>Django 6.1 ↔ Express 5.3 / Node.js</p>
        </div>
        <label className={styles.search}>
          <Icon name="search" size={19} />
          <input type="search" aria-label="Search concepts" placeholder="Search concepts or code…"
            value={query} onChange={event => setQuery(event.target.value)} />
        </label>
      </div>
      <div className={styles.filters} role="group" aria-label="Category">
        {categories.map(item => (
          <button key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>
        ))}
        <span role="status">{results.length} of {concepts.length} concepts</span>
      </div>
      {results.map(concept => <Comparison key={concept.title} concept={concept} />)}
      {!results.length && (
        <div className={styles.empty}>
          <h2>No matching concepts</h2>
          <p>Try a different search term or category.</p>
          <button onClick={() => { setQuery(''); setCategory('All') }}><Icon name="reset" />Clear filters</button>
        </div>
      )}
    </main>
  )
}
