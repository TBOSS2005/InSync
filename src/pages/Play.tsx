import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { dailyQuestionFor, questionById, todayKey } from '../content/questions'
import { backend, type AnswerInput, type Round } from '../data'
import { questionResults, roundStatus } from '../lib/score'
import { useApp } from '../state'
import { KIND_NAME } from './Home'

function Back() {
  return (
    <Link to="/" className="icon-btn back" aria-label="Back">
      ←
    </Link>
  )
}

/** Today's question: get or create today's round, answer once, then show the reveal. */
export function Daily() {
  const { me, snap, changed } = useApp()
  const [round, setRound] = useState<Round | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const key = todayKey()
  const q = dailyQuestionFor(key)

  useEffect(() => {
    const existing = snap.rounds.find((r) => r.kind === 'daily' && r.key === key)
    if (existing) {
      setRound(existing)
      return
    }
    backend
      .ensureRound('daily', key, [q.id])
      .then((r) => {
        setRound(r)
        void changed()
      })
      .catch((e: Error) => setError(e.message))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  if (!me) return null
  if (error) return <main className="screen center"><p className="error">{error}</p><Back /></main>
  if (!round) return <main className="screen center"><p className="muted">Loading…</p></main>

  const answered = snap.answers.some((a) => a.roundId === round.id && a.userId === me.id)
  if (answered) return <Results roundId={round.id} />

  async function choose(i: number) {
    setBusy(true)
    try {
      await backend.submitAnswers(round!.id, [{ questionId: q.id, self: i }])
      await changed()
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="screen">
      <header className="topbar">
        <Back />
        <div className="eyebrow">Today’s question</div>
        <span />
      </header>
      <h1 className="question">{q.text}</h1>
      <div className="options">
        {q.options.map((o, i) => (
          <button key={i} className="option" disabled={busy} onClick={() => void choose(i)}>
            {o}
          </button>
        ))}
      </div>
      <p className="muted small center-text">Your partner can’t see your answer until they’ve answered too.</p>
    </main>
  )
}

/** Quiz / this-or-that play-through. Answers are saved together at the end. */
export function Play() {
  const { roundId } = useParams()
  const { me, partner, snap, changed } = useApp()
  const nav = useNavigate()
  const round = snap.rounds.find((r) => r.id === roundId)
  const [i, setI] = useState(0)
  const [phase, setPhase] = useState<'self' | 'guess'>('self')
  const [picks, setPicks] = useState<AnswerInput[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  if (!me) return null
  if (!round) return <main className="screen center"><p className="muted">Loading…</p><Back /></main>

  const alreadyDone = roundStatus(round, snap, me.id, partner?.id).mineDone
  if (alreadyDone) return <Results roundId={round.id} />

  const q = questionById(round.questionIds[i])!
  const pName = partner?.name ?? 'your partner'
  const isQuiz = round.kind === 'quiz'

  async function finish(all: AnswerInput[]) {
    setSaving(true)
    try {
      await backend.submitAnswers(round!.id, all)
      await changed()
      nav(`/round/${round!.id}`, { replace: true })
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  function choose(opt: number) {
    let next = picks
    if (isQuiz && phase === 'self') {
      next = [...picks, { questionId: q.id, self: opt, guess: null }]
      setPicks(next)
      setPhase('guess')
      return
    }
    if (isQuiz) {
      next = picks.map((p, k) => (k === picks.length - 1 ? { ...p, guess: opt } : p))
    } else {
      next = [...picks, { questionId: q.id, self: opt }]
    }
    setPicks(next)
    setPhase('self')
    if (i + 1 < round!.questionIds.length) setI(i + 1)
    else void finish(next)
  }

  const progress = (i + (phase === 'guess' ? 0.5 : 0)) / round.questionIds.length

  return (
    <main className="screen">
      <header className="topbar">
        <Back />
        <div className="eyebrow">{KIND_NAME[round.kind]}</div>
        <span className="muted small">
          {i + 1}/{round.questionIds.length}
        </span>
      </header>
      <div className="progress">
        <div style={{ width: `${progress * 100}%` }} />
      </div>

      {saving ? (
        <p className="muted center-text">Saving…</p>
      ) : isQuiz ? (
        <>
          <div className={`who ${phase}`}>{phase === 'self' ? 'About you' : `What did ${pName} pick?`}</div>
          <h1 className="question">{q.text}</h1>
          <div className="options">
            {q.options.map((o, k) => (
              <button key={`${q.id}-${phase}-${k}`} className="option" onClick={() => choose(k)}>
                {o}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <h1 className="question">This or that?</h1>
          <div className="tot">
            <button key={`${q.id}-a`} className="tot-option a" onClick={() => choose(0)}>
              {q.options[0]}
            </button>
            <span className="or">or</span>
            <button key={`${q.id}-b`} className="tot-option b" onClick={() => choose(1)}>
              {q.options[1]}
            </button>
          </div>
        </>
      )}
      {error && <p className="error">{error}</p>}
    </main>
  )
}

export function RoundPage() {
  const { roundId } = useParams()
  return <Results roundId={roundId!} />
}

function Results({ roundId }: { roundId: string }) {
  const { me, partner, snap } = useApp()
  const round = snap.rounds.find((r) => r.id === roundId)
  if (!me) return null
  if (!round) return <main className="screen center"><p className="muted">Loading…</p><Back /></main>

  const st = roundStatus(round, snap, me.id, partner?.id)
  const pName = partner?.name ?? 'Partner'
  const results = questionResults(round, snap, me.id, partner?.id)

  return (
    <main className="screen">
      <header className="topbar">
        <Back />
        <div className="eyebrow">{KIND_NAME[round.kind]}</div>
        <span />
      </header>

      {st.complete ? (
        <div className="result-hero">
          <div className="big-score">{st.score}%</div>
          <div className="muted">
            {round.kind === 'daily' ? (st.score === 100 ? 'You matched! 🎉' : 'Not this time') : 'in sync this round'}
          </div>
        </div>
      ) : (
        <div className="result-hero">
          <div className="waiting">
            <span className="dot" /> Waiting for {pName}
          </div>
          <p className="muted small">
            {round.kind === 'daily'
              ? 'You’ll see both answers once they answer.'
              : `${pName} has answered ${st.partner} of ${st.total}. Results unlock when you’ve both finished.`}
          </p>
        </div>
      )}

      <ul className="answers">
        {results.map((r) => {
          const q = questionById(r.questionId)!
          const show = (n: number | null | undefined) => (n === null || n === undefined ? '…' : q.options[n])
          const good = round.kind === 'quiz' ? undefined : r.match
          return (
            <li key={r.questionId} className={`answer ${good === true ? 'match' : good === false ? 'miss' : ''}`}>
              <div className="q">{q.text || q.options.join(' or ')}</div>
              <div className="pair">
                <div>
                  <span className="muted small">You</span>
                  <b>{show(r.me?.self)}</b>
                  {round.kind === 'quiz' && r.me && (
                    <span className={`small ${r.partner ? (r.iGuessedRight ? 'ok' : 'bad') : 'muted'}`}>
                      guessed {pName}: {show(r.me.guess)} {r.partner ? (r.iGuessedRight ? '✓' : '✗') : ''}
                    </span>
                  )}
                </div>
                <div>
                  <span className="muted small">{pName}</span>
                  <b>{r.partner ? show(r.partner.self) : '🔒'}</b>
                  {round.kind === 'quiz' && r.partner && (
                    <span className={`small ${r.theyGuessedRight ? 'ok' : 'bad'}`}>
                      guessed you: {show(r.partner.guess)} {r.theyGuessedRight ? '✓' : '✗'}
                    </span>
                  )}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <Link to="/" className="btn block">
        Back home
      </Link>
    </main>
  )
}
