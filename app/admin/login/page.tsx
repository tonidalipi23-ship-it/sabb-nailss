'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, LoaderCircle } from 'lucide-react'
import { Sparkle } from '@/components/site/sparkle'
import { getBrowserClient } from '@/lib/supabase/browser'

function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const [mode, setMode] = useState<'login' | 'reset'>('login')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    params.get('acces') === 'refuse'
      ? { ok: false, text: 'Ce compte n’a pas accès à l’administration.' }
      : params.get('lien') === 'invalide'
        ? { ok: false, text: 'Lien expiré ou invalide. Demandez-en un nouveau.' }
        : null,
  )

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const email = String(fd.get('email'))
    setLoading(true)
    setMessage(null)
    const sb = getBrowserClient()
    if (mode === 'login') {
      const { error } = await sb.auth.signInWithPassword({ email, password: String(fd.get('password')) })
      setLoading(false)
      if (error) return setMessage({ ok: false, text: 'E-mail ou mot de passe incorrect.' })
      const next = params.get('next')
      router.replace(next?.startsWith('/admin') ? next : '/admin')
      router.refresh()
    } else {
      const { error } = await sb.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/admin/auth/callback`,
      })
      setLoading(false)
      setMessage(
        error
          ? { ok: false, text: 'Envoi impossible pour le moment, réessayez dans quelques minutes.' }
          : { ok: true, text: 'Si ce compte existe, un lien de réinitialisation vient d’être envoyé.' },
      )
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-sm">
      <h2 className="display-md text-laque">{mode === 'login' ? 'Connexion' : 'Mot de passe oublié'}</h2>
      <p className="mt-2 text-[0.98rem] text-brume">
        {mode === 'login' ? 'Connectez-vous pour gérer vos rendez-vous.' : 'Recevez un lien par e-mail pour en choisir un nouveau.'}
      </p>
      <label className="mt-8 block">
        <span className="field-label">E-mail</span>
        <input name="email" type="email" required autoComplete="email" className="field" />
      </label>
      {mode === 'login' && (
        <label className="mt-4 block">
          <span className="field-label">Mot de passe</span>
          <input name="password" type="password" required autoComplete="current-password" className="field" />
        </label>
      )}
      {message && (
        <p className={`mt-4 rounded-xl px-3 py-2 text-sm ${message.ok ? 'bg-succes/10 text-succes' : 'bg-alerte/10 text-alerte'}`} role="status">
          {message.text}
        </p>
      )}
      <button type="submit" disabled={loading} className="btn-laque mt-7 w-full py-4">
        {loading && <LoaderCircle className="size-4 animate-spin" />}
        {mode === 'login' ? 'Se connecter' : 'Envoyer le lien'}
      </button>
      <button
        type="button"
        onClick={() => {
          setMode(mode === 'login' ? 'reset' : 'login')
          setMessage(null)
        }}
        className="mt-4 w-full text-center text-sm text-brume hover:text-laque"
      >
        {mode === 'login' ? 'Mot de passe oublié ?' : 'Retour à la connexion'}
      </button>
    </form>
  )
}

export default function LoginPage() {
  return (
    <main className="grid min-h-[100svh] bg-lait md:grid-cols-[1.05fr_1fr]">
      <div className="relative flex flex-col justify-between overflow-hidden bg-laque-deep px-6 pt-8 pb-10 text-lait md:px-14 md:py-14">
        <Link href="/" className="flex w-fit items-center gap-2 text-[0.95rem] text-lait/60 transition hover:text-lait">
          <ArrowLeft className="size-4" /> Retour au site
        </Link>
        <div className="mt-14 md:mt-0">
          <Sparkle className="size-4 text-or" />
          <h1 className="display-lg mt-5">Espace pro</h1>
          <p className="legende mt-3 max-w-[26ch] text-[1.1rem] text-lait/65">Vos rendez-vous, vos horaires et vos notifications.</p>
        </div>
        <div aria-hidden className="absolute -right-24 -bottom-24 hidden size-80 rounded-full border border-or/25 md:block" />
        <div aria-hidden className="absolute -right-10 -bottom-40 hidden size-80 rounded-full border border-or/15 md:block" />
      </div>
      <div className="grid place-items-center px-6 py-12 md:px-14">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  )
}
