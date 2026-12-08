import { todayKey } from '../content/questions'
import type { Answer, Round, Snapshot } from '../data'

export interface RoundStatus {
  round: Round
  total: number
  mine: number
  partner: number
  mineDone: boolean
  partnerDone: boolean
  complete: boolean
  /** 0–100, only when complete. */
  score: number | null
}

export interface QuestionResult {
  questionId: string
  me?: Answer
  partner?: Answer
  /** daily/tot: same pick. quiz: undefined (see guessed fields). */
  match?: boolean
  iGuessedRight?: boolean
  theyGuessedRight?: boolean
}

export function questionResults(round: Round, snap: Snapshot, meId: string, partnerId?: string): QuestionResult[] {
  const forRound = snap.answers.filter((a) => a.roundId === round.id)
  return round.questionIds.map((qid) => {
    const me = forRound.find((a) => a.questionId === qid && a.userId === meId)
    const partner = partnerId ? forRound.find((a) => a.questionId === qid && a.userId === partnerId) : undefined
    const r: QuestionResult = { questionId: qid, me, partner }
    if (me && partner) {
      if (round.kind === 'quiz') {
        r.iGuessedRight = me.guess === partner.self
        r.theyGuessedRight = partner.guess === me.self
      } else {
        r.match = me.self === partner.self
      }
    }
    return r
  })
}

export function roundStatus(round: Round, snap: Snapshot, meId: string, partnerId?: string): RoundStatus {
  const total = round.questionIds.length
  const count = (uid?: string) =>
    uid ? (snap.progress.find((p) => p.roundId === round.id && p.userId === uid)?.answered ?? 0) : 0
  const mine = count(meId)
  const partner = count(partnerId)
  const mineDone = mine >= total
  const partnerDone = partner >= total
  const complete = mineDone && partnerDone
  let score: number | null = null
  if (complete) {
    const res = questionResults(round, snap, meId, partnerId)
    if (round.kind === 'quiz') {
      const right = res.reduce((n, r) => n + (r.iGuessedRight ? 1 : 0) + (r.theyGuessedRight ? 1 : 0), 0)
      score = Math.round((right / (2 * total)) * 100)
    } else {
      score = Math.round((res.filter((r) => r.match).length / total) * 100)
    }
  }
  return { round, total, mine, partner, mineDone, partnerDone, complete, score }
}

export interface Summary {
  /** Average of the most recent completed rounds, 0–100; null before any. */
  sync: number | null
  byKind: Record<Round['kind'], { avg: number | null; played: number }>
  streak: number
  completed: RoundStatus[]
}

export function summarize(snap: Snapshot, meId: string, partnerId?: string): Summary {
  const statuses = snap.rounds.map((r) => roundStatus(r, snap, meId, partnerId))
  const completed = statuses.filter((s) => s.complete)
  const recent = completed.slice(0, 30)
  const avg = (xs: RoundStatus[]) =>
    xs.length ? Math.round(xs.reduce((n, s) => n + (s.score ?? 0), 0) / xs.length) : null

  const byKind = {} as Summary['byKind']
  for (const k of ['daily', 'quiz', 'tot'] as const) {
    const of = completed.filter((s) => s.round.kind === k)
    byKind[k] = { avg: avg(of), played: of.length }
  }

  // Streak: consecutive days on which you both answered the daily question.
  // Today not done yet doesn't break it.
  const doneDays = new Set(completed.filter((s) => s.round.kind === 'daily').map((s) => s.round.key))
  let streak = 0
  const d = new Date()
  if (!doneDays.has(todayKey(d))) d.setDate(d.getDate() - 1)
  while (doneDays.has(todayKey(d))) {
    streak++
    d.setDate(d.getDate() - 1)
  }

  return { sync: avg(recent), byKind, streak, completed }
}

export function syncLabel(score: number | null): string {
  if (score === null) return 'Play to find out'
  if (score >= 90) return 'Basically telepathic'
  if (score >= 75) return 'Totally in sync'
  if (score >= 60) return 'On the same wavelength'
  if (score >= 40) return 'Getting there'
  return 'Opposites attract'
}
