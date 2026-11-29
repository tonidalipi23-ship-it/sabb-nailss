import Link from 'next/link'
import { CalendarPlus, ChevronLeft, ChevronRight, Lock } from 'lucide-react'
import { adminSettings, requireAdmin } from '@/lib/admin'
import { rangeFor, shiftDate, todayIn, type View } from '@/lib/admin-dates'
import { addDays, capitalize, formatDate, formatPrice, toLocalDate, toLocalTime } from '@/lib/format'
import { cn } from '@/lib/cn'
import { Empty, PageHeader } from '@/components/admin/layout-bits'
import { AppointmentRow, type AppointmentWithClient } from '@/components/admin/appointment-row'
import type { TimeOff } from '@/lib/types'

const VIEWS: { id: View; label: string }[] = [
  { id: 'jour', label: 'Jour' },
  { id: 'semaine', label: 'Semaine' },
  { id: 'mois', label: 'Mois' },
]

export default async function AgendaPage({ searchParams }: PageProps<'/admin/agenda'>) {
  const params = await searchParams
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const tz = s.timezone
  const today = todayIn(tz)
  const view = (VIEWS.some((v) => v.id === params.vue) ? params.vue : 'semaine') as View
  const date = typeof params.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : today
  const showCancelled = params.annules === '1'
  const r = rangeFor(view, date, tz)

  let query = supabase
    .from('appointments')
    .select('*, clients(first_name, last_name, phone)')
    .gte('starts_at', r.start.toISOString())
    .lt('starts_at', r.end.toISOString())
    .order('starts_at')
  query = showCancelled ? query.neq('status', 'expired') : query.in('status', ['pending', 'confirmed', 'completed', 'no_show', 'awaiting_payment'])
  const [{ data }, { data: offs }] = await Promise.all([
    query,
    supabase.from('time_off').select('*').lt('starts_at', r.end.toISOString()).gt('ends_at', r.start.toISOString()).order('starts_at'),
  ])
  const list = (data ?? []) as AppointmentWithClient[]
  const blocks = (offs ?? []) as TimeOff[]

  // Regroupe par jour local
  const days: string[] = []
  for (let d = r.from; d < r.to; d = addDays(d, 1)) days.push(d)
  const grouped = days
    .map((d) => ({
      day: d,
      items: list.filter((a) => toLocalDate(a.starts_at, tz) === d),
      blocks: blocks.filter((b) => toLocalDate(b.starts_at, tz) <= d && toLocalDate(new Date(new Date(b.ends_at).getTime() - 1), tz) >= d),
    }))
    .filter((g) => view === 'jour' || g.items.length || g.blocks.length)

  const href = (p: Partial<{ vue: View; date: string; annules: string }>) => {
    const q = new URLSearchParams({ vue: p.vue ?? view, date: p.date ?? date, ...(showCancelled || p.annules ? { annules: p.annules ?? '1' } : {}) })
    if (p.annules === '0') q.delete('annules')
    return `/admin/agenda?${q}`
  }
  const active = list.filter((a) => ['pending', 'confirmed', 'completed'].includes(a.status))
  const revenue = active.reduce((n, a) => n + a.total_cents, 0)
  const title =
    view === 'jour'
      ? capitalize(formatDate(`${date}T12:00:00Z`, 'UTC', 'long', s.locale))
      : view === 'semaine'
        ? `Semaine du ${formatDate(`${r.from}T12:00:00Z`, 'UTC', 'short', s.locale)}`
        : capitalize(formatDate(`${r.from}T12:00:00Z`, 'UTC', 'monthYear', s.locale))

  return (
    <>
      <PageHeader
        title="Agenda"
        description={`${active.length} rendez-vous, ${formatPrice(revenue, s.currency, s.locale)} sur la période.`}
        actions={
          <Link href={`/admin/agenda/nouveau?date=${date}`} className="btn-laque px-5 py-2.5 text-sm">
            <CalendarPlus className="size-4" /> Nouveau rendez-vous
          </Link>
        }
      />

      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-full border border-nude bg-perle p-1">
          {VIEWS.map((v) => (
            <Link
              key={v.id}
              href={href({ vue: v.id })}
              className={cn('rounded-full px-4 py-1.5 text-sm', view === v.id ? 'bg-laque text-lait' : 'text-encre/75 hover:text-laque')}
            >
              {v.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Link href={href({ date: shiftDate(view, date, -1) })} className="grid size-9 place-items-center rounded-full border border-nude bg-perle" aria-label="Période précédente">
            <ChevronLeft className="size-4" />
          </Link>
          <Link href={href({ date: today })} className="rounded-full border border-nude bg-perle px-4 py-1.5 text-sm">
            Aujourd’hui
          </Link>
          <Link href={href({ date: shiftDate(view, date, 1) })} className="grid size-9 place-items-center rounded-full border border-nude bg-perle" aria-label="Période suivante">
            <ChevronRight className="size-4" />
          </Link>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Link href={href({ annules: showCancelled ? '0' : '1' })} className="text-sm text-brume hover:text-laque">
          {showCancelled ? 'Masquer les annulés' : 'Afficher les annulés'}
        </Link>
      </div>

      {grouped.length === 0 ? (
        <Empty>Aucun rendez-vous sur cette période.</Empty>
      ) : (
        <div className="space-y-4">
          {grouped.map((g) => (
            <section key={g.day} className="rounded-[1.5rem] border border-nude/70 bg-perle px-5 py-4">
              {view !== 'jour' && (
                <Link href={href({ vue: 'jour', date: g.day })} className={cn('mb-1 block text-sm font-semibold', g.day === today ? 'text-cerise' : 'text-laque')}>
                  {capitalize(formatDate(`${g.day}T12:00:00Z`, 'UTC', 'day', s.locale))}
                  {g.day === today && ' (aujourd’hui)'}
                </Link>
              )}
              {g.blocks.map((b) => (
                <p key={b.id} className="my-2 flex items-center gap-2 rounded-xl bg-voile px-3 py-2 text-sm text-brume">
                  <Lock className="size-3.5" />
                  {b.kind === 'block' ? `Bloqué ${toLocalTime(b.starts_at, tz)}–${toLocalTime(b.ends_at, tz)}` : b.kind === 'vacation' ? 'Vacances' : 'Fermé'}
                  {b.reason && ` : ${b.reason}`}
                </p>
              ))}
              {g.items.length > 0 ? (
                <ul className="divide-y divide-nude">
                  {g.items.map((a) => (
                    <AppointmentRow key={a.id} a={a} tz={tz} currency={s.currency} locale={s.locale} />
                  ))}
                </ul>
              ) : (
                g.blocks.length === 0 && <p className="py-3 text-sm text-brume">Aucun rendez-vous.</p>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  )
}
