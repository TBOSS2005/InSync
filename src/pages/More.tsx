import { useState } from 'react'
import { Link } from 'react-router-dom'
import { InstallSheet } from '../components/Install'
import { backend } from '../data'
import { useInstall } from '../lib/install'
import { summarize, syncLabel } from '../lib/score'
import { useApp } from '../state'
import { KIND_NAME, ScoreRing } from './Home'

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

export function History() {
  const { me, partner, snap } = useApp()
  if (!me) return null
  const s = summarize(snap, me.id, partner?.id)
  return (
    <main className="screen">
      <header className="topbar">
        <Link to="/" className="icon-btn back" aria-label="Back">
          ←
        </Link>
        <div className="eyebrow">History</div>
        <span />
      </header>

      <section className="card score-card">
        <ScoreRing value={s.sync} size={112} />
        <div>
          <div className="score-label">{syncLabel(s.sync)}</div>
          <div className="streak">🔥 {s.streak} day streak</div>
          <div className="muted small">{s.completed.length} rounds played together</div>
        </div>
      </section>

      <div className="stats">
        {(['daily', 'quiz', 'tot'] as const).map((k) => (
          <div key={k} className="stat">
            <div className="stat-value">{s.byKind[k].avg === null ? '–' : `${s.byKind[k].avg}%`}</div>
            <div className="muted small">{KIND_NAME[k]}</div>
            <div className="muted tiny">{s.byKind[k].played} played</div>
          </div>
        ))}
      </div>

      {s.completed.length === 0 ? (
        <p className="muted center-text">Nothing yet. Answer today’s question together to start.</p>
      ) : (
        <ul className="history">
          {s.completed.map((st) => (
            <li key={st.round.id}>
              <Link to={`/round/${st.round.id}`} className="history-row">
                <div className="grow">
                  <b>{KIND_NAME[st.round.kind]}</b>
                  <div className="muted small">
                    {st.round.kind === 'daily' ? st.round.key : fmtDate(st.round.createdAt)}
                  </div>
                </div>
                <span className={`badge ${(st.score ?? 0) >= 60 ? 'good' : ''}`}>{st.score}%</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}

export function Settings() {
  const { me, couple, partner, refresh } = useApp()
  const [name, setName] = useState(me?.name ?? '')
  const [saved, setSaved] = useState(false)
  const [showInstall, setShowInstall] = useState(false)
  const { installed } = useInstall()
  if (!me) return null

  return (
    <main className="screen">
      <header className="topbar">
        <Link to="/" className="icon-btn back" aria-label="Back">
          ←
        </Link>
        <div className="eyebrow">Settings</div>
        <span />
      </header>

      <form
        className="card stack"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!name.trim()) return
          await backend.rename(name.trim())
          await refresh()
          setSaved(true)
          setTimeout(() => setSaved(false), 1500)
        }}
      >
        <label className="field">
          <span>Your name</span>
          <input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <button className="btn small" disabled={!name.trim() || name.trim() === me.name}>
          {saved ? 'Saved ✓' : 'Save'}
        </button>
      </form>

      <section className="card stack">
        <h3>App</h3>
        {installed ? (
          <p className="muted small">InSync is installed on this device ✓</p>
        ) : (
          <button className="btn primary" onClick={() => setShowInstall(true)}>
            Install InSync on this device
          </button>
        )}
      </section>

      {couple && (
        <section className="card stack">
          <h3>Your couple</h3>
          <p className="muted small">
            Paired with <b>{partner?.name ?? 'nobody yet'}</b> · code <b>{couple.code}</b>
          </p>
          <button
            className="btn danger"
            onClick={async () => {
              if (!confirm(`Unpair from ${partner?.name ?? 'your partner'}? If you both leave, your history is deleted.`)) return
              await backend.leaveCouple()
              await refresh()
            }}
          >
            Unpair
          </button>
        </section>
      )}

      <section className="card stack">
        <button
          className="btn ghost"
          onClick={async () => {
            const msg =
              backend.mode === 'supabase'
                ? 'Sign out? Your account isn’t linked to an email yet, so you won’t be able to sign back in to it.'
                : 'Sign out of this tab?'
            if (!confirm(msg)) return
            await backend.signOut()
            await refresh()
          }}
        >
          Sign out
        </button>
        {backend.mode === 'local' && <p className="muted tiny">Running in local demo mode (no backend configured).</p>}
      </section>

      {showInstall && <InstallSheet onClose={() => setShowInstall(false)} />}
    </main>
  )
}
