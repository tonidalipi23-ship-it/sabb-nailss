import Link from 'next/link'
import { CalendarOff, CalendarPlus, MessageSquare } from 'lucide-react'
import { adminSettings, requireAdmin } from '@/lib/admin'
import { rangeFor, todayIn } from '@/lib/admin-dates'
import { capitalize, formatDate, formatPrice, toLocalDate } from '@/lib/format'
import { Empty, PageHeader, Panel, Stat } from '@/components/admin/layout-bits'
import { AppointmentRow, type AppointmentWithClient } from '@/components/admin/appointment-row'
import { ConfirmButton } from '@/components/admin/quick-actions'
import { isStripeConfigured } from '@/lib/server-env'
import { PushSetup } from '@/components/admin/push-setup'

export default async function DashboardPage() {
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const tz = s.timezone
  const today = todayIn(tz)
  const day = rangeFor('jour', today, tz)
  const week = rangeFor('semaine', today, tz)
  const month = rangeFor('mois', today, tz)
  const in7 = new Date(Date.now() + 7 * 86400_000)
  const sel = '*, clients(first_name, last_name, phone)'

  const [todayRes, pendingRes, upcomingRes, monthRes, weekCount, unread] = await Promise.all([
    supabase.from('appointments').select(sel).gte('starts_at', day.start.toISOString()).lt('starts_at', day.end.toISOString()).in('status', ['pending', 'confirmed', 'completed', 'no_show', 'awaiting_payment']).order('starts_at'),
    supabase.from('appointments').select(sel).eq('status', 'pending').gte('starts_at', new Date().toISOString()).order('starts_at'),
    supabase.from('appointments').select(sel).gte('starts_at', day.end.toISOString()).lt('starts_at', in7.toISOString()).in('status', ['pending', 'confirmed']).order('starts_at'),
    supabase.from('appointments').select('total_cents, status').gte('starts_at', month.start.toISOString()).lt('starts_at', month.end.toISOString()).in('status', ['confirmed', 'completed']),
    supabase.from('appointments').select('id', { count: 'exact', head: true }).gte('starts_at', week.start.toISOString()).lt('starts_at', week.end.toISOString()).in('status', ['pending', 'confirmed', 'completed']),
    supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('read', false),
  ])

  const todayList = (todayRes.data ?? []) as AppointmentWithClient[]
  const pending = (pendingRes.data ?? []) as AppointmentWithClient[]
  const upcoming = (upcomingRes.data ?? []) as AppointmentWithClient[]
  const monthRevenue = (monthRes.data ?? []).reduce((n, a) => n + a.total_cents, 0)
  const money = (c: number) => formatPrice(c, s.currency, s.locale)

  const byDay = upcoming.reduce<Record<string, AppointmentWithClient[]>>((acc, a) => {
    const d = toLocalDate(a.starts_at, tz)
    ;(acc[d] ??= []).push(a)
    return acc
  }, {})

  const setup = [
    s.deposit_enabled && !isStripeConfigured && 'L’acompte est activé mais Stripe n’est pas configuré : il est ignoré.',
  ].filter(Boolean) as string[]

  return (
    <>
      <PageHeader
        title={`Bonjour ${s.owner_name}`}
        description={capitalize(formatDate(new Date(), tz, 'long', s.locale))}
        actions={
          <>
            <Link href="/admin/agenda/nouveau" className="btn-laque px-5 py-2.5 text-sm">
              <CalendarPlus className="size-4" /> Nouveau rendez-vous
            </Link>
            <Link href="/admin/disponibilites#bloquer" className="btn-ghost px-5 py-2.5 text-sm">
              <CalendarOff className="size-4" /> Bloquer un créneau
            </Link>
          </>
        }
      />

      {setup.length > 0 && (
        <div className="mb-6 space-y-2">
          {setup.map((m) => (
            <p key={m} className="rounded-2xl bg-alerte/10 px-4 py-3 text-sm text-alerte">
              {m}
            </p>
          ))}
        </div>
      )}

      <div className="mb-6 empty:hidden">
        <PushSetup variant="banner" />
      </div>

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Aujourd’hui" value={todayList.filter((a) => a.status !== 'awaiting_payment').length} sub="rendez-vous" />
        <Stat label="Cette semaine" value={weekCount.count ?? 0} sub="rendez-vous" />
        <Stat label="Chiffre du mois" value={money(monthRevenue)} sub="confirmés et effectués" />
        <Stat label="À valider" value={pending.length} sub={pending.length ? 'demandes en attente' : 'rien en attente'} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <Panel title="Aujourd’hui" actions={<Link href="/admin/agenda" className="text-sm text-laque link-underline">Agenda</Link>}>
            {todayList.length ? (
              <ul className="-my-3.5 divide-y divide-nude">
                {todayList.map((a) => (
                  <AppointmentRow key={a.id} a={a} tz={tz} currency={s.currency} locale={s.locale} />
                ))}
              </ul>
            ) : (
              <Empty>Aucun rendez-vous aujourd’hui.</Empty>
            )}
          </Panel>

          <Panel title="Les 7 prochains jours">
            {Object.keys(byDay).length ? (
              <div className="space-y-5">
                {Object.entries(byDay).map(([d, list]) => (
                  <div key={d}>
                    <p className="mb-1 text-sm font-semibold text-laque">{capitalize(formatDate(`${d}T12:00:00Z`, 'UTC', 'day', s.locale))}</p>
                    <ul className="divide-y divide-nude">
                      {list.map((a) => (
                        <AppointmentRow key={a.id} a={a} tz={tz} currency={s.currency} locale={s.locale} />
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <Empty>Aucun rendez-vous prévu cette semaine pour l’instant.</Empty>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <Panel title="Demandes à valider" description={s.auto_confirm ? 'Validation automatique activée.' : 'Chaque réservation attend votre accord.'}>
            {pending.length ? (
              <ul className="space-y-3">
                {pending.map((a) => (
                  <li key={a.id} className="rounded-2xl border border-nude bg-white p-4">
                    <Link href={`/admin/agenda/${a.id}`} className="font-semibold hover:text-laque">
                      {a.clients?.first_name} {a.clients?.last_name}
                    </Link>
                    <p className="text-sm text-brume">
                      {a.service_name}, {formatDate(a.starts_at, tz, 'full', s.locale)}
                    </p>
                    <div className="mt-3 flex gap-2">
                      <ConfirmButton id={a.id} />
                      <Link href={`/admin/agenda/${a.id}#annuler`} className="rounded-full border border-nude px-4 py-2 text-sm hover:border-laque">
                        Refuser
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Aucune demande en attente.</Empty>
            )}
          </Panel>

          <Link href="/admin/messages" className="flex items-center gap-4 rounded-[1.5rem] border border-nude/70 bg-perle p-5 transition hover:border-laque">
            <span className="grid size-11 place-items-center rounded-full bg-voile text-laque">
              <MessageSquare className="size-5" />
            </span>
            <span>
              <span className="block font-semibold">Messages</span>
              <span className="text-sm text-brume">
                {unread.count ? `${unread.count} message${unread.count > 1 ? 's' : ''} non lu${unread.count > 1 ? 's' : ''}` : 'Aucun nouveau message'}
              </span>
            </span>
          </Link>
        </div>
      </div>
    </>
  )
}
