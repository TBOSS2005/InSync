import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { backend, type Couple, type Me, type Member, type Snapshot } from './data'

interface AppState {
  ready: boolean
  me: Me | null
  couple: Couple | null
  partner: Member | undefined
  snap: Snapshot
  /** Reload everything from the backend. */
  refresh: () => Promise<void>
  /** Reload and ping the partner's device. */
  changed: () => Promise<void>
}

const empty: Snapshot = { rounds: [], answers: [], progress: [] }
const Ctx = createContext<AppState | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [me, setMe] = useState<Me | null>(null)
  const [couple, setCouple] = useState<Couple | null>(null)
  const [snap, setSnap] = useState<Snapshot>(empty)

  const refresh = useCallback(async () => {
    try {
      const m = await backend.getMe()
      setMe(m)
      const c = m ? await backend.getCouple() : null
      setCouple(c)
      setSnap(c ? await backend.snapshot() : empty)
    } catch (e) {
      console.error('refresh failed', e)
    } finally {
      setReady(true)
    }
  }, [])

  const changed = useCallback(async () => {
    await refresh()
    const c = await backend.getCouple().catch(() => null)
    if (c) backend.notify(c.id)
  }, [refresh])

  useEffect(() => {
    void refresh()
  }, [refresh])

  // Live updates: partner pings + refetch when the app comes back into view + a slow poll.
  useEffect(() => {
    if (!couple) return
    const unsub = backend.subscribe(couple.id, () => void refresh())
    const onVisible = () => document.visibilityState === 'visible' && void refresh()
    document.addEventListener('visibilitychange', onVisible)
    const timer = setInterval(() => document.visibilityState === 'visible' && void refresh(), 30_000)
    return () => {
      unsub()
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(timer)
    }
  }, [couple?.id, refresh])

  const value = useMemo<AppState>(
    () => ({
      ready,
      me,
      couple,
      partner: couple?.members.find((m) => m.id !== me?.id),
      snap,
      refresh,
      changed,
    }),
    [ready, me, couple, snap, refresh, changed],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useApp(): AppState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useApp outside AppProvider')
  return v
}
