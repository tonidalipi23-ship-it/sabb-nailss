import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CalendarPlus, Check, Clock, CreditCard, ImageIcon, MapPin } from 'lucide-react'
import { clientCancellation, getByToken, getInspirationCount } from '@/lib/appointments'
import { InspirationUpload } from '@/components/booking/inspiration-upload'
import { isDemo } from '@/lib/env'
import { capitalize, formatDate, formatDuration, instagramUrl, telHref, toLocalTime } from '@/lib/format'
import { houseRules, shortPrice } from '@/lib/rules'
import { Sparkle } from '@/components/site/sparkle'
import { AwaitPayment, CancelBooking } from '@/components/booking/manage-actions'
import type { AppointmentStatus } from '@/lib/types'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Mon rendez-vous', robots: { index: false } }

const STATUS: Record<AppointmentStatus, { title: string; text: string }> = {
  confirmed: { title: 'Rendez-vous confirmé', text: 'Gardez cette page : elle sert à retrouver ou annuler votre rendez-vous.' },
  pending: { title: 'Demande enregistrée', text: 'Le créneau vous est réservé en attendant la validation. Gardez cette page pour la suivre.' },
  awaiting_payment: { title: 'Acompte en attente', text: 'Le créneau est retenu quelques minutes, le temps de régler l’acompte.' },
  completed: { title: 'Rendez-vous terminé', text: 'Merci pour votre visite. À bientôt pour votre prochaine pose.' },
  cancelled: { title: 'Rendez-vous annulé', text: 'Ce créneau a été libéré.' },
  no_show: { title: 'Rendez-vous manqué', text: 'Contactez l’atelier pour reprendre un rendez-vous.' },
  expired: { title: 'Réservation expirée', text: 'L’acompte n’a pas été réglé à temps, le créneau a été libéré.' },
}

export default async function ManageBookingPage({ params, searchParams }: PageProps<'/reservation/[token]'>) {
  const [{ token }, query] = await Promise.all([params, searchParams])
  if (isDemo) notFound()
  const found = await getByToken(token).catch(() => null)
  if (!found) notFound()
  const { appt, client, settings: s } = found

  const money = (c: number) => shortPrice(c, s.currency, s.locale)
  const minutes = Math.round((new Date(appt.ends_at).getTime() - new Date(appt.starts_at).getTime()) / 60000)
  const { active, allowed } = clientCancellation(appt, s)
  const isNew = query.nouveau === '1'
  const paid = query.paiement === 'ok'
  const status = STATUS[appt.status]
  const holdValid = appt.status === 'awaiting_payment' && appt.payment_url && appt.hold_expires_at && new Date(appt.hold_expires_at) > new Date()
  const refundNote =
    appt.deposit_status === 'paid' ? (s.deposit_refundable ? 'L’acompte vous sera remboursé.' : 'L’acompte n’est pas remboursable.') : null
  const ok = appt.status === 'confirmed' || appt.status === 'pending'
  const { payment } = houseRules(s)
  const photos = ok ? await getInspirationCount(appt.manage_token) : 0
  const canAddPhotos = ok && photos < 3 && new Date(appt.starts_at) > new Date()
  const ig = instagramUrl(s.instagram_handle)

  return (
    <div className="mx-auto max-w-3xl px-5 pt-8 pb-24 md:px-8 md:pt-14">
      <div className="devoile overflow-hidden rounded-[2rem] bg-laque-deep text-lait">
        <div className="relative p-7 sm:p-10">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full border border-or/25" />
          <div aria-hidden className="pointer-events-none absolute -top-10 -right-36 size-72 rounded-full border border-or/15" />
          <div className="relative">
            {ok && (
              <span className="mb-6 grid size-12 place-items-center rounded-full bg-lait/10 text-or ring-1 ring-or/40">
                <Check className="size-6" />
              </span>
            )}
            <h1 className="display-lg">{isNew && appt.status === 'confirmed' ? `C’est réservé, ${client.first_name}.` : status.title}</h1>
            <p className="lead mt-3 max-w-[48ch] text-lait/75">{status.text}</p>
            {appt.status === 'awaiting_payment' && paid && <AwaitPayment />}
            <div className="mt-8 border-t border-lait/15 pt-6">
              <p className="legende text-[1.15rem] text-lait/70">{capitalize(formatDate(appt.starts_at, s.timezone, 'long', s.locale))}</p>
              <p className="display-xl chiffres mt-1 text-[clamp(2.6rem,10vw,4rem)]">
                {toLocalTime(appt.starts_at, s.timezone)}
                <span className="text-lait/45"> – {toLocalTime(appt.ends_at, s.timezone)}</span>
              </p>
            </div>
          </div>
        </div>
      </div>

      <dl className="mt-8 divide-y divide-nude rounded-[1.75rem] bg-perle px-6 ring-1 ring-nude sm:px-8">
        <Item label="Prestation">
          {appt.service_name}
          {appt.options.length > 0 && <span className="block text-sm text-brume">+ {appt.options.map((o) => o.name).join(', ')}</span>}
        </Item>
        <Item label="Durée">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="size-4 text-brume" /> {formatDuration(minutes)}
          </span>
        </Item>
        <Item label="Total">
          {money(appt.total_cents)}
          {appt.discount_cents > 0 && <span className="block text-sm text-brume">Remise {appt.promo_code}: − {money(appt.discount_cents)}</span>}
        </Item>
        {appt.deposit_cents > 0 && (
          <Item label="Acompte">
            <span className="inline-flex items-center gap-1.5">
              <CreditCard className="size-4 text-brume" />
              {money(appt.deposit_cents)}{' '}
              {appt.deposit_status === 'paid' ? 'payé' : appt.deposit_status === 'refunded' ? 'remboursé' : 'à régler'}
            </span>
          </Item>
        )}
        {s.address && (
          <Item label="Adresse">
            <span className="inline-flex items-start gap-1.5">
              <MapPin className="mt-1 size-4 shrink-0 text-brume" />
              {s.maps_url ? (
                <a href={s.maps_url} target="_blank" rel="noreferrer" className="link-underline">
                  {s.address}
                </a>
              ) : (
                s.address
              )}
            </span>
          </Item>
        )}
        <Item label="Au nom de">
          {client.first_name} {client.last_name}
        </Item>
      </dl>

      {ok && (
        <section className="mt-6 rounded-[1.75rem] border border-nude bg-perle p-6 sm:p-8">
          <h2 className="flex items-center gap-2.5 font-display text-[1.6rem] leading-tight text-laque" style={{ fontWeight: 500 }}>
            <ImageIcon className="size-5 text-or" aria-hidden /> Votre inspiration
          </h2>
          {photos > 0 ? (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-succes/10 px-3 py-1.5 text-sm font-medium text-succes">
              <Check className="size-4" /> {photos} photo{photos > 1 ? 's' : ''} reçue{photos > 1 ? 's' : ''}
            </p>
          ) : (
            <p className="mt-1 text-[0.95rem] text-encre/75">Ajoutez jusqu’à 3 photos de la pose que vous voulez, au plus tard la veille.</p>
          )}
          {canAddPhotos && <InspirationUpload token={appt.manage_token} remaining={3 - photos} />}
        </section>
      )}

      {ok && (payment || s.late_policy) && (
        <ul className="mt-6 space-y-2.5 rounded-[1.5rem] bg-voile px-6 py-5 text-[0.97rem] text-laque sm:px-8">
          {[s.late_policy, s.cancellation_policy, payment].filter(Boolean).map((line) => (
            <li key={line} className="flex gap-3">
              <Sparkle className="mt-[0.45rem] size-2.5 shrink-0 text-or" />
              {line}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {holdValid && (
          <a href={appt.payment_url!} className="btn-laque">
            <CreditCard className="size-4" /> Régler l’acompte
          </a>
        )}
        {ok && (
          <a href={`/reservation/${appt.manage_token}/agenda`} className="btn-laque">
            <CalendarPlus className="size-4" /> Ajouter à mon agenda
          </a>
        )}
        {allowed && <CancelBooking token={appt.manage_token} refundNote={refundNote} />}
        {!ok && (
          <Link href="/reserver" className="btn-laque">
            Reprendre un rendez-vous
          </Link>
        )}
      </div>

      {active && !allowed && (
        <p className="mt-6 text-sm text-brume">
          Le rendez-vous a lieu dans moins de {s.cancellation_deadline_hours} h : pour toute modification, écrivez directement à {s.brand_name}
          {s.phone ? (
            <>
              {' '}
              au{' '}
              <a href={telHref(s.phone)} className="link-underline text-encre">
                {s.phone}
              </a>
            </>
          ) : ig ? (
            <>
              {' '}
              sur{' '}
              <a href={ig} target="_blank" rel="noreferrer" className="link-underline text-encre">
                Instagram
              </a>
            </>
          ) : null}
          .
        </p>
      )}
      {active && allowed && (
        <p className="mt-6 text-sm text-brume">
          Annulation possible jusqu’au {formatDate(new Date(new Date(appt.starts_at).getTime() - s.cancellation_deadline_hours * 3600_000), s.timezone, 'full', s.locale)}.
          Pour changer d’horaire, annulez puis reprenez un nouveau créneau.
        </p>
      )}
    </div>
  )
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-4 py-4">
      <dt className="text-sm text-brume">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
