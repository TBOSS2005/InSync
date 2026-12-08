import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import {
  AppError,
  type Answer,
  type AnswerInput,
  type Backend,
  type Couple,
  type Me,
  type Round,
  type RoundKind,
  type Snapshot,
} from './types'

type RoundRow = {
  id: string
  kind: RoundKind
  key: string
  question_ids: string[]
  created_by: string
  created_at: string
}

const toRound = (r: RoundRow): Round => ({
  id: r.id,
  kind: r.kind,
  key: r.key,
  questionIds: r.question_ids,
  createdBy: r.created_by,
  createdAt: r.created_at,
})

function friendly(message: string): AppError {
  if (message.includes('invalid code')) return new AppError("That code doesn't match any couple.")
  if (message.includes('couple is full')) return new AppError('That couple already has two people.')
  if (message.includes('already paired')) return new AppError("You're already paired with someone.")
  if (message.toLowerCase().includes('anonymous sign-ins are disabled'))
    return new AppError('Anonymous sign-ins are turned off in Supabase (Authentication → Providers → Anonymous).')
  return new AppError(message)
}

export class SupabaseBackend implements Backend {
  readonly mode = 'supabase' as const
  private sb: SupabaseClient
  private channels = new Map<string, RealtimeChannel>()

  constructor(url: string, key: string) {
    this.sb = createClient(url, key, { auth: { persistSession: true, autoRefreshToken: true } })
  }

  private async uid(): Promise<string> {
    const { data } = await this.sb.auth.getSession()
    const id = data.session?.user.id
    if (!id) throw new AppError('Not signed in')
    return id
  }

  async getMe(): Promise<Me | null> {
    const { data } = await this.sb.auth.getSession()
    const user = data.session?.user
    if (!user) return null
    const { data: p } = await this.sb.from('profiles').select('display_name').eq('id', user.id).maybeSingle()
    if (!p) return null
    return { id: user.id, name: p.display_name }
  }

  async signUp(name: string): Promise<Me> {
    let { data } = await this.sb.auth.getSession()
    if (!data.session) {
      const res = await this.sb.auth.signInAnonymously()
      if (res.error) throw friendly(res.error.message)
      data = { session: res.data.session! }
    }
    const id = data.session!.user.id
    const { error } = await this.sb.from('profiles').upsert({ id, display_name: name })
    if (error) throw friendly(error.message)
    return { id, name }
  }

  async rename(name: string) {
    const id = await this.uid()
    const { error } = await this.sb.from('profiles').update({ display_name: name }).eq('id', id)
    if (error) throw friendly(error.message)
  }

  async signOut() {
    await this.sb.auth.signOut()
  }

  async getCouple(): Promise<Couple | null> {
    const id = await this.uid()
    const { data: mine } = await this.sb.from('couple_members').select('couple_id').eq('user_id', id).maybeSingle()
    if (!mine) return null
    const [{ data: couple }, { data: members }] = await Promise.all([
      this.sb.from('couples').select('id, invite_code').eq('id', mine.couple_id).single(),
      this.sb.from('couple_members').select('user_id, joined_at').eq('couple_id', mine.couple_id).order('joined_at'),
    ])
    const ids = (members ?? []).map((m) => m.user_id)
    const { data: profiles } = await this.sb.from('profiles').select('id, display_name').in('id', ids)
    const nameOf = new Map((profiles ?? []).map((p) => [p.id, p.display_name as string]))
    return {
      id: couple!.id,
      code: couple!.invite_code,
      members: ids.map((m) => ({ id: m, name: nameOf.get(m) ?? 'Partner' })),
    }
  }

  async createCouple(): Promise<Couple> {
    const { error } = await this.sb.rpc('create_couple')
    if (error) throw friendly(error.message)
    return (await this.getCouple())!
  }

  async joinCouple(code: string): Promise<Couple> {
    const { error } = await this.sb.rpc('join_couple', { p_code: code })
    if (error) throw friendly(error.message)
    return (await this.getCouple())!
  }

  async leaveCouple() {
    const { error } = await this.sb.rpc('leave_couple')
    if (error) throw friendly(error.message)
  }

  private async coupleId(): Promise<string> {
    const c = await this.getCouple()
    if (!c) throw new AppError('Not paired yet')
    return c.id
  }

  async ensureRound(kind: RoundKind, key: string, questionIds: string[]): Promise<Round> {
    const [uid, couple_id] = await Promise.all([this.uid(), this.coupleId()])
    await this.sb
      .from('rounds')
      .upsert({ couple_id, kind, key, question_ids: questionIds, created_by: uid }, {
        onConflict: 'couple_id,kind,key',
        ignoreDuplicates: true,
      })
    const { data, error } = await this.sb
      .from('rounds')
      .select('*')
      .eq('couple_id', couple_id)
      .eq('kind', kind)
      .eq('key', key)
      .single()
    if (error) throw friendly(error.message)
    return toRound(data as RoundRow)
  }

  async createRound(kind: RoundKind, questionIds: string[]): Promise<Round> {
    const [uid, couple_id] = await Promise.all([this.uid(), this.coupleId()])
    const { data, error } = await this.sb
      .from('rounds')
      .insert({ couple_id, kind, key: crypto.randomUUID(), question_ids: questionIds, created_by: uid })
      .select('*')
      .single()
    if (error) throw friendly(error.message)
    return toRound(data as RoundRow)
  }

  async snapshot(): Promise<Snapshot> {
    const [rounds, answers, progress] = await Promise.all([
      this.sb.from('rounds').select('*').order('created_at', { ascending: false }).limit(300),
      this.sb
        .from('answers')
        .select('round_id, user_id, question_id, self_choice, guess_choice')
        .order('created_at', { ascending: false })
        .limit(3000),
      this.sb.rpc('round_progress'),
    ])
    for (const r of [rounds, answers, progress]) if (r.error) throw friendly(r.error.message)
    return {
      rounds: (rounds.data as RoundRow[]).map(toRound),
      answers: (answers.data ?? []).map(
        (a): Answer => ({
          roundId: a.round_id,
          userId: a.user_id,
          questionId: a.question_id,
          self: a.self_choice,
          guess: a.guess_choice,
        }),
      ),
      progress: ((progress.data ?? []) as { round_id: string; user_id: string; answered: number }[]).map((p) => ({
        roundId: p.round_id,
        userId: p.user_id,
        answered: p.answered,
      })),
    }
  }

  async submitAnswers(roundId: string, answers: AnswerInput[]) {
    const [uid, couple_id] = await Promise.all([this.uid(), this.coupleId()])
    const rows = answers.map((a) => ({
      round_id: roundId,
      couple_id,
      user_id: uid,
      question_id: a.questionId,
      self_choice: a.self,
      guess_choice: a.guess ?? null,
    }))
    const { error } = await this.sb
      .from('answers')
      .upsert(rows, { onConflict: 'round_id,user_id,question_id', ignoreDuplicates: true })
    if (error) throw friendly(error.message)
  }

  private channel(coupleId: string): RealtimeChannel {
    let ch = this.channels.get(coupleId)
    if (!ch) {
      ch = this.sb.channel(`couple:${coupleId}`, { config: { broadcast: { self: false } } })
      this.channels.set(coupleId, ch)
    }
    return ch
  }

  subscribe(coupleId: string, onChange: () => void): () => void {
    const ch = this.channel(coupleId)
    ch.on('broadcast', { event: 'changed' }, () => onChange()).subscribe()
    return () => {
      this.sb.removeChannel(ch)
      this.channels.delete(coupleId)
    }
  }

  notify(coupleId: string) {
    const ch = this.channel(coupleId)
    void ch.send({ type: 'broadcast', event: 'changed', payload: {} })
  }
}
