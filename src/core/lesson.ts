export type Stack = 'django' | 'express'

export interface RequestState {
  method: string
  path: string
  params: Record<string, string>
}

export interface ResponseState {
  status?: number
  body?: unknown
}

export interface Step {
  active: Record<Stack, { file: string; start: number; end: number }>
  callStack: Record<Stack, readonly string[]>
  diff: { request?: Partial<RequestState>; response?: ResponseState }
  sqlCount: number
  explanation: string
  predict?: {
    prompt: string
    options: readonly string[]
    answerIndex: number
  }
}

export interface ConceptBridge {
  django: string
  express: string
  explanation: string
}

export interface Lesson {
  id: string
  title: string
  files: Record<Stack, Record<string, string>>
  initialRequest: RequestState
  steps: readonly Step[]
  bridge: ConceptBridge
}
