import { describe, expect, it } from 'vitest'
import { validLesson } from './fixtures/valid'
import { createStepper, type Stepper } from './stepper'

const initialRequest = { method: 'GET', path: '/hello/Ada/', params: {} }

function expectInitialState(player: Stepper) {
  expect(player.stepIndex).toBe(0)
  expect(player.request).toEqual(initialRequest)
  expect(player.response).toEqual({})
  expect(player.awaitingAnswer).toBe(false)
  expect(player.answers).toEqual({})
}

describe('execution stepper', () => {
  it('starts on step zero with the initial request and clamps backward navigation', () => {
    const player = createStepper(validLesson)
    expectInitialState(player)
    expect(player.track).toBe('side-by-side')
    player.prev()
    expect(player.stepIndex).toBe(0)
    player.jumpTo(-10)
    expect(player.stepIndex).toBe(0)
  })

  it('applies the request diff on next and undoes it on prev', () => {
    const player = createStepper(validLesson)
    player.next()
    expect(player.stepIndex).toBe(1)
    expect(player.request).toEqual({ ...initialRequest, params: { name: 'Ada' } })
    player.prev()
    expect(player.request).toEqual(initialRequest)
    expect(player.stepIndex).toBe(0)
  })

  it('locks before revealing the prediction step and blocks repeated advances', () => {
    const player = createStepper(validLesson)
    player.jumpTo(1)
    expect(player).toMatchObject({ stepIndex: 1, awaitingAnswer: false })
    player.next()
    expect(player).toMatchObject({ stepIndex: 1, awaitingAnswer: true })
    player.next()
    player.jumpTo(3)
    expect(player).toMatchObject({ stepIndex: 1, awaitingAnswer: true })
    expect(player.answers).toEqual({})
    expect(player.response).toEqual({})
  })

  it('stops a direct jump at the first unanswered prediction', () => {
    const player = createStepper(validLesson)
    player.jumpTo(3)
    expect(player).toMatchObject({ stepIndex: 1, awaitingAnswer: true })
    expect(player.request.params).toEqual({ name: 'Ada' })
    expect(player.response).toEqual({})
  })

  it.each([
    { choiceIndex: 1, correct: true },
    { choiceIndex: 0, correct: false },
  ])('records choice $choiceIndex as correct=$correct and allows progress', ({ choiceIndex, correct }) => {
    const player = createStepper(validLesson)
    player.jumpTo(1)
    player.next()
    player.submitGuess(choiceIndex)
    expect(player.awaitingAnswer).toBe(false)
    expect(player.answers[2]).toEqual({ choiceIndex, correct })
    player.next()
    expect(player.stepIndex).toBe(2)
    player.next()
    expect(player.stepIndex).toBe(3)
    expect(player.response).toEqual({ status: 200, body: { greeting: 'Hello, Ada!' } })
  })

  it('clamps at the end and reconstructs state on backward and forward jumps', () => {
    const player = createStepper(validLesson)
    player.jumpTo(1)
    player.next()
    player.submitGuess(1)
    player.jumpTo(99)
    expect(player.stepIndex).toBe(3)
    player.next()
    expect(player.stepIndex).toBe(3)
    player.jumpTo(-1)
    expect(player.stepIndex).toBe(0)
    expect(player.request).toEqual(initialRequest)
    expect(player.response).toEqual({})
    player.jumpTo(3)
    expect(player.stepIndex).toBe(3)
    expect(player.request.params).toEqual({ name: 'Ada' })
    expect(player.response.status).toBe(200)
  })

  it('resets progress, clears answers and re-arms the prediction', () => {
    const player = createStepper(validLesson)
    player.jumpTo(1)
    player.next()
    player.submitGuess(0)
    player.jumpTo(3)
    player.reset()
    expectInitialState(player)
    player.jumpTo(2)
    expect(player).toMatchObject({ stepIndex: 1, awaitingAnswer: true })
  })

  it('preserves the pending checkpoint and answered progress across track changes', () => {
    const player = createStepper(validLesson)
    player.jumpTo(1)
    player.next()
    player.setTrack('django')
    expect(player).toMatchObject({ track: 'django', stepIndex: 1, awaitingAnswer: true })
    player.submitGuess(0)
    player.next()
    for (const track of ['express', 'side-by-side', 'django'] as const) {
      player.setTrack(track)
      expect(player).toMatchObject({ track, stepIndex: 2, awaitingAnswer: false })
      expect(player.request.params).toEqual({ name: 'Ada' })
      expect(player.answers[2]).toEqual({ choiceIndex: 0, correct: false })
    }
  })
})
