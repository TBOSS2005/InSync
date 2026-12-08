import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { backend } from '../data'
import { InstallSheet } from '../components/Install'
import { useInstall } from '../lib/install'
import { useApp } from '../state'

export function Welcome() {
  const { refresh, changed } = useApp()
  const { code } = useParams()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showInstall, setShowInstall] = useState(false)
  const { installed } = useInstall()

  // Keep an invite code across sign-up so the partner lands straight in the couple.
  useEffect(() => {
    if (code) sessionStorage.setItem('insync:pending-code', code)
  }, [code])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    setBusy(true)
    setError('')
    try {
      await backend.signUp(name.trim())
      const pending = sessionStorage.getItem('insync:pending-code')
      if (pending) {
        sessionStorage.removeItem('insync:pending-code')
        try {
          await backend.joinCouple(pending)
          await changed()
          return
        } catch (err) {
          setError((err as Error).message)
        }
      }
      await refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="screen center">
      <div className="logo" aria-hidden>
        <span className="ring a" />
        <span className="ring b" />
      </div>
      <h1 className="title">InSync</h1>
      <p className="lead">Daily questions and little games for two. Find out how in sync you really are.</p>
      {code && <p className="pill">You’ve been invited. Enter your name to join.</p>}
      <form onSubmit={submit} className="stack">
        <label className="field">
          <span>Your first name</span>
          <input
            autoFocus
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Tishe"
            autoComplete="given-name"
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn primary block" disabled={busy || !name.trim()}>
          {busy ? 'One sec…' : code ? 'Join my partner' : 'Get started'}
        </button>
      </form>
      {!installed && (
        <button className="btn ghost" onClick={() => setShowInstall(true)}>
          Install the app
        </button>
      )}
      {backend.mode === 'local' && (
        <p className="muted small">Demo mode: data stays in this browser. Open a second tab to play as your partner.</p>
      )}
      {showInstall && <InstallSheet onClose={() => setShowInstall(false)} />}
    </main>
  )
}

export function Pair() {
  const { me, couple, changed } = useApp()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const inviteUrl = couple ? `${location.origin}/join/${couple.code}` : ''

  async function run(fn: () => Promise<unknown>) {
    setBusy(true)
    setError('')
    try {
      await fn()
      await changed()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function share() {
    const text = `Join me on InSync — let’s see how in sync we are 💞`
    if (navigator.share) {
      try {
        await navigator.share({ title: 'InSync', text, url: inviteUrl })
        return
      } catch {
        /* cancelled — fall through to copy */
      }
    }
    await navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (couple) {
    return (
      <main className="screen center">
        <h1>Invite your partner</h1>
        <p className="lead">Send them this code or link. You’ll be paired as soon as they join.</p>
        <div className="code" aria-label="Invite code">
          {couple.code.split('').map((c, i) => (
            <span key={i}>{c}</span>
          ))}
        </div>
        <button className="btn primary block" onClick={share}>
          {copied ? 'Link copied!' : 'Share invite link'}
        </button>
        <p className="muted small waiting">
          <span className="dot" /> Waiting for your partner…
        </p>
        <button className="btn ghost" disabled={busy} onClick={() => run(() => backend.leaveCouple())}>
          Cancel invite
        </button>
      </main>
    )
  }

  return (
    <main className="screen center">
      <h1>Hi {me?.name} 👋</h1>
      <p className="lead">Pair up with your partner to start playing.</p>
      <button className="btn primary block" disabled={busy} onClick={() => run(() => backend.createCouple())}>
        Create an invite code
      </button>
      <div className="divider">
        <span>or</span>
      </div>
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault()
          void run(() => backend.joinCouple(code))
        }}
      >
        <label className="field">
          <span>Enter your partner’s code</span>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ABC123"
            maxLength={6}
            autoCapitalize="characters"
            autoComplete="off"
            className="code-input"
          />
        </label>
        <button className="btn block" disabled={busy || code.trim().length < 6}>
          Join
        </button>
      </form>
      {error && <p className="error">{error}</p>}
    </main>
  )
}

/** /join/:code for someone who is already signed in. */
export function JoinWhileSignedIn() {
  const { code } = useParams()
  const { couple, changed } = useApp()
  const nav = useNavigate()
  const [error, setError] = useState('')
  const tried = useRef(false)
  useEffect(() => {
    if (couple) {
      nav('/', { replace: true })
      return
    }
    if (!code || tried.current) return
    tried.current = true
    backend
      .joinCouple(code)
      .then(() => changed())
      .then(() => nav('/', { replace: true }))
      .catch((e: Error) => setError(e.message))
  }, [code, couple, changed, nav])
  return (
    <main className="screen center">
      {error ? (
        <>
          <p className="error">{error}</p>
          <button className="btn" onClick={() => nav('/', { replace: true })}>
            Go home
          </button>
        </>
      ) : (
        <p className="muted">Joining…</p>
      )}
    </main>
  )
}
