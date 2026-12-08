import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './lib/install' // start listening for the install prompt before React renders
import { UpdateToast } from './components/Install'
import { Home } from './pages/Home'
import { History, Settings } from './pages/More'
import { JoinWhileSignedIn, Pair, Welcome } from './pages/Onboarding'
import { Daily, Play, RoundPage } from './pages/Play'
import { AppProvider, useApp } from './state'
import './styles.css'

function Router() {
  const { ready, me, couple } = useApp()
  if (!ready) return <main className="screen center"><p className="muted">Loading…</p></main>

  if (!me)
    return (
      <Routes>
        <Route path="/join/:code" element={<Welcome />} />
        <Route path="*" element={<Welcome />} />
      </Routes>
    )

  const paired = couple && couple.members.length >= 2
  if (!paired)
    return (
      <Routes>
        <Route path="/join/:code" element={<JoinWhileSignedIn />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Pair />} />
      </Routes>
    )

  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/daily" element={<Daily />} />
      <Route path="/play/:roundId" element={<Play />} />
      <Route path="/round/:roundId" element={<RoundPage />} />
      <Route path="/history" element={<History />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AppProvider>
        <Router />
        <UpdateToast />
      </AppProvider>
    </BrowserRouter>
  </StrictMode>,
)
