import { useEffect, useReducer, useRef, useState, type RefObject } from 'react'
import type { Lesson, Stack } from '../core/lesson'
import { createStepper } from '../core/stepper'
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

function Header({ shortcuts }: { shortcuts: RefObject<HTMLDialogElement | null> }) {
  return (
    <header className={styles.header}>
      <div className={styles.bar}>
        <img src={logo} width="35" height="36" alt="" />
        <strong>StackBridge</strong>
        <span>Trace Explorer</span>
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
      </div>
    </header>
  )
}

export function Explorer({ lesson }: { lesson: Lesson }) {
  const shortcuts = useRef<HTMLDialogElement>(null)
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
        case 'r': player.reset(); break
        default: return
      }
      event.preventDefault()
      refresh()
    }
    window.addEventListener('keydown', navigate)
    return () => window.removeEventListener('keydown', navigate)
  }, [player])

  if (!step) return <main role="alert">This lesson has no trace steps.</main>
  const upcoming = lesson.steps[player.stepIndex + 1]?.predict
  const answer = player.answers[player.stepIndex + 1]

  return (
    <>
      <Header shortcuts={shortcuts} />
      <main>
        <div className={styles.heading}>
          <div>
            <div className={styles.lesson}><Icon name="book" size={16} />Lesson 01</div>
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
