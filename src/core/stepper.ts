import type { Lesson, RequestState, ResponseState, Stack } from './lesson'

type Track = Stack | 'side-by-side'

export interface Stepper {
  readonly stepIndex: number
  readonly track: Track
  readonly request: RequestState
  readonly response: ResponseState
  readonly awaitingAnswer: boolean
  readonly answers: Partial<Record<number, { choiceIndex: number; correct: boolean }>>
  next(): void
  prev(): void
  jumpTo(index: number): void
  reset(): void
  submitGuess(choiceIndex: number): void
  setTrack(track: Track): void
}

class LessonStepper implements Stepper {
  private readonly lesson: Lesson
  stepIndex = 0
  track: Track = 'side-by-side'
  request: RequestState
  response: ResponseState = {}
  awaitingAnswer = false
  answers: Stepper['answers'] = {}

  constructor(lesson: Lesson) {
    this.lesson = lesson
    this.request = lesson.initialRequest
  }

  next() {
    this.jumpTo(this.stepIndex + 1)
  }

  prev() {
    this.jumpTo(this.stepIndex - 1)
  }

  jumpTo(index: number) {
    if (!Number.isInteger(index)) return
    const target = Math.max(0, Math.min(index, this.lesson.steps.length - 1))

    // Replay from the initial request on rewind, keeping completed predictions.
    if (target < this.stepIndex) this.rewind()
    while (this.stepIndex < target) {
      const next = this.stepIndex + 1
      const step = this.lesson.steps[next]
      if (!step) return
      if (step.predict && !this.answers[next]) {
        this.awaitingAnswer = true
        return
      }
      this.request = { ...this.request, ...step.diff.request }
      this.response = { ...this.response, ...step.diff.response }
      this.stepIndex = next
    }
  }

  private rewind() {
    this.stepIndex = 0
    this.request = this.lesson.initialRequest
    this.response = {}
    this.awaitingAnswer = false
  }

  reset() {
    this.rewind()
    this.answers = {}
  }

  submitGuess(choiceIndex: number) {
    const next = this.stepIndex + 1
    const predict = this.lesson.steps[next]?.predict
    if (!this.awaitingAnswer || !predict) return
    if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= predict.options.length) return

    this.answers[next] = { choiceIndex, correct: choiceIndex === predict.answerIndex }
    this.awaitingAnswer = false
  }

  setTrack(track: Track) {
    this.track = track
  }
}

export function createStepper(lesson: Lesson): Stepper {
  return new LessonStepper(lesson)
}
