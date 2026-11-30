import Link from 'next/link'
import { CalendarClock, CalendarPlus, ChevronRight, ImageIcon } from 'lucide-react'
import { adminSettings, requireAdmin } from '@/lib/admin'
import { addDays, capitalize, toLocalDate, toLocalTime, zonedToUtc } from '@/lib/format'
import { ConfirmButton } from '@/components/admin/quick-actions'
import { PushSetup } from '@/components/admin/push-setup'
import { cn } from '@/lib/cn'

type Row = {
  id: string
  starts_at: string
  ends_at: string
  status: string
  service_name: string
  manage_token: string
  clients: { first_name: string; last_name: string; phone: string | null } | null
}

export default async function DashboardPage() {
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const tz = s.timezone
  const today = toLocalDate(new Date(), tz)
  const horizon = addDays(today, 14)
  const sel = 'id, starts_at, ends_at, status, service_name, manage_token, clients(first_name, last_name, phone)'

  const [{ data: upcoming }, { data: bookable }] = await Promise.all([
    supabase
      .from('appointments')
      .select(sel)
      .in('status', ['pending', 'confirmed'])
      .gte('ends_at', new Date().toISOString())
      .lt('starts_at', zonedToUtc(addDays(horizon, 1), '00:00', tz).toISOString())
      .order('starts_at'),
    supabase.rpc('get_slot_board', { p_duration: 30 }),
  ])
  const list = (upcoming ?? []) as unknown as Row[]
  const pending = list.filter((a) => a.status === 'pending')
  const confirmed = list.filter((a) => a.status === 'confirmed')
  const openDays = ((bookable ?? []) as { available: boolean }[]).filter((b) => b.available).length

  const dayTitle = (d: string) => {
    if (d === today) return 'Aujourd’hui'
    if (d === addDays(today, 1)) return 'Demain'
    return capitalize(new Intl.DateTimeFormat(s.locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`)))
  }
  const byDay = confirmed.reduce<Record<string, Row[]>>((acc, a) => {
    ;(acc[toLocalDate(a.starts_at, tz)] ??= []).push(a)
    return acc
  }, {})
  const name = (a: Row) => `${a.clients?.first_name ?? ''} ${a.clients?.last_name ?? ''}`.trim() || 'Cliente'

  return (
    <>
      <h1 className="display-lg text-laque">Bonjour</h1>
      <p className="legende mt-2 text-[1.1rem] text-brume">{capitalize(new Intl.DateTimeFormat(s.locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }).format(new Date()))}</p>

      <div className="mt-6 empty:hidden">
        <PushSetup variant="banner" />
      </div>

      {/* Raccourcis */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link
          href="/admin/disponibilites"
          className={cn('rounded-[1.25rem] p-4 transition sm:p-5', openDays ? 'bg-rose/60 hover:bg-rose' : 'bg-alerte/10 ring-1 ring-alerte/30')}
        >
          <CalendarClock className={cn('size-6', openDays ? 'text-laque' : 'text-alerte')} />
          <p className="mt-3 font-semibold">Mes horaires</p>
          <p className={cn('text-sm', openDays ? 'text-encre/70' : 'font-medium text-alerte')}>
            {openDays ? `${openDays} horaire${openDays > 1 ? 's' : ''} libre${openDays > 1 ? 's' : ''}` : 'Aucun horaire libre : ajoutez-en'}
          </p>
        </Link>
        <Link href="/admin/agenda/nouveau" className="rounded-[1.25rem] bg-perle p-4 ring-1 ring-nude/80 transition hover:ring-laque/40 sm:p-5">
          <CalendarPlus className="size-6 text-laque" />
          <p className="mt-3 font-semibold">Ajouter un rendez-vous</p>
          <p className="text-sm text-encre/70">Pris par message ou au téléphone</p>
        </Link>
      </div>

      {/* À accepter */}
      {pending.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 flex items-center gap-3 font-display text-[1.6rem] text-laque" style={{ fontWeight: 500 }}>
            À accepter <span className="rounded-full bg-or px-2.5 py-0.5 font-sans text-sm font-semibold text-laque-deep">{pending.length}</span>
          </h2>
          <ul className="space-y-3">
            {pending.map((a) => (
              <li key={a.id} className="rounded-[1.25rem] bg-perle p-4 ring-1 ring-or/45 sm:p-5">
                <Link href={`/admin/agenda/${a.id}`} className="block">
                  <p className="text-lg font-semibold">{name(a)}</p>
                  <p className="text-encre/75">
                    {a.service_name}, {dayTitle(toLocalDate(a.starts_at, tz)).toLowerCase()} à {toLocalTime(a.starts_at, tz)}
                  </p>
                </Link>
                <div className="mt-3 flex gap-2">
                  <ConfirmButton id={a.id} />
                  <Link href={`/admin/agenda/${a.id}#annuler`} className="rounded-full border border-nude px-4 py-2 text-sm hover:border-laque">
                    Refuser
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Prochains rendez-vous */}
      <section className="mt-10">
        <h2 className="mb-4 font-display text-[1.6rem] text-laque" style={{ fontWeight: 500 }}>
          Prochains rendez-vous
        </h2>
        {confirmed.length === 0 ? (
          <p className="rounded-[1.25rem] border border-dashed border-nude px-5 py-8 text-center text-brume">Aucun rendez-vous dans les 2 prochaines semaines.</p>
        ) : (
          <div className="space-y-6">
            {Object.entries(byDay).map(([d, rows]) => (
              <div key={d}>
                <p className="legende mb-2 text-[1.05rem] text-brume">{dayTitle(d)}</p>
                <ul className="space-y-2">
                  {rows.map((a) => (
                    <li key={a.id}>
                      <Link href={`/admin/agenda/${a.id}`} className="flex items-center gap-4 rounded-[1.25rem] bg-perle px-4 py-3.5 ring-1 ring-nude/80 transition hover:ring-laque/40">
                        <span className="w-16 shrink-0 font-display text-[1.5rem] leading-none font-semibold tabular-nums text-laque [font-variation-settings:'opsz'_18]">
                          {toLocalTime(a.starts_at, tz)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{name(a)}</span>
                          <span className="block truncate text-sm text-encre/70">{a.service_name}</span>
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-brume" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="mt-10 flex items-center gap-2 text-sm text-brume">
        <ImageIcon className="size-4" /> Les photos d’inspiration des clientes sont dans chaque rendez-vous.
      </p>
    </>
  )
}
