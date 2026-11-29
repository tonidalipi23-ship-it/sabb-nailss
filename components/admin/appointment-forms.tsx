'use client'

import { useEffect, useState } from 'react'
import { ActionForm, ConfirmSubmit, Field, Submit, Toggle, inputCls } from './ui'
import { cancelAppointment, createAppointment, setStatus, updateAppointment } from '@/app/admin/_actions/appointments'
import { toLocalTime } from '@/lib/format'
import type { Client, Service } from '@/lib/types'

type ServiceLite = Pick<Service, 'id' | 'name' | 'duration_minutes' | 'price_cents'>

/** Créneaux libres pour aider à choisir (l'admin peut tout de même saisir une autre heure). */
function FreeSlots({ serviceId, date, tz, onPick }: { serviceId: string; date: string; tz: string; onPick: (t: string) => void }) {
  const [slots, setSlots] = useState<string[] | null>(null)
  useEffect(() => {
    if (!serviceId || !date) return setSlots(null)
    let cancelled = false
    fetch(`/api/availability?service=${serviceId}&date=${date}`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((b) => !cancelled && setSlots(b.slots ?? []))
      .catch(() => !cancelled && setSlots([]))
    return () => {
      cancelled = true
    }
  }, [serviceId, date])
  if (!slots) return null
  return (
    <div className="sm:col-span-2">
      <p className="mb-2 text-xs text-brume">{slots.length ? 'Créneaux libres ce jour-là (cliquez pour remplir) :' : 'Aucun créneau libre selon vos horaires ce jour-là. Vous pouvez quand même saisir une heure.'}</p>
      <div className="flex flex-wrap gap-1.5">
        {slots.map((s) => (
          <button key={s} type="button" onClick={() => onPick(toLocalTime(s, tz))} className="rounded-full border border-nude bg-white px-3 py-1 text-sm tabular-nums hover:border-laque">
            {toLocalTime(s, tz)}
          </button>
        ))}
      </div>
    </div>
  )
}

export function EditAppointment({
  id,
  services,
  serviceId,
  date,
  time,
  duration,
  total,
  adminNotes,
  tz,
  hasEmail,
}: {
  id: string
  services: ServiceLite[]
  serviceId: string | null
  date: string
  time: string
  duration: number
  total: string
  adminNotes: string
  tz: string
  hasEmail: boolean
}) {
  const [svc, setSvc] = useState(serviceId ?? '')
  const [d, setD] = useState(date)
  const [t, setT] = useState(time)
  const [dur, setDur] = useState(duration)
  return (
    <ActionForm action={updateAppointment} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="id" value={id} />
      <Field label="Prestation" className="sm:col-span-2">
        <select
          name="service_id"
          value={svc}
          onChange={(e) => {
            setSvc(e.target.value)
            const found = services.find((x) => x.id === e.target.value)
            if (found) setDur(found.duration_minutes)
          }}
          className={inputCls}
        >
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Date">
        <input type="date" name="date" value={d} onChange={(e) => setD(e.target.value)} required className={inputCls} />
      </Field>
      <Field label="Heure">
        <input type="time" name="time" value={t} onChange={(e) => setT(e.target.value)} step={300} required className={inputCls} />
      </Field>
      <FreeSlots serviceId={svc} date={d} tz={tz} onPick={setT} />
      <Field label="Durée (minutes)">
        <input type="number" name="duration" value={dur} onChange={(e) => setDur(Number(e.target.value))} min={5} step={5} required className={inputCls} />
      </Field>
      <Field label="Total" hint="Montant à encaisser, remise incluse.">
        <input name="total" defaultValue={total} inputMode="decimal" className={inputCls} />
      </Field>
      <Field label="Notes internes" hint="Visibles uniquement par vous." className="sm:col-span-2">
        <textarea name="admin_notes" defaultValue={adminNotes} rows={3} className={inputCls} />
      </Field>
      <div className="flex flex-wrap items-center justify-between gap-4 sm:col-span-2">
        {hasEmail ? <Toggle name="notify" defaultChecked label="Prévenir la cliente si l’horaire change" /> : <span />}
        <Submit>Enregistrer</Submit>
      </div>
    </ActionForm>
  )
}

export function CancelAppointment({ id, depositPaid, hasEmail }: { id: string; depositPaid: boolean; hasEmail: boolean }) {
  return (
    <ActionForm action={cancelAppointment} className="space-y-4">
      <input type="hidden" name="id" value={id} />
      <Field label="Motif (communiqué à la cliente)">
        <input name="reason" placeholder="Ex. : imprévu personnel, nous vous recontactons" className={inputCls} />
      </Field>
      {depositPaid && <Toggle name="refund" defaultChecked label="Rembourser l’acompte" hint="Remboursement Stripe automatique." />}
      {hasEmail && <Toggle name="notify" defaultChecked label="Envoyer un e-mail d’annulation" />}
      <ConfirmSubmit confirm="Confirmer l’annulation" className="border border-alerte/30 px-4 py-2">
        Annuler le rendez-vous
      </ConfirmSubmit>
    </ActionForm>
  )
}

export function StatusButtons({ id, status }: { id: string; status: string }) {
  const options =
    status === 'completed' || status === 'no_show'
      ? [{ value: 'confirmed', label: 'Remettre en confirmé' }]
      : [
          { value: 'completed', label: 'Marquer comme effectué' },
          { value: 'no_show', label: 'Cliente absente' },
        ]
  return (
    <ActionForm action={setStatus} className="flex flex-wrap gap-2">
      <input type="hidden" name="id" value={id} />
      {options.map((o) => (
        <Submit key={o.value} name="status" value={o.value} variant="ghost">
          {o.label}
        </Submit>
      ))}
    </ActionForm>
  )
}

export function NewAppointment({
  clients,
  services,
  defaultDate,
  defaultClient,
  tz,
  currency,
}: {
  clients: Pick<Client, 'id' | 'first_name' | 'last_name' | 'phone' | 'email'>[]
  services: ServiceLite[]
  defaultDate: string
  defaultClient?: string
  tz: string
  currency: string
}) {
  const [client, setClient] = useState(defaultClient ?? 'new')
  const [svc, setSvc] = useState(services[0]?.id ?? '')
  const [d, setD] = useState(defaultDate)
  const [t, setT] = useState('')
  const current = services.find((s) => s.id === svc)
  const [dur, setDur] = useState(current?.duration_minutes ?? 60)
  const [total, setTotal] = useState(current ? (current.price_cents / 100).toString() : '')

  return (
    <ActionForm action={createAppointment} className="space-y-8">
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-semibold">Cliente</legend>
        <Field label="Fiche cliente" className="sm:col-span-2">
          <select name="client_id" value={client} onChange={(e) => setClient(e.target.value)} className={inputCls}>
            <option value="new">Nouvelle cliente</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.last_name} {c.first_name}
                {c.phone ? ` (${c.phone})` : ''}
              </option>
            ))}
          </select>
        </Field>
        {client === 'new' && (
          <>
            <Field label="Prénom">
              <input name="first_name" required className={inputCls} />
            </Field>
            <Field label="Nom">
              <input name="last_name" required className={inputCls} />
            </Field>
            <Field label="Téléphone">
              <input name="phone" type="tel" className={inputCls} />
            </Field>
            <Field label="E-mail" hint="Facultatif, nécessaire pour la confirmation et le rappel.">
              <input name="email" type="email" className={inputCls} />
            </Field>
          </>
        )}
      </fieldset>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-semibold">Rendez-vous</legend>
        <Field label="Prestation" className="sm:col-span-2">
          <select
            name="service_id"
            value={svc}
            onChange={(e) => {
              setSvc(e.target.value)
              const found = services.find((x) => x.id === e.target.value)
              if (found) {
                setDur(found.duration_minutes)
                setTotal((found.price_cents / 100).toString())
              }
            }}
            className={inputCls}
          >
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input type="date" name="date" value={d} onChange={(e) => setD(e.target.value)} required className={inputCls} />
        </Field>
        <Field label="Heure">
          <input type="time" name="time" value={t} onChange={(e) => setT(e.target.value)} step={300} required className={inputCls} />
        </Field>
        <FreeSlots serviceId={svc} date={d} tz={tz} onPick={setT} />
        <Field label="Durée (minutes)">
          <input type="number" name="duration" value={dur} onChange={(e) => setDur(Number(e.target.value))} min={5} step={5} className={inputCls} />
        </Field>
        <Field label={`Total (${currency})`}>
          <input name="total" value={total} onChange={(e) => setTotal(e.target.value)} inputMode="decimal" className={inputCls} />
        </Field>
        <Field label="Statut">
          <select name="status" defaultValue="confirmed" className={inputCls}>
            <option value="confirmed">Confirmé</option>
            <option value="pending">À valider</option>
          </select>
        </Field>
        <Field label="Notes internes" className="sm:col-span-2">
          <textarea name="admin_notes" rows={2} className={inputCls} />
        </Field>
      </fieldset>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-nude pt-6">
        <Toggle name="notify" defaultChecked label="Envoyer la confirmation par e-mail" hint="Si une adresse e-mail est connue." />
        <Submit>Créer le rendez-vous</Submit>
      </div>
    </ActionForm>
  )
}
