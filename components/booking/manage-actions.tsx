'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'

export function CancelBooking({ token, refundNote }: { token: string; refundNote: string | null }) {
  const router = useRouter()
  const [confirming, setConfirming] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function cancel() {
    setLoading(true)
    setError(null)
    const res = await fetch(`/api/bookings/${token}/cancel`, { method: 'POST' }).catch(() => null)
    const body = await res?.json().catch(() => null)
    setLoading(false)
    if (res?.ok) return router.refresh()
    setError(body?.error ?? 'L’annulation a échoué. Réessayez ou contactez l’atelier.')
  }

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} className="btn-ghost w-full text-alerte sm:w-auto">
        Annuler le rendez-vous
      </button>
    )
  }
  return (
    <div className="rounded-[1.5rem] border border-alerte/30 bg-alerte/5 p-5" role="alertdialog" aria-label="Confirmer l’annulation">
      <p className="font-semibold">Annuler ce rendez-vous ?</p>
      <p className="mt-1 text-sm text-encre/75">Le créneau sera libéré pour une autre cliente.{refundNote ? ` ${refundNote}` : ''}</p>
      {error && <p className="mt-3 text-sm text-alerte">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={cancel} disabled={loading} className="btn bg-alerte text-white hover:bg-alerte/90">
          {loading && <LoaderCircle className="size-4 animate-spin" />}
          Oui, annuler
        </button>
        <button type="button" onClick={() => setConfirming(false)} className="btn-ghost">
          Garder mon rendez-vous
        </button>
      </div>
    </div>
  )
}

/** Après le paiement, Stripe prévient le site en quelques secondes : on actualise. */
export function AwaitPayment() {
  const router = useRouter()
  useEffect(() => {
    let n = 0
    const id = setInterval(() => {
      n++
      router.refresh()
      if (n > 12) clearInterval(id)
    }, 2500)
    return () => clearInterval(id)
  }, [router])
  return (
    <p className="mt-4 flex items-center gap-2 text-sm text-lait/80">
      <LoaderCircle className="size-4 animate-spin" /> Paiement reçu, confirmation en cours…
    </p>
  )
}
