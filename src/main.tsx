import { createRoot } from 'react-dom/client'
import { validLesson } from './core/fixtures/valid'
import { validateLesson } from './core/validateLesson'
import { Explorer } from './ui/Explorer'
import './ui/base.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing root element')

const issues = validateLesson(validLesson)
createRoot(root).render(
  issues.length ? (
    <main role="alert">
      <h1>Unable to load {validLesson.title}</h1>
      <ul>
        {issues.map(({ code, path }) => (
          <li key={path.join('.')}>
            <code>{path.join('.')}</code> — {code.replaceAll('_', ' ')}
          </li>
        ))}
      </ul>
    </main>
  ) : <Explorer lesson={validLesson} />,
)
