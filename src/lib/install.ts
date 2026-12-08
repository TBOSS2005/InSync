import { useEffect, useState } from 'react'

// The browser's install prompt event (Chromium only; not in the DOM typings).
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type Platform = 'ios' | 'ios-other' | 'android' | 'desktop'

let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

// Capture as early as possible: the event fires once, often before React mounts.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  deferred = e as BeforeInstallPromptEvent
  emit()
})
window.addEventListener('appinstalled', () => {
  deferred = null
  localStorage.setItem('insync:installed', '1')
  emit()
})

export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function detectPlatform(): Platform {
  const ua = navigator.userAgent
  const iOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (iOS) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? 'ios-other' : 'ios'
  if (/Android/i.test(ua)) return 'android'
  return 'desktop'
}

export interface InstallState {
  installed: boolean
  /** True when the browser offers a one-tap install button. */
  canPrompt: boolean
  platform: Platform
  prompt: () => Promise<boolean>
}

export function useInstall(): InstallState {
  const [, force] = useState(0)
  const [standalone, setStandalone] = useState(isStandalone)

  useEffect(() => {
    const l = () => force((n) => n + 1)
    listeners.add(l)
    const mq = window.matchMedia('(display-mode: standalone)')
    const onMq = () => setStandalone(isStandalone())
    mq.addEventListener('change', onMq)
    return () => {
      listeners.delete(l)
      mq.removeEventListener('change', onMq)
    }
  }, [])

  return {
    installed: standalone,
    canPrompt: deferred !== null,
    platform: detectPlatform(),
    prompt: async () => {
      if (!deferred) return false
      await deferred.prompt()
      const { outcome } = await deferred.userChoice
      deferred = null
      emit()
      return outcome === 'accepted'
    },
  }
}

const DISMISS_KEY = 'insync:install-dismissed'
export const installDismissedRecently = () =>
  Date.now() - Number(localStorage.getItem(DISMISS_KEY) ?? 0) < 7 * 86_400_000
export const dismissInstall = () => localStorage.setItem(DISMISS_KEY, String(Date.now()))
