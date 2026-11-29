'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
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
    <form onSubmit={onSubmit} className="w-full max-w-sm rounded-[2rem] bg-perle p-8 shadow-[0_30px_80px_-40px_rgb(69_51_44/0.5)]">
      <h1 className="font-display text-3xl text-laque" style={{ fontWeight: 400 }}>
        {mode === 'login' ? 'Espace admin' : 'Mot de passe oublié'}
      </h1>
      <p className="mt-1 text-sm text-brume">
        {mode === 'login' ? 'Connectez-vous pour gérer vos rendez-vous.' : 'Recevez un lien par e-mail pour en choisir un nouveau.'}
      </p>
      <label className="mt-6 block">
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
      <button type="submit" disabled={loading} className="btn-laque mt-6 w-full">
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
    <main className="grid min-h-[100svh] place-items-center bg-lait px-5">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  )
}
