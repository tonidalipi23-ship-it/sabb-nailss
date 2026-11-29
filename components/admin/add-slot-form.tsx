'use client'

import { useActionState, useEffect, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { CircleAlert, CircleCheck, LoaderCircle, Plus } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { ActionResult } from '@/lib/admin'
import { addSlot } from '@/app/admin/_actions/slots'

/** Ajouter un horaire : la date, l'heure, « Ajouter ». La date reste pour enchaîner. */
export function AddSlotForm({ today }: { today: string }) {
  const [state, action] = useActionState<ActionResult, FormData>(addSlot, null)
  const [date, setDate] = useState(today)
  const [time, setTime] = useState('')

  useEffect(() => {
    if (state?.ok) setTime('')
  }, [state])

  const field = 'w-full rounded-2xl border border-nude bg-white px-4 py-3.5 text-[1.1rem] tabular-nums outline-none focus:border-laque focus:ring-4 focus:ring-laque/10'

  return (
    <form action={action} className="rounded-[1.5rem] bg-perle p-5 ring-1 ring-nude/80 sm:p-6">
      <h2 className="font-display text-[1.35rem] font-semibold text-laque">Ajouter un horaire</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-brume">Date</span>
          <input type="date" name="date" value={date} min={today} onChange={(e) => setDate(e.target.value)} required className={field} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium text-brume">Heure</span>
          <input type="time" name="time" value={time} step={300} onChange={(e) => setTime(e.target.value)} required className={field} />
        </label>
      </div>
      <AddButton />
      {state?.message && (
        <p role="status" className={cn('mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-sm', state.ok ? 'bg-succes/10 text-succes' : 'bg-alerte/10 text-alerte')}>
          {state.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0" /> : <CircleAlert className="mt-0.5 size-4 shrink-0" />}
          {state.message}
        </p>
      )}
    </form>
  )
}

function AddButton() {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-laque px-6 py-4 text-base font-semibold text-lait transition hover:bg-cerise disabled:opacity-60"
    >
      {pending ? <LoaderCircle className="size-5 animate-spin" /> : <Plus className="size-5" />} Ajouter
    </button>
  )
}
