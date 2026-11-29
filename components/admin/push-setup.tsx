'use client'

import { useCallback, useEffect, useState } from 'react'
import { BellOff, BellRing, CircleAlert, CircleCheck, Download, LoaderCircle, Share } from 'lucide-react'
import { cn } from '@/lib/cn'
import { env } from '@/lib/env'
import { getBrowserClient } from '@/lib/supabase/browser'

type State = 'loading' | 'ios-install' | 'unsupported' | 'denied' | 'off' | 'on'
type Note = { ok: boolean; text: string } | null
type InstallPrompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

const SW_URL = '/admin-sw.js'
const SCOPE = '/admin'
const FUNCTION_URL = `${env.supabaseUrl}/functions/v1/notify-admin`

function b64ToBytes(b64: string) {
  const base64 = (b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(base64)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

function isInstalled() {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

function deviceLabel() {
  if (isIOS()) return 'iPhone'
  if (/Android/i.test(navigator.userAgent)) return 'Android'
  return 'Ordinateur'
}

async function saveSubscription(sub: PushSubscription) {
  const j = sub.toJSON()
  const { error } = await getBrowserClient()
    .from('push_subscriptions')
    .upsert({ endpoint: j.endpoint, p256dh: j.keys?.p256dh, auth: j.keys?.auth, device: deviceLabel() }, { onConflict: 'endpoint' })
  if (error) throw new Error(error.message)
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Active les notifications de réservation sur l'appareil.
 * variant="banner" : n'apparaît que tant que l'appareil n'est pas activé (tableau de bord).
 * variant="panel"  : toujours visible (paramètres).
 */
export function PushSetup({ variant = 'panel' }: { variant?: 'banner' | 'panel' }) {
  const [state, setState] = useState<State>('loading')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<Note>(null)
  const [installPrompt, setInstallPrompt] = useState<InstallPrompt | null>(null)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as InstallPrompt)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)

    ;(async () => {
      const supported = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
      if (!supported) return setState(isIOS() && !isInstalled() ? 'ios-install' : 'unsupported')
      try {
        const reg = await navigator.serviceWorker.register(SW_URL, { scope: SCOPE, updateViaCache: 'none' })
        if (Notification.permission === 'denied') return setState('denied')
        const sub = await reg.pushManager.getSubscription()
        if (sub && Notification.permission === 'granted') {
          await saveSubscription(sub).catch(() => {})
          return setState('on')
        }
        setState('off')
      } catch {
        setState('unsupported')
      }
    })()

    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  const sendTest = useCallback(async () => {
    const sb = getBrowserClient()
    const { data, error } = await sb.from('push_outbox').insert({ kind: 'test' }).select('id').single()
    if (error || !data) throw new Error(error?.message ?? 'Envoi impossible')
    for (let i = 0; i < 8; i++) {
      await sleep(1200)
      const { data: row } = await sb.from('push_outbox').select('result').eq('id', data.id).single()
      const r = row?.result as { sent?: number; failed?: number; errors?: { status: number }[] } | null
      if (r) {
        if (r.sent) return setNote({ ok: true, text: 'Notification de test envoyée : elle arrive dans quelques secondes.' })
        const code = r.errors?.[0]?.status
        return setNote({ ok: false, text: `Le test n’a pas pu partir${code ? ` (code ${code})` : ''}. Désactivez puis réactivez les notifications.` })
      }
    }
    setNote({ ok: true, text: 'Test envoyé. S’il n’arrive pas d’ici une minute, désactivez puis réactivez les notifications.' })
  }, [])

  async function enable() {
    setBusy(true)
    setNote(null)
    try {
      // Doit être le premier appel du clic (exigence de l'iPhone).
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') {
        setState(permission === 'denied' ? 'denied' : 'off')
        return
      }
      const reg = await navigator.serviceWorker.ready
      const res = await fetch(FUNCTION_URL)
      const { publicKey } = (await res.json()) as { publicKey?: string }
      if (!res.ok || !publicKey) throw new Error('Service de notification indisponible.')
      const existing = await reg.pushManager.getSubscription()
      if (existing) await existing.unsubscribe()
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) })
      await saveSubscription(sub)
      setState('on')
      await sendTest()
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? `Activation impossible : ${e.message}` : 'Activation impossible.' })
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    setBusy(true)
    setNote(null)
    try {
      const reg = await navigator.serviceWorker.getRegistration(SCOPE)
      const sub = await reg?.pushManager.getSubscription()
      if (sub) {
        await getBrowserClient().from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
        await sub.unsubscribe()
      }
      setState('off')
      setNote({ ok: true, text: 'Cet appareil ne recevra plus d’alertes.' })
    } finally {
      setBusy(false)
    }
  }

  async function test() {
    setBusy(true)
    setNote(null)
    try {
      await sendTest()
    } catch (e) {
      setNote({ ok: false, text: e instanceof Error ? e.message : 'Envoi impossible.' })
    } finally {
      setBusy(false)
    }
  }

  async function install() {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice.catch(() => null)
    setInstallPrompt(null)
  }

  if (state === 'loading') return variant === 'panel' ? <Shell title="Notifications sur ce téléphone"><Spinner /></Shell> : null
  if (variant === 'banner' && (state === 'on' || state === 'unsupported')) return null

  const btn = 'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:opacity-60'
  const primary = cn(btn, 'bg-laque text-lait hover:bg-cerise')
  const ghost = cn(btn, 'border border-nude bg-white text-encre hover:border-laque')

  return (
    <Shell title={state === 'on' ? 'Notifications activées sur cet appareil' : 'Recevoir les réservations sur votre téléphone'} highlight={variant === 'banner'}>
      {state === 'ios-install' && (
        <div className="text-sm text-encre/80">
          <p>Sur iPhone, les notifications arrivent seulement dans l’app installée. C’est fait en trente secondes :</p>
          <ol className="mt-3 space-y-2">
            <li className="flex gap-3">
              <Step n={1} />
              <span>
                Dans Safari, touchez <Share className="inline size-4 -translate-y-0.5 text-laque" aria-label="Partager" /> en bas de l’écran.
              </span>
            </li>
            <li className="flex gap-3">
              <Step n={2} />
              <span>Choisissez « Sur l’écran d’accueil », puis « Ajouter ».</span>
            </li>
            <li className="flex gap-3">
              <Step n={3} />
              <span>Ouvrez « sabb admin » depuis la nouvelle icône et activez les notifications ici.</span>
            </li>
          </ol>
        </div>
      )}

      {state === 'unsupported' && (
        <p className="text-sm text-encre/80">
          Ce navigateur ne reçoit pas de notifications. Ouvrez l’admin dans Chrome sur Android, ou installez-la depuis Safari sur iPhone
          (iOS 16.4 ou plus récent).
        </p>
      )}

      {state === 'denied' && (
        <p className="text-sm text-encre/80">
          Les notifications sont bloquées pour l’admin. Autorisez-les dans les réglages du téléphone (sur iPhone : Réglages, Notifications,
          « sabb admin » ; sur Android : informations sur l’app ou paramètres du site dans Chrome), puis rouvrez l’app.
        </p>
      )}

      {state === 'off' && (
        <>
          <p className="text-sm text-encre/80">
            Une alerte à chaque nouvelle réservation ou annulation, même quand l’admin est fermée. Rien à installer d’autre.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={enable} disabled={busy} className={primary}>
              {busy ? <LoaderCircle className="size-4 animate-spin" /> : <BellRing className="size-4" />} Activer les notifications
            </button>
            {installPrompt && !isInstalled() && (
              <button type="button" onClick={install} className={ghost}>
                <Download className="size-4" /> Installer l’app
              </button>
            )}
          </div>
        </>
      )}

      {state === 'on' && (
        <>
          <p className="text-sm text-encre/80">Vous recevez une alerte à chaque nouvelle réservation et à chaque annulation par une cliente.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={test} disabled={busy} className={ghost}>
              {busy ? <LoaderCircle className="size-4 animate-spin" /> : <BellRing className="size-4" />} Envoyer un test
            </button>
            <button type="button" onClick={disable} disabled={busy} className={cn(btn, 'text-alerte hover:bg-alerte/10')}>
              <BellOff className="size-4" /> Désactiver sur cet appareil
            </button>
          </div>
        </>
      )}

      {note && (
        <p
          role="status"
          className={cn('mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-sm', note.ok ? 'bg-succes/10 text-succes' : 'bg-alerte/10 text-alerte')}
        >
          {note.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0" /> : <CircleAlert className="mt-0.5 size-4 shrink-0" />}
          {note.text}
        </p>
      )}
    </Shell>
  )
}

function Shell({ title, highlight, children }: { title: string; highlight?: boolean; children: React.ReactNode }) {
  return (
    <section className={cn('min-w-0 rounded-[1.5rem] border p-5 sm:p-6', highlight ? 'border-laque/30 bg-voile/60' : 'border-nude/70 bg-perle')}>
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <BellRing className="size-5 text-laque" /> {title}
      </h2>
      {children}
    </section>
  )
}

function Step({ n }: { n: number }) {
  return <span className="grid size-6 shrink-0 place-items-center rounded-full bg-laque text-xs font-semibold text-lait">{n}</span>
}

function Spinner() {
  return <LoaderCircle className="size-5 animate-spin text-brume" />
}
