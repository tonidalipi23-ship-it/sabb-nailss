import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft, Mail, MessageCircle, Phone } from 'lucide-react'
import { adminSettings, requireAdmin } from '@/lib/admin'
import { capitalize, formatDate, formatDuration, formatPrice, telHref, toLocalDate, toLocalTime } from '@/lib/format'
import { PageHeader, Panel } from '@/components/admin/layout-bits'
import { StatusBadge } from '@/components/admin/ui'
import { ConfirmButton } from '@/components/admin/quick-actions'
import { CancelAppointment, EditAppointment, StatusButtons } from '@/components/admin/appointment-forms'
import type { Appointment, Client } from '@/lib/types'

export default async function AppointmentPage({ params, searchParams }: PageProps<'/admin/agenda/[id]'>) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const tz = s.timezone

  const [{ data }, { data: services }] = await Promise.all([
    supabase.from('appointments').select('*, clients(*)').eq('id', id).maybeSingle(),
    supabase.from('services').select('id, name, duration_minutes, price_cents').order('position'),
  ])
  if (!data) notFound()
  const { clients: client, ...appt } = data as Appointment & { clients: Client }
  const { count: visits } = await supabase
    .from('appointments')
    .select('id', { count: 'exact', head: true })
    .eq('client_id', client.id)
    .in('status', ['completed', 'confirmed'])

  // Photos d'inspiration envoyées par la cliente (espace privé, liens valables 1 h).
  const bucket = supabase.storage.from('inspirations')
  const { data: files } = await bucket.list(appt.manage_token, { limit: 3, sortBy: { column: 'created_at', order: 'asc' } })
  const paths = (files ?? []).filter((f) => f.name && !f.name.startsWith('.')).map((f) => `${appt.manage_token}/${f.name}`)
  const { data: signed } = paths.length ? await bucket.createSignedUrls(paths, 3600) : { data: [] }
  const inspirations = (signed ?? []).map((x) => x.signedUrl).filter((u): u is string => Boolean(u))

  const money = (c: number) => formatPrice(c, s.currency, s.locale)
  const minutes = Math.round((new Date(appt.ends_at).getTime() - new Date(appt.starts_at).getTime()) / 60000)
  const active = ['pending', 'confirmed'].includes(appt.status)
  const past = new Date(appt.starts_at) < new Date()
  const whatsapp = client.phone ? `https://wa.me/${client.phone.replace(/[^\d]/g, '').replace(/^0/, '41')}` : null

  return (
    <>
      <Link href={`/admin/agenda?vue=jour&date=${toLocalDate(appt.starts_at, tz)}`} className="mb-4 inline-flex items-center gap-1 text-sm text-brume hover:text-laque">
        <ChevronLeft className="size-4" /> Agenda du jour
      </Link>
      <PageHeader
        title={`${client.first_name} ${client.last_name}`}
        description={`${capitalize(formatDate(appt.starts_at, tz, 'full', s.locale))}, ${appt.service_name}`}
        actions={<StatusBadge status={appt.status} />}
      />
      {query.cree === '1' && <p className="mb-6 rounded-2xl bg-succes/10 px-4 py-3 text-sm text-succes">Rendez-vous créé.</p>}

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {appt.status === 'pending' && (
            <Panel title="Demande à valider" description="Le créneau est bloqué en attendant votre réponse.">
              <div className="flex flex-wrap gap-2">
                <ConfirmButton id={appt.id} />
                <a href="#annuler" className="rounded-full border border-nude px-4 py-2 text-sm hover:border-laque">
                  Refuser
                </a>
              </div>
            </Panel>
          )}

          <Panel title="Inspiration" description={inspirations.length ? 'Photos envoyées par la cliente.' : 'La cliente n’a pas encore envoyé de photo.'}>
            {inspirations.length > 0 && (
              <div className="grid grid-cols-3 gap-3">
                {inspirations.map((url, i) => (
                  <a key={url} href={url} target="_blank" rel="noreferrer" className="block aspect-square overflow-hidden rounded-2xl bg-voile">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Inspiration ${i + 1}`} className="size-full object-cover" />
                  </a>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Détails">
            <dl className="grid gap-x-6 gap-y-3 text-[0.95rem] sm:grid-cols-2">
              <Info label="Horaire">
                {toLocalTime(appt.starts_at, tz)} – {toLocalTime(appt.ends_at, tz)} ({formatDuration(minutes)})
              </Info>
              <Info label="Prestation">{appt.service_name}</Info>
              {appt.options.length > 0 && <Info label="Options">{appt.options.map((o) => o.name).join(', ')}</Info>}
              <Info label="Total">
                {money(appt.total_cents)}
                {appt.discount_cents > 0 && <span className="text-brume"> (remise {money(appt.discount_cents)}, code {appt.promo_code})</span>}
              </Info>
              {appt.deposit_cents > 0 && (
                <Info label="Acompte">
                  {money(appt.deposit_cents)}{' '}
                  {{ paid: 'payé', refunded: 'remboursé', pending: 'en attente', none: 'non réglé' }[appt.deposit_status]}
                </Info>
              )}
              <Info label="Origine">{appt.source === 'online' ? 'Réservation en ligne' : 'Ajouté par vous'}</Info>
              <Info label="Réservé le">{formatDate(appt.created_at, tz, 'full', s.locale)}</Info>
              {appt.cancelled_at && (
                <Info label="Annulé">
                  {formatDate(appt.cancelled_at, tz, 'full', s.locale)} par {appt.cancelled_by === 'client' ? 'la cliente' : 'vous'}
                  {appt.cancel_reason && ` : ${appt.cancel_reason}`}
                </Info>
              )}
            </dl>
            {appt.client_notes && (
              <div className="mt-5 rounded-2xl bg-voile/70 p-4">
                <p className="text-sm font-semibold">Précisions de la cliente</p>
                <p className="mt-1 whitespace-pre-line">{appt.client_notes}</p>
              </div>
            )}
            {active && past && (
              <div className="mt-5 border-t border-nude pt-5">
                <StatusButtons id={appt.id} status={appt.status} />
              </div>
            )}
            {(appt.status === 'completed' || appt.status === 'no_show') && (
              <div className="mt-5 border-t border-nude pt-5">
                <StatusButtons id={appt.id} status={appt.status} />
              </div>
            )}
          </Panel>

          {active && (
            <Panel title="Modifier ou déplacer" description="Le chevauchement avec un autre rendez-vous est automatiquement refusé.">
              <EditAppointment
                id={appt.id}
                services={services ?? []}
                serviceId={appt.service_id}
                date={toLocalDate(appt.starts_at, tz)}
                time={toLocalTime(appt.starts_at, tz)}
                duration={minutes}
                total={(appt.total_cents / 100).toString()}
                adminNotes={appt.admin_notes ?? ''}
                tz={tz}
                hasEmail={!!client.email}
              />
            </Panel>
          )}

          {(active || appt.status === 'awaiting_payment') && (
            <div id="annuler" className="scroll-mt-24">
              <Panel title="Annuler">
                <CancelAppointment id={appt.id} depositPaid={appt.deposit_status === 'paid'} hasEmail={!!client.email} />
              </Panel>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          <Panel title="Cliente">
            <p className="font-semibold">
              {client.first_name} {client.last_name}
            </p>
            <p className="text-sm text-brume">{visits ?? 0} rendez-vous confirmés ou effectués</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {client.phone && (
                <a href={telHref(client.phone)} className="inline-flex items-center gap-2 rounded-full border border-nude bg-white px-4 py-2 text-sm hover:border-laque">
                  <Phone className="size-4" /> Appeler
                </a>
              )}
              {whatsapp && (
                <a href={whatsapp} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-nude bg-white px-4 py-2 text-sm hover:border-laque">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              )}
              {client.email && (
                <a href={`mailto:${client.email}`} className="inline-flex items-center gap-2 rounded-full border border-nude bg-white px-4 py-2 text-sm hover:border-laque">
                  <Mail className="size-4" /> E-mail
                </a>
              )}
            </div>
            <dl className="mt-5 space-y-2 text-sm">
              {client.phone && <Info label="Téléphone">{client.phone}</Info>}
              {client.email && <Info label="E-mail">{client.email}</Info>}
            </dl>
            {client.notes && <p className="mt-4 whitespace-pre-line rounded-2xl bg-voile/70 p-3 text-sm">{client.notes}</p>}
            <Link href={`/admin/clientes/${client.id}`} className="mt-4 inline-block text-sm text-laque link-underline">
              Fiche et historique
            </Link>
          </Panel>
        </aside>
      </div>
    </>
  )
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-brume">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
