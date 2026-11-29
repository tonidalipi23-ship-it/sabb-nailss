'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { useFormStatus } from 'react-dom'
import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { ActionResult } from '@/lib/admin'
import type { AppointmentStatus } from '@/lib/types'

type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>

/** Formulaire relié à une Server Action, avec message de retour. */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
}: {
  action: Action
  children: React.ReactNode
  className?: string
  resetOnSuccess?: boolean
}) {
  const [state, formAction] = useActionState(action, null)
  const ref = useRef<HTMLFormElement>(null)
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    if (!state) return
    setVisible(true)
    if (state.ok && resetOnSuccess) ref.current?.reset()
    const t = setTimeout(() => setVisible(false), state.ok ? 3500 : 8000)
    return () => clearTimeout(t)
  }, [state, resetOnSuccess])
  return (
    <form ref={ref} action={formAction} className={className}>
      {children}
      {state?.message && visible && (
        <p
          role="status"
          className={cn(
            'mt-3 flex items-start gap-2 rounded-xl px-3 py-2 text-sm',
            state.ok ? 'bg-succes/10 text-succes' : 'bg-alerte/10 text-alerte',
          )}
        >
          {state.ok ? <CircleCheck className="mt-0.5 size-4 shrink-0" /> : <CircleAlert className="mt-0.5 size-4 shrink-0" />}
          {state.message}
        </p>
      )}
    </form>
  )
}

export function Submit({
  children,
  variant = 'primary',
  className,
  name,
  value,
}: {
  children: React.ReactNode
  variant?: 'primary' | 'ghost' | 'danger'
  className?: string
  name?: string
  value?: string
}) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition disabled:opacity-60',
        variant === 'primary' && 'bg-laque text-lait hover:bg-cerise',
        variant === 'ghost' && 'border border-nude bg-perle text-encre hover:border-laque',
        variant === 'danger' && 'border border-alerte/30 text-alerte hover:bg-alerte/10',
        className,
      )}
    >
      {pending && <LoaderCircle className="size-4 animate-spin" />}
      {children}
    </button>
  )
}

/** Bouton de suppression en deux temps (pas de boîte de dialogue). */
export function ConfirmSubmit({ children, confirm = 'Confirmer ?', className }: { children: React.ReactNode; confirm?: string; className?: string }) {
  const [armed, setArmed] = useState(false)
  const { pending } = useFormStatus()
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(t)
  }, [armed])
  if (!armed) {
    return (
      <button type="button" onClick={() => setArmed(true)} className={cn('rounded-full px-3 py-1.5 text-sm text-alerte hover:bg-alerte/10', className)}>
        {children}
      </button>
    )
  }
  return (
    <button type="submit" disabled={pending} className={cn('rounded-full bg-alerte px-3 py-1.5 text-sm font-semibold text-white', className)}>
      {pending ? <LoaderCircle className="size-4 animate-spin" /> : confirm}
    </button>
  )
}

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string
  hint?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <label className={cn('block', className)}>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-brume">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl border border-nude bg-white px-3.5 py-2.5 text-[0.95rem] outline-none transition focus:border-laque focus:ring-4 focus:ring-laque/10'

export function Toggle({ name, defaultChecked, label, hint }: { name: string; defaultChecked?: boolean; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative mt-0.5 h-6 w-10 shrink-0 rounded-full bg-nude transition peer-checked:bg-laque peer-focus-visible:ring-4 peer-focus-visible:ring-laque/20 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-4" />
      <span>
        <span className="block text-[0.95rem] font-medium">{label}</span>
        {hint && <span className="block text-xs text-brume">{hint}</span>}
      </span>
    </label>
  )
}

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  confirmed: 'Confirmé',
  pending: 'À valider',
  awaiting_payment: 'Paiement en cours',
  completed: 'Effectué',
  cancelled: 'Annulé',
  no_show: 'Absente',
  expired: 'Expiré',
}

const STATUS_STYLE: Record<AppointmentStatus, string> = {
  confirmed: 'bg-succes/12 text-succes',
  pending: 'bg-alerte/12 text-alerte',
  awaiting_payment: 'bg-voile text-brume',
  completed: 'bg-laque/10 text-laque',
  cancelled: 'bg-encre/8 text-encre/50 line-through',
  no_show: 'bg-cerise/10 text-cerise',
  expired: 'bg-encre/8 text-encre/50',
}

export function StatusBadge({ status }: { status: AppointmentStatus }) {
  return <span className={cn('inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold', STATUS_STYLE[status])}>{STATUS_LABEL[status]}</span>
}
