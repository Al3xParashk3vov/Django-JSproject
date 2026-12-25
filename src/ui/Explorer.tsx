import { useEffect, useReducer, useState, type RefObject } from 'react'
import type { Lesson, Stack } from '../core/lesson'
import { createStepper } from '../core/stepper'
import { lessons } from '../lessons/registry'
import { CodePane } from './CodePane'
import { Controls, Prediction } from './Controls'
import { Icon } from './Icon'
import { Inspector } from './Inspector'
import logo from './stack.svg'
import styles from './Explorer.module.css'

const tracks = [
  ['side-by-side', 'Side-by-Side', 'both'],
  ['django', 'Django Only', 'left'],
  ['express', 'Express Only', 'right'],
] as const

const bindings = [
  ['Previous step', '←'],
  ['Next step', '→'],
  ['Reset trace', 'R'],
  ['Show shortcuts', '?'],
  ['Close dialog', 'Esc'],
]

interface ShortcutProps {
  shortcuts: RefObject<HTMLDialogElement | null>
}

interface HeaderProps extends ShortcutProps {
  translator: boolean
}

export function Header({ shortcuts, translator }: HeaderProps) {
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <img src={logo} width="35" height="36" alt="" />
        <strong>StackBridge</strong>
        <nav aria-label="Main">
          <a href="#trace" aria-current={!translator ? 'page' : undefined}>Trace Explorer</a>
          <a href="#translator" aria-current={translator ? 'page' : undefined}>Concept Translator</a>
        </nav>
        {!translator && <Shortcuts shortcuts={shortcuts} />}
      </div>
    </header>
  )
}

function Shortcuts({ shortcuts }: ShortcutProps) {
  return (
    <>
      <button onClick={() => shortcuts.current?.showModal()} aria-label="Keyboard shortcuts">
        <Icon name="keyboard" size={19} /><span>Shortcuts</span><kbd>?</kbd>
      </button>
      <dialog ref={shortcuts} aria-label="Keyboard shortcuts">
        <div className={styles.modalTitle}>
          <h2>Keyboard shortcuts</h2>
          <button aria-label="Close shortcuts" onClick={() => shortcuts.current?.close()}><Icon name="close" /></button>
        </div>
        {bindings.map(([label, key]) => (
          <div className={styles.shortcut} key={label}>{label}<kbd>{key}</kbd></div>
        ))}
      </dialog>
    </>
  )
}

interface ExplorerProps extends ShortcutProps {
  lesson: Lesson
  selectLesson: (id: string) => void
}

function lessonNumber(index: number) {
  return String(index + 1).padStart(2, '0')
}

export function Explorer({ lesson, selectLesson, shortcuts }: ExplorerProps) {
  const [player] = useState(() => createStepper(lesson))
  const [, refresh] = useReducer(version => version + 1, 0)
  const step = lesson.steps[player.stepIndex]
  const stacks: Stack[] = player.track === 'side-by-side' ? ['django', 'express'] : [player.track]

  useEffect(() => {
    function navigate(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.altKey || event.metaKey ||
        document.querySelector('dialog[open]') || window.getSelection()?.toString()) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable ||
        target.closest('input, textarea, select, [role="textbox"], [role="slider"]'))) return
      if (event.key === '?') {
        shortcuts.current?.showModal()
        return
      }
      if (event.shiftKey) return
      switch (event.key) {
        case 'ArrowLeft': player.prev(); break
        case 'ArrowRight':
          if (player.awaitingAnswer) return
          player.next()
          break
        case 'r':
          player.reset()
          document.getElementById('reset-trace')?.focus()
          break
        default: return
      }
      event.preventDefault()
      refresh()
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [player, shortcuts])

  if (!step) return <main role="alert">This lesson has no trace steps.</main>
  const upcoming = lesson.steps[player.stepIndex + 1]?.predict
  const answer = player.answers[player.stepIndex + 1]

  return (
    <>
      <main>
        <div className={styles.heading}>
          <div>
            <label className={styles.lesson}>
              <Icon name="book" size={16} />Lesson {lessonNumber(lessons.indexOf(lesson))}
              <Icon name="down" size={15} />
              <select id="lesson" aria-label="Select lesson" value={lesson.id} onChange={event => {
                selectLesson(event.target.value)
                // Changing the lesson remounts the explorer, including this select.
                requestAnimationFrame(() => document.getElementById('lesson')?.focus())
              }}>
                {lessons.map((entry, index) => (
                  <option key={entry.id} value={entry.id}>Lesson {lessonNumber(index)} · {entry.title}</option>
                ))}
              </select>
            </label>
            <h1>{lesson.title}</h1>
          </div>
          <div className={styles.tracks} role="group" aria-label="Track">
            {tracks.map(([track, label, icon]) => (
              <button key={track} aria-pressed={track === player.track}
                onClick={() => { player.setTrack(track); refresh() }}>
                <Icon name={icon} />{label}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.panes}>
          {stacks.map(stack => (
            <CodePane key={stack} stack={stack} active={step.active[stack]} files={lesson.files[stack]} />
          ))}
        </div>
        <Controls player={player} steps={lesson.steps} refresh={refresh} />
        {upcoming && (player.awaitingAnswer || answer) && (
          <Prediction key={player.stepIndex} predict={upcoming} answer={answer}
            submit={choice => { player.submitGuess(choice); refresh() }} />
        )}
        <Inspector player={player} step={step} stacks={stacks} />
      </main>
    </>
  )
}
