import { useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { dismissInstall, installDismissedRecently, useInstall, type Platform } from '../lib/install'

function Steps({ platform }: { platform: Platform }) {
  switch (platform) {
    case 'ios':
      return (
        <ol className="steps">
          <li>
            Tap the <b>Share</b> button <ShareIcon /> in Safari’s toolbar.
          </li>
          <li>
            Scroll down and tap <b>Add to Home Screen</b>.
          </li>
          <li>
            Tap <b>Add</b>. InSync will appear on your home screen.
          </li>
        </ol>
      )
    case 'ios-other':
      return (
        <ol className="steps">
          <li>
            Tap the <b>Share</b> button <ShareIcon /> (in the address bar or menu).
          </li>
          <li>
            Choose <b>Add to Home Screen</b>.
          </li>
          <li>
            If you don’t see it, open this page in <b>Safari</b> and try again.
          </li>
        </ol>
      )
    case 'android':
      return (
        <ol className="steps">
          <li>
            Open your browser menu <b>⋮</b>.
          </li>
          <li>
            Tap <b>Install app</b> or <b>Add to Home screen</b>.
          </li>
          <li>Confirm. InSync opens like any other app.</li>
        </ol>
      )
    default:
      return (
        <ol className="steps">
          <li>
            In Chrome or Edge, click the <b>install icon</b> at the right of the address bar.
          </li>
          <li>
            Or open the browser menu and choose <b>Install InSync</b>.
          </li>
          <li>Best on your phone though: open this same link there.</li>
        </ol>
      )
  }
}

function ShareIcon() {
  return (
    <svg className="inline-icon" viewBox="0 0 24 24" aria-label="Share icon">
      <path d="M12 3v12M7 8l5-5 5 5M5 12v8h14v-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function InstallSheet({ onClose }: { onClose: () => void }) {
  const { canPrompt, prompt, platform } = useInstall()
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="Install InSync" onClick={(e) => e.stopPropagation()}>
        <img src="/pwa-192x192.png" alt="" className="sheet-icon" />
        <h2>Get the InSync app</h2>
        <p className="muted">Full screen, on your home screen, and quicker to open every day.</p>
        {canPrompt ? (
          <button
            className="btn primary block"
            onClick={async () => {
              if (await prompt()) onClose()
            }}
          >
            Install InSync
          </button>
        ) : (
          <Steps platform={platform} />
        )}
        <button className="btn ghost block" onClick={onClose}>
          Not now
        </button>
      </div>
    </div>
  )
}

/** Shown on home until installed or dismissed (comes back after a week). */
export function InstallBanner() {
  const { installed } = useInstall()
  const [hidden, setHidden] = useState(installDismissedRecently)
  const [open, setOpen] = useState(false)
  if (installed || hidden) return null
  return (
    <>
      <div className="banner">
        <img src="/pwa-64x64.png" alt="" width={36} height={36} />
        <div className="grow">
          <b>Add InSync to your home screen</b>
          <div className="muted small">Takes 10 seconds</div>
        </div>
        <button className="btn small primary" onClick={() => setOpen(true)}>
          Install
        </button>
        <button
          className="icon-btn"
          aria-label="Dismiss"
          onClick={() => {
            dismissInstall()
            setHidden(true)
          }}
        >
          ×
        </button>
      </div>
      {open && <InstallSheet onClose={() => setOpen(false)} />}
    </>
  )
}

/** Service worker lifecycle: tell the user when a new version is ready. */
export function UpdateToast() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Check for a new version every hour while the app is open.
      if (reg) setInterval(() => void reg.update(), 60 * 60 * 1000)
    },
  })
  if (!needRefresh) return null
  return (
    <div className="toast" role="status">
      <span>A new version of InSync is ready.</span>
      <button className="btn small primary" onClick={() => void updateServiceWorker(true)}>
        Update
      </button>
      <button className="icon-btn" aria-label="Later" onClick={() => setNeedRefresh(false)}>
        ×
      </button>
    </div>
  )
}
