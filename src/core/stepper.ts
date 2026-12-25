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

export function createStepper(_lesson: Lesson): Stepper {
  throw new Error('Not implemented: createStepper')
}
