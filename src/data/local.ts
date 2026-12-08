// Local demo backend: everything lives in this browser's localStorage, and each tab
// is its own user (identity is kept in sessionStorage). Open two tabs to play as both
// partners. Mirrors the visibility rules of the Supabase RLS policies.
import {
  AppError,
  type AnswerInput,
  type Backend,
  type Couple,
  type Me,
  type Round,
  type RoundKind,
  type Snapshot,
} from './types'

interface Db {
  users: Record<string, { name: string }>
  couples: Record<string, { code: string; members: string[] }>
  rounds: (Round & { coupleId: string })[]
  answers: { roundId: string; coupleId: string; userId: string; questionId: string; self: number; guess: number | null }[]
}

const DB_KEY = 'insync:local-db'
const ME_KEY = 'insync:local-me'
const PING_KEY = 'insync:local-ping'
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

const load = (): Db =>
  JSON.parse(localStorage.getItem(DB_KEY) ?? 'null') ?? { users: {}, couples: {}, rounds: [], answers: [] }
const save = (db: Db) => localStorage.setItem(DB_KEY, JSON.stringify(db))

export class LocalBackend implements Backend {
  readonly mode = 'local' as const

  private uid(): string {
    const id = sessionStorage.getItem(ME_KEY)
    if (!id) throw new AppError('Not signed in')
    return id
  }

  private coupleOf(db: Db, uid: string): [string, Db['couples'][string]] | null {
    const e = Object.entries(db.couples).find(([, c]) => c.members.includes(uid))
    return e ?? null
  }

  async getMe(): Promise<Me | null> {
    const id = sessionStorage.getItem(ME_KEY)
    const u = id ? load().users[id] : undefined
    return id && u ? { id, name: u.name } : null
  }

  async signUp(name: string): Promise<Me> {
    const db = load()
    const id = crypto.randomUUID()
    db.users[id] = { name }
    save(db)
    sessionStorage.setItem(ME_KEY, id)
    return { id, name }
  }

  async rename(name: string) {
    const db = load()
    db.users[this.uid()].name = name
    save(db)
  }

  async signOut() {
    sessionStorage.removeItem(ME_KEY)
  }

  async getCouple(): Promise<Couple | null> {
    const db = load()
    const c = this.coupleOf(db, this.uid())
    if (!c) return null
    const [id, { code, members }] = c
    return { id, code, members: members.map((m) => ({ id: m, name: db.users[m]?.name ?? 'Partner' })) }
  }

  async createCouple(): Promise<Couple> {
    const db = load()
    const uid = this.uid()
    if (this.coupleOf(db, uid)) throw new AppError("You're already paired with someone.")
    let code = ''
    do {
      code = Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('')
    } while (Object.values(db.couples).some((c) => c.code === code))
    db.couples[crypto.randomUUID()] = { code, members: [uid] }
    save(db)
    return (await this.getCouple())!
  }

  async joinCouple(code: string): Promise<Couple> {
    const db = load()
    const uid = this.uid()
    if (this.coupleOf(db, uid)) throw new AppError("You're already paired with someone.")
    const c = Object.values(db.couples).find((x) => x.code === code.trim().toUpperCase())
    if (!c) throw new AppError("That code doesn't match any couple.")
    if (c.members.length >= 2) throw new AppError('That couple already has two people.')
    c.members.push(uid)
    save(db)
    return (await this.getCouple())!
  }

  async leaveCouple() {
    const db = load()
    const uid = this.uid()
    const c = this.coupleOf(db, uid)
    if (!c) return
    const [id, couple] = c
    couple.members = couple.members.filter((m) => m !== uid)
    if (couple.members.length === 0) {
      delete db.couples[id]
      db.rounds = db.rounds.filter((r) => r.coupleId !== id)
      db.answers = db.answers.filter((a) => a.coupleId !== id)
    }
    save(db)
  }

  private coupleIdOrThrow(db: Db): string {
    const c = this.coupleOf(db, this.uid())
    if (!c) throw new AppError('Not paired yet')
    return c[0]
  }

  async ensureRound(kind: RoundKind, key: string, questionIds: string[]): Promise<Round> {
    const db = load()
    const coupleId = this.coupleIdOrThrow(db)
    let r = db.rounds.find((x) => x.coupleId === coupleId && x.kind === kind && x.key === key)
    if (!r) {
      r = { id: crypto.randomUUID(), coupleId, kind, key, questionIds, createdBy: this.uid(), createdAt: new Date().toISOString() }
      db.rounds.push(r)
      save(db)
    }
    return r
  }

  async createRound(kind: RoundKind, questionIds: string[]): Promise<Round> {
    return this.ensureRound(kind, crypto.randomUUID(), questionIds)
  }

  async snapshot(): Promise<Snapshot> {
    const db = load()
    const uid = this.uid()
    const coupleId = this.coupleIdOrThrow(db)
    const mine = db.answers.filter((a) => a.coupleId === coupleId)
    const answeredByMe = new Set(mine.filter((a) => a.userId === uid).map((a) => `${a.roundId}|${a.questionId}`))
    const counts = new Map<string, number>()
    for (const a of mine) counts.set(`${a.roundId}|${a.userId}`, (counts.get(`${a.roundId}|${a.userId}`) ?? 0) + 1)
    return {
      rounds: db.rounds
        .filter((r) => r.coupleId === coupleId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      answers: mine
        .filter((a) => a.userId === uid || answeredByMe.has(`${a.roundId}|${a.questionId}`))
        .map(({ roundId, userId, questionId, self, guess }) => ({ roundId, userId, questionId, self, guess })),
      progress: [...counts].map(([k, answered]) => {
        const [roundId, userId] = k.split('|')
        return { roundId, userId, answered }
      }),
    }
  }

  async submitAnswers(roundId: string, answers: AnswerInput[]) {
    const db = load()
    const uid = this.uid()
    const coupleId = this.coupleIdOrThrow(db)
    for (const a of answers) {
      if (db.answers.some((x) => x.roundId === roundId && x.userId === uid && x.questionId === a.questionId)) continue
      db.answers.push({ roundId, coupleId, userId: uid, questionId: a.questionId, self: a.self, guess: a.guess ?? null })
    }
    save(db)
  }

  subscribe(_coupleId: string, onChange: () => void): () => void {
    const handler = (e: StorageEvent) => {
      if (e.key === DB_KEY || e.key === PING_KEY) onChange()
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }

  notify() {
    localStorage.setItem(PING_KEY, String(Date.now()))
  }
}
