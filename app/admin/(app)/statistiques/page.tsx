import { adminSettings, requireAdmin } from '@/lib/admin'
import { capitalize, formatPrice, toLocalDate, weekdayOf, WEEKDAYS } from '@/lib/format'
import { todayIn } from '@/lib/admin-dates'
import { zonedToUtc } from '@/lib/format'
import { Empty, PageHeader, Panel, Stat } from '@/components/admin/layout-bits'

type Row = { starts_at: string; status: string; total_cents: number; service_name: string; client_id: string; source: string; created_at: string }

const monthKey = (d: string) => d.slice(0, 7)
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)

function Bars({ data, format }: { data: { label: string; value: number; highlight?: boolean }[]; format: (n: number) => string }) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="flex h-48 items-end gap-2" role="img" aria-label={data.map((d) => `${d.label} : ${format(d.value)}`).join(', ')}>
      {data.map((d) => (
        <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
          <span className="text-[0.7rem] tabular-nums text-brume">{d.value ? format(d.value) : ''}</span>
          <div className={`w-full max-w-12 rounded-t-lg ${d.highlight ? 'bg-laque' : 'bg-laque/25'}`} style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }} />
          <span className="text-xs text-brume">{d.label}</span>
        </div>
      ))}
    </div>
  )
}

export default async function StatsPage() {
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const tz = s.timezone
  const today = todayIn(tz)
  const [y, m] = today.split('-').map(Number)
  const months = Array.from({ length: 6 }, (_, i) => new Date(Date.UTC(y, m - 6 + i, 1)).toISOString().slice(0, 7))
  const from = zonedToUtc(`${months[0]}-01`, '00:00', tz)

  const [{ data }, { data: firstVisits }] = await Promise.all([
    supabase
      .from('appointments')
      .select('starts_at, status, total_cents, service_name, client_id, source, created_at')
      .gte('starts_at', from.toISOString())
      .neq('status', 'expired')
      .limit(10000),
    supabase.from('clients').select('created_at').gte('created_at', from.toISOString()).limit(10000),
  ])
  const rows = ((data ?? []) as Row[]).map((r) => ({ ...r, day: toLocalDate(r.starts_at, tz) }))
  const money = (c: number) => formatPrice(c, s.currency, s.locale)
  const counted = (r: Row) => ['confirmed', 'completed', 'pending'].includes(r.status)
  const revenueOf = (r: Row) => (['confirmed', 'completed'].includes(r.status) ? r.total_cents : 0)

  const thisMonth = months[5]
  const lastMonth = months[4]
  const inMonth = (k: string) => rows.filter((r) => monthKey(r.day) === k)
  const cur = inMonth(thisMonth)
  const prev = inMonth(lastMonth)
  const curCount = cur.filter(counted).length
  const prevCount = prev.filter(counted).length
  const curRevenue = cur.reduce((n, r) => n + revenueOf(r), 0)
  const prevRevenue = prev.reduce((n, r) => n + revenueOf(r), 0)
  const paid = cur.filter((r) => revenueOf(r) > 0)
  const basket = paid.length ? Math.round(curRevenue / paid.length) : 0

  const finished = rows.filter((r) => r.day <= today)
  const cancelRate = pct(finished.filter((r) => r.status === 'cancelled').length, finished.length)
  const noShowRate = pct(finished.filter((r) => r.status === 'no_show').length, finished.length)
  const onlineShare = pct(rows.filter((r) => r.source === 'online' && counted(r)).length, rows.filter(counted).length)

  const monthLabel = (k: string) =>
    capitalize(new Intl.DateTimeFormat(s.locale, { month: 'short', timeZone: 'UTC' }).format(new Date(`${k}-15T12:00:00Z`))).replace('.', '')
  const countSeries = months.map((k) => ({ label: monthLabel(k), value: inMonth(k).filter(counted).length, highlight: k === thisMonth }))
  const revenueSeries = months.map((k) => ({ label: monthLabel(k), value: inMonth(k).reduce((n, r) => n + revenueOf(r), 0), highlight: k === thisMonth }))
  const newClients = months.map((k) => ({ label: monthLabel(k), value: (firstVisits ?? []).filter((c) => monthKey(toLocalDate(c.created_at, tz)) === k).length, highlight: k === thisMonth }))

  const top = Object.entries(
    rows.filter(counted).reduce<Record<string, number>>((acc, r) => ((acc[r.service_name] = (acc[r.service_name] ?? 0) + 1), acc), {}),
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
  const topMax = Math.max(1, ...top.map(([, n]) => n))

  const weekdays = [1, 2, 3, 4, 5, 6, 0].map((d) => ({
    label: WEEKDAYS[d].slice(0, 3),
    value: rows.filter((r) => counted(r) && weekdayOf(r.day) === d).length,
  }))

  const trend = (a: number, b: number) => (b ? `${a >= b ? '+' : ''}${pct(a - b, b)} % vs mois dernier` : 'premier mois de comparaison')

  return (
    <>
      <PageHeader title="Statistiques" description="Sur les six derniers mois. Le chiffre d’affaires compte les rendez-vous confirmés et effectués." />
      {rows.length === 0 ? (
        <Empty>Les statistiques apparaîtront après les premières réservations.</Empty>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Rendez-vous ce mois" value={curCount} sub={trend(curCount, prevCount)} />
            <Stat label="Chiffre d’affaires du mois" value={money(curRevenue)} sub={trend(curRevenue, prevRevenue)} />
            <Stat label="Panier moyen" value={money(basket)} sub="ce mois-ci" />
            <Stat label="Réservé en ligne" value={`${onlineShare} %`} sub="des rendez-vous" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Rendez-vous par mois">
              <Bars data={countSeries} format={(n) => String(n)} />
            </Panel>
            <Panel title="Chiffre d’affaires par mois">
              <Bars data={revenueSeries} format={(n) => formatPrice(Math.round(n / 100) * 100, s.currency, s.locale)} />
            </Panel>
            <Panel title="Prestations les plus réservées">
              <ul className="space-y-3">
                {top.map(([name, n]) => (
                  <li key={name}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>{name}</span>
                      <span className="tabular-nums text-brume">{n}</span>
                    </div>
                    <div className="h-2 rounded-full bg-voile">
                      <div className="h-2 rounded-full bg-laque" style={{ width: `${(n / topMax) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Jours les plus demandés">
              <Bars data={weekdays} format={(n) => String(n)} />
            </Panel>
            <Panel title="Nouvelles clientes">
              <Bars data={newClients} format={(n) => String(n)} />
            </Panel>
            <Panel title="Fiabilité">
              <dl className="grid grid-cols-2 gap-4">
                <div>
                  <dt className="text-sm text-brume">Taux d’annulation</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{cancelRate} %</dd>
                </div>
                <div>
                  <dt className="text-sm text-brume">Absences sans prévenir</dt>
                  <dd className="text-2xl font-semibold tabular-nums">{noShowRate} %</dd>
                </div>
              </dl>
              <p className="mt-4 text-sm text-brume">Un taux d’absence élevé ? Activez l’acompte en ligne dans les paramètres.</p>
            </Panel>
          </div>
        </div>
      )}
    </>
  )
}
