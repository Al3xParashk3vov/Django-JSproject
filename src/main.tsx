import { Activity, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { lessons, validateRegistry } from './lessons/registry'
import { Explorer, Header } from './ui/Explorer'
import { Translator } from './ui/Translator'
import './ui/base.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing root element')

function App() {
  const shortcuts = useRef<HTMLDialogElement>(null)
  const [url, setUrl] = useState(() => new URL(location.href))
  const translator = url.hash === '#translator'
  const id = url.searchParams.get('lesson')
  const lesson = lessons.find(entry => entry.id === id) ?? lessons[0]

  useEffect(() => {
    function navigate() {
      setUrl(new URL(location.href))
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  function selectLesson(value: string) {
    const next = new URL(location.href)
    next.searchParams.set('lesson', value)
    history.replaceState(null, '', next)
    setUrl(next)
  }

  return (
    <>
      <Header shortcuts={shortcuts} translator={translator} />
      <Activity mode={translator ? 'hidden' : 'visible'}>
        <Explorer key={lesson.id} lesson={lesson} selectLesson={selectLesson} shortcuts={shortcuts} />
      </Activity>
      {translator && <Translator />}
    </>
  )
}

const issues = validateRegistry(lessons)
createRoot(root).render(
  issues.length ? (
    <main role="alert">
      <h1>Unable to load lessons</h1>
      <ul>{issues.map((issue, index) => <li key={index}>{issue}</li>)}</ul>
    </main>
  ) : <App />,
)
