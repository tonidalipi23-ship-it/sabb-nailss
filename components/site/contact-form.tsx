'use client'

import { useState } from 'react'
import { CircleCheck, LoaderCircle } from 'lucide-react'

export function ContactForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setState('sending')
    const data = Object.fromEntries(new FormData(e.currentTarget))
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    }).catch(() => null)
    if (res?.ok) return setState('sent')
    const body = await res?.json().catch(() => null)
    setError(body?.error ?? "Le message n'a pas pu être envoyé. Vérifiez votre connexion et réessayez.")
    setState('idle')
  }

  if (state === 'sent') {
    return (
      <div className="rounded-[1.75rem] bg-perle p-8" role="status">
        <CircleCheck className="size-8 text-succes" />
        <p className="display-md mt-4">Message envoyé</p>
        <p className="mt-2 text-encre/75">Réponse par e-mail ou téléphone, en général sous 24 heures ouvrées.</p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate={false}>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block">
          <span className="field-label">Prénom et nom</span>
          <input name="name" required autoComplete="name" className="field" />
        </label>
        <label className="block">
          <span className="field-label">Téléphone (facultatif)</span>
          <input name="phone" type="tel" autoComplete="tel" className="field" />
        </label>
      </div>
      <label className="block">
        <span className="field-label">E-mail</span>
        <input name="email" type="email" required autoComplete="email" className="field" />
      </label>
      <label className="block">
        <span className="field-label">Message</span>
        <textarea name="message" required rows={5} minLength={10} className="field resize-y" />
      </label>
      {/* Champ piège anti-robots, invisible pour les humaines */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {error && (
        <p className="rounded-2xl bg-alerte/10 px-4 py-3 text-sm text-alerte" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn-laque w-full sm:w-auto" disabled={state === 'sending'}>
        {state === 'sending' && <LoaderCircle className="size-4 animate-spin" />}
        Envoyer le message
      </button>
      <p className="text-sm text-brume">Pour prendre rendez-vous, la réservation en ligne est plus rapide qu&apos;un message.</p>
    </form>
  )
}
