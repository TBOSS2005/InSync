export type RoundKind = 'daily' | 'quiz' | 'tot'

export interface Me {
  id: string
  name: string
}

export interface Member {
  id: string
  name: string
}

export interface Couple {
  id: string
  code: string
  members: Member[]
}

export interface Round {
  id: string
  kind: RoundKind
  key: string
  questionIds: string[]
  createdBy: string
  createdAt: string
}

export interface Answer {
  roundId: string
  userId: string
  questionId: string
  self: number
  guess: number | null
}

export interface AnswerInput {
  questionId: string
  self: number
  guess?: number | null
}

/** How many questions each member has answered per round (answers themselves may be hidden). */
export interface Progress {
  roundId: string
  userId: string
  answered: number
}

export interface Snapshot {
  rounds: Round[]
  /** Only answers this user is allowed to see: their own, and partner's on questions they've also answered. */
  answers: Answer[]
  progress: Progress[]
}

export interface Backend {
  readonly mode: 'supabase' | 'local'
  getMe(): Promise<Me | null>
  signUp(name: string): Promise<Me>
  rename(name: string): Promise<void>
  signOut(): Promise<void>

  getCouple(): Promise<Couple | null>
  createCouple(): Promise<Couple>
  joinCouple(code: string): Promise<Couple>
  leaveCouple(): Promise<void>

  /** Get or create the round with this (kind, key) — used for the daily question. */
  ensureRound(kind: RoundKind, key: string, questionIds: string[]): Promise<Round>
  createRound(kind: RoundKind, questionIds: string[]): Promise<Round>
  snapshot(): Promise<Snapshot>
  submitAnswers(roundId: string, answers: AnswerInput[]): Promise<void>

  /** Call `onChange` whenever the partner (or another tab) changes something. Returns unsubscribe. */
  subscribe(coupleId: string, onChange: () => void): () => void
  /** Tell the partner something changed. */
  notify(coupleId: string): void
}

export class AppError extends Error {}
