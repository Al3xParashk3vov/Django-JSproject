import { useEffect, useRef } from 'react'
import type { Step } from '../core/lesson'
import type { Stepper } from '../core/stepper'
import { Icon } from './Icon'
import styles from './Controls.module.css'

interface ControlsProps {
  player: Stepper
  steps: readonly Step[]
  refresh: () => void
}

export function Controls({ player, steps, refresh }: ControlsProps) {
  const { stepIndex, awaitingAnswer } = player
  const next = useRef<HTMLButtonElement>(null)
  const activeStep = useRef<HTMLButtonElement>(null)
  const previous = useRef({ stepIndex, awaitingAnswer })
  useEffect(() => {
    // A removed answer or a newly disabled navigation button can drop focus.
    if (document.activeElement === document.body || document.activeElement?.matches(':disabled')) {
      if (previous.current.awaitingAnswer) next.current?.focus()
      else if (previous.current.stepIndex !== stepIndex) activeStep.current?.focus()
    }
    previous.current = { stepIndex, awaitingAnswer }
  }, [awaitingAnswer, stepIndex])

  return (
    <nav className={styles.controls} aria-label="Trace controls">
      <button id="reset-trace" className={styles.reset} onClick={() => { player.reset(); refresh() }}>
        <Icon name="reset" />Reset
      </button>
      <span className={styles.count}>Step {stepIndex + 1} <span>of {steps.length}</span></span>
      <ol className={styles.progress}>
        {steps.map((step, index) => (
          <li key={index} className={index <= stepIndex ? styles.reached : undefined}>
            <button ref={index === stepIndex ? activeStep : undefined}
              aria-current={index === stepIndex ? 'step' : undefined}
              aria-label={`Step ${index + 1}${step.predict ? ', prediction' : ''}`}
              disabled={awaitingAnswer && index > stepIndex}
              onClick={() => { player.jumpTo(index); refresh() }}>
              {index < stepIndex ? <Icon name="check" size={16}/> : index + 1}
            </button>
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        <button disabled={stepIndex === 0} onClick={() => { player.prev(); refresh() }}>
          <Icon name="prev" />Prev
        </button>
        <button ref={next} disabled={awaitingAnswer || stepIndex === steps.length - 1}
          onClick={() => { player.next(); refresh() }}>
          Next<Icon name="next" />
        </button>
      </div>
    </nav>
  )
}

interface PredictionProps {
  predict: NonNullable<Step['predict']>
  answer: Stepper['answers'][number]
  submit: (choice: number) => void
}

export function Prediction({ predict, answer, submit }: PredictionProps) {
  const question = useRef<HTMLElement>(null)
  useEffect(() => {
    question.current?.focus({ preventScroll: true })
    question.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  return (
    <section className={styles.prediction} ref={question} tabIndex={-1} aria-labelledby="question">
      <div>
        <span><Icon name="predict" />Prediction</span>
        <h2 id="question">{predict.prompt}</h2>
      </div>
      <p role="status" className={answer?.correct ? styles.correct : styles.incorrect}>
        {answer && <>
          {answer.correct ? 'Correct!' : 'Incorrect.'} You chose <code>{predict.options[answer.choiceIndex]}</code>
          {!answer.correct && <> The answer is <code>{predict.options[predict.answerIndex]}</code></>}
        </>}
      </p>
      {!answer && predict.options.map((option, index) => (
        <button key={index} onClick={() => submit(index)}>{option}</button>
      ))}
    </section>
  )
}
