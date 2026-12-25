import type { RequestState, ResponseState, Stack, Step } from '../core/lesson'
import type { Stepper } from '../core/stepper'
import { Icon } from './Icon'
import styles from './Inspector.module.css'

interface InspectorProps {
  player: Stepper
  step: Step
  stacks: Stack[]
}

interface StateRowsProps {
  state: RequestState | ResponseState
  diff: Step['diff']['request'] | Step['diff']['response']
}

function StateRows({ state, diff }: StateRowsProps) {
  return Object.entries(state).map(([field, value]: [string, unknown]) => (
    <div key={field} className={styles.row}>
      <dt>{field}</dt>
      <dd>
        <code>{typeof value === 'string' ? value : JSON.stringify(value)}</code>
        {diff && Object.hasOwn(diff, field) && <small>Changed</small>}
      </dd>
    </div>
  ))
}

export function Inspector({ player, step, stacks }: InspectorProps) {
  return (
    <section className={styles.inspector} aria-label="Live inspector">
      <div className={styles.summary}>
        <h2><Icon name="pulse" size={20} />Live inspector</h2>
        <p aria-live="polite" aria-atomic="true">
          <span className={styles.step}>Step {player.stepIndex + 1}. </span>{step.explanation}
        </p>
        <span><Icon name="database" size={16} />SQL queries <b>{step.sqlCount}</b></span>
      </div>
      <div className={styles.details}>
        <div>
          <h3><Icon name="layers" />Call stack</h3>
          <dl>
            {stacks.map(stack => (
              <div key={stack} className={styles.row}>
                <dt>{stack === 'django' ? 'Django' : 'Express'}</dt>
                <dd>{step.callStack[stack].length
                  ? <code>{step.callStack[stack].join(' → ')}</code>
                  : 'No frames'}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h3><Icon name="request" />Request</h3>
          <dl><StateRows state={player.request} diff={step.diff.request} /></dl>
        </div>
        <div>
          <h3><Icon name="response" />Response</h3>
          {Object.keys(player.response).length
            ? <dl><StateRows state={player.response} diff={step.diff.response} /></dl>
            : <span className={styles.pending}><Icon name="clock" size={15} />Awaiting response</span>}
        </div>
      </div>
    </section>
  )
}
