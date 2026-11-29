'use client'

import { useActionState, useEffect, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { ActionResult } from '@/lib/admin'
import { saveDay, saveWeekday } from '@/app/admin/_actions/days'

const TIMES = Array.from({ length: (22 - 7) * 2 + 1 }, (_, i) => {
  const m = 7 * 60 + i * 30
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
})

const PRESETS = [
  { label: 'Matin', start: '09:00', end: '12:00' },
  { label: 'Après-midi', start: '13:30', end: '18:00' },
  { label: 'Fin de journée', start: '16:00', end: '20:00' },
  { label: 'Journée', start: '09:00', end: '18:00' },
]

export type DayStatus = { open: boolean; text: string; custom?: boolean; absent?: boolean }

/** Une ligne « jour » : on la touche, on choisit Ouvert / Fermé et les heures, on enregistre. */
export function DayEditor({
  kind,
  id,
  label,
  sub,
  status,
  initial,
  appointments = 0,
  highlight,
}: {
  kind: 'day' | 'weekday'
  id: string
  label: string
  sub?: string
  status: DayStatus
  initial: { start: string; end: string }
  appointments?: number
  highlight?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<'ouvert' | 'ferme'>(status.open ? 'ouvert' : 'ferme')
  const [start, setStart] = useState(initial.start)
  const [end, setEnd] = useState(initial.end)
  const [state, action] = useActionState<ActionResult, FormData>(kind === 'day' ? saveDay : saveWeekday, null)

  useEffect(() => {
    if (state?.ok) setOpen(false)
  }, [state])

  return (
    <li className={cn('overflow-hidden rounded-2xl border bg-perle transition', open ? 'border-laque/40 shadow-[0_18px_40px_-28px_rgb(69_51_44/0.6)]' : 'border-nude/80')}>
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left" aria-expanded={open}>
        <span className="min-w-0 flex-1">
          <span className={cn('block text-[1.02rem] font-semibold', highlight && 'text-laque')}>{label}</span>
          {sub && <span className="block text-xs text-brume">{sub}</span>}
        </span>
        {appointments > 0 && (
          <span className="rounded-full bg-laque px-2.5 py-1 text-xs font-semibold text-lait">
            {appointments} rdv
          </span>
        )}
        <span
          className={cn(
            'rounded-full px-3 py-1.5 text-sm font-semibold tabular-nums',
            status.absent ? 'bg-alerte/10 text-alerte' : status.open ? 'bg-rose text-laque' : 'bg-nude/50 text-brume',
          )}
        >
          {status.text}
        </span>
        <ChevronDown className={cn('size-4 shrink-0 text-brume transition', open && 'rotate-180')} aria-hidden />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.25 }} className="overflow-hidden">
            <form action={action} className="border-t border-nude px-4 pt-4 pb-5">
              <input type="hidden" name={kind === 'day' ? 'day' : 'weekday'} value={id} />
              <input type="hidden" name="mode" value={mode} />

              <div className="grid grid-cols-2 gap-1 rounded-full bg-voile p-1" role="radiogroup" aria-label="Ce jour-là">
                {(['ouvert', 'ferme'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={mode === m}
                    onClick={() => setMode(m)}
                    className={cn('rounded-full py-2.5 text-[0.95rem] font-semibold transition', mode === m ? 'bg-laque text-lait shadow' : 'text-encre/70')}
                  >
                    {m === 'ouvert' ? 'Je travaille' : 'Fermé'}
                  </button>
                ))}
              </div>

              {mode === 'ouvert' && (
                <>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {PRESETS.map((p) => {
                      const on = p.start === start && p.end === end
                      return (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            setStart(p.start)
                            setEnd(p.end)
                          }}
                          className={cn('rounded-full border px-3.5 py-2 text-sm transition', on ? 'border-laque bg-laque text-lait' : 'border-nude bg-white hover:border-laque')}
                        >
                          {p.label} <span className={cn('tabular-nums', on ? 'text-lait/75' : 'text-brume')}>{p.start.replace(':00', 'h').replace(':', 'h')}–{p.end.replace(':00', 'h').replace(':', 'h')}</span>
                        </button>
                      )
                    })}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="mb-1 block text-sm text-brume">De</span>
                      <select name="start" value={start} onChange={(e) => setStart(e.target.value)} className="w-full rounded-xl border border-nude bg-white px-3 py-3 text-[1.05rem] tabular-nums">
                        {TIMES.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-sm text-brume">À</span>
                      <select name="end" value={end} onChange={(e) => setEnd(e.target.value)} className="w-full rounded-xl border border-nude bg-white px-3 py-3 text-[1.05rem] tabular-nums">
                        {TIMES.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                </>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-2">
                <SaveButton />
                {kind === 'day' && status.custom && (
                  <button
                    type="submit"
                    onClick={(e) => {
                      const form = e.currentTarget.form
                      const input = form?.querySelector<HTMLInputElement>('input[name=mode]')
                      if (input) input.value = 'habituel'
                    }}
                    className="rounded-full px-4 py-3 text-sm text-brume underline-offset-4 hover:underline"
                  >
                    Remettre comme d’habitude
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {state?.message && !open && (
        <p className={cn('flex items-start gap-2 border-t px-4 py-2.5 text-sm', state.ok ? 'border-succes/20 bg-succes/10 text-succes' : 'border-alerte/20 bg-alerte/10 text-alerte')} role="status">
          {state.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0" /> : <CircleAlert className="mt-0.5 size-4 shrink-0" />}
          {state.message}
        </p>
      )}
      {state && !state.ok && open && <p className="px-4 pb-4 text-sm text-alerte">{state.message}</p>}
    </li>
  )
}

function SaveButton() {
  const { pending } = useFormStatus()
  return (
    <button type="submit" disabled={pending} className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-laque px-6 py-3 font-semibold text-lait transition hover:bg-cerise disabled:opacity-60 sm:flex-none">
      {pending && <LoaderCircle className="size-4 animate-spin" />} Enregistrer
    </button>
  )
}
