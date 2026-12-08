import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { InstallBanner } from '../components/Install'
import { dailyQuestionFor, pick, QUIZ, QUIZ_LENGTH, THIS_OR_THAT, todayKey, TOT_LENGTH } from '../content/questions'
import { backend, type RoundKind } from '../data'
import { roundStatus, summarize, syncLabel, type RoundStatus } from '../lib/score'
import { useApp } from '../state'

export const KIND_NAME: Record<RoundKind, string> = {
  daily: 'Daily question',
  quiz: 'How well do you know me?',
  tot: 'This or that',
}

export function ScoreRing({ value, size = 148 }: { value: number | null; size?: number }) {
  const r = 42
  const c = 2 * Math.PI * r
  const pct = value ?? 0
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="ring-svg" role="img" aria-label={`${pct}% in sync`}>
      <defs>
        <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--pink)" />
          <stop offset="1" stopColor="var(--peach)" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r={r} className="ring-track" />
      <circle
        cx="50"
        cy="50"
        r={r}
        className="ring-value"
        stroke="url(#ring-grad)"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct / 100)}
      />
      <text x="50" y="50" className="ring-text">
        {value === null ? '–' : `${value}%`}
      </text>
    </svg>
  )
}

function GameCard({
  kind,
  blurb,
  open,
  partnerName,
  onNew,
  busy,
}: {
  kind: 'quiz' | 'tot'
  blurb: string
  open: RoundStatus | undefined
  partnerName: string
  onNew: () => void
  busy: boolean
}) {
  let action = (
    <button className="btn primary small" onClick={onNew} disabled={busy}>
      Start
    </button>
  )
  let note = blurb
  if (open && !open.mineDone) {
    note = open.partnerDone ? `${partnerName} finished. Your turn!` : 'In progress'
    action = (
      <Link className="btn primary small" to={`/play/${open.round.id}`}>
        {open.mine > 0 ? 'Continue' : 'Play'}
      </Link>
    )
  } else if (open && !open.partnerDone) {
    note = `Waiting for ${partnerName} (${open.partner}/${open.total})`
    action = (
      <Link className="btn small" to={`/round/${open.round.id}`}>
        View
      </Link>
    )
  }
  return (
    <div className={`card game ${kind}`}>
      <div className="grow">
        <h3>{KIND_NAME[kind]}</h3>
        <p className={`small ${open && !open.mineDone && open.partnerDone ? 'hot' : 'muted'}`}>{note}</p>
      </div>
      {action}
    </div>
  )
}

export function Home() {
  const { me, partner, snap, changed } = useApp()
  const nav = useNavigate()
  const [busy, setBusy] = useState(false)
  if (!me) return null
  const pName = partner?.name ?? 'your partner'

  const summary = summarize(snap, me.id, partner?.id)
  const today = todayKey()
  const dailyQ = dailyQuestionFor(today)
  const dailyRound = snap.rounds.find((r) => r.kind === 'daily' && r.key === today)
  const daily = dailyRound ? roundStatus(dailyRound, snap, me.id, partner?.id) : undefined
  const openOf = (k: RoundKind) =>
    snap.rounds.map((r) => roundStatus(r, snap, me.id, partner?.id)).find((s) => s.round.kind === k && !s.complete)

  async function newGame(kind: 'quiz' | 'tot') {
    setBusy(true)
    try {
      const ids = kind === 'quiz' ? pick(QUIZ, QUIZ_LENGTH) : pick(THIS_OR_THAT, TOT_LENGTH)
      const round = await backend.createRound(kind, ids)
      await changed()
      nav(`/play/${round.id}`)
    } finally {
      setBusy(false)
    }
  }

  let dailyNote = 'Answer to see if you match'
  let dailyCta = 'Answer'
  if (daily?.complete) {
    const matched = daily.score === 100
    dailyNote = matched ? 'You matched today! 🎉' : 'Different answers today'
    dailyCta = 'See answers'
  } else if (daily?.mineDone) {
    dailyNote = `Waiting for ${pName}…`
    dailyCta = 'View'
  } else if (daily?.partnerDone) {
    dailyNote = `${pName} answered. Your turn!`
  }

  return (
    <main className="screen">
      <header className="topbar">
        <div>
          <div className="muted small">You &amp; {pName}</div>
          <h1 className="brand">InSync</h1>
        </div>
        <Link to="/settings" className="icon-btn" aria-label="Settings">
          ⚙︎
        </Link>
      </header>

      <InstallBanner />

      <section className="card score-card">
        <ScoreRing value={summary.sync} />
        <div>
          <div className="muted small">Sync score</div>
          <div className="score-label">{syncLabel(summary.sync)}</div>
          <div className="streak">
            🔥 {summary.streak} day{summary.streak === 1 ? '' : 's'} streak
          </div>
          <Link to="/history" className="link small">
            History →
          </Link>
        </div>
      </section>

      <section className="card daily">
        <div className="eyebrow">Today’s question</div>
        <h2>{dailyQ.text}</h2>
        <p className={`small ${daily && !daily.mineDone && daily.partnerDone ? 'hot' : 'muted'}`}>{dailyNote}</p>
        <Link to="/daily" className={`btn block ${daily?.mineDone ? '' : 'primary'}`}>
          {dailyCta}
        </Link>
      </section>

      <h2 className="section-title">Games</h2>
      <GameCard
        kind="quiz"
        blurb="Answer about you, guess about them"
        open={openOf('quiz')}
        partnerName={pName}
        onNew={() => void newGame('quiz')}
        busy={busy}
      />
      <GameCard
        kind="tot"
        blurb="10 rapid-fire picks. Do you agree?"
        open={openOf('tot')}
        partnerName={pName}
        onNew={() => void newGame('tot')}
        busy={busy}
      />
    </main>
  )
}
