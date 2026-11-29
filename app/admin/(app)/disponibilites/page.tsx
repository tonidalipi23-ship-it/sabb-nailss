import { CalendarX2, Repeat } from 'lucide-react'
import { adminSettings, requireAdmin } from '@/lib/admin'
import { WEEKDAYS, addDays, capitalize, formatDate, toLocalDate, zonedToUtc } from '@/lib/format'
import { PageHeader } from '@/components/admin/layout-bits'
import { ActionForm, Field, Submit, inputCls } from '@/components/admin/ui'
import { DayEditor, type DayStatus } from '@/components/admin/day-editor'
import { addAbsence, removeAbsence } from '@/app/admin/_actions/days'
import type { TimeOff, WorkingHours } from '@/lib/types'

const ORDER = [1, 2, 3, 4, 5, 6, 0]
const DAYS_SHOWN = 28
const hhmm = (t: string) => t.slice(0, 5)
const DEFAULT_RANGE = { start: '13:30', end: '18:00' }

export default async function AvailabilityPage() {
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const tz = s.timezone
  const today = toLocalDate(new Date(), tz)
  const last = addDays(today, DAYS_SHOWN - 1)

  const [{ data: hours }, { data: specials }, { data: offs }, { data: appts }] = await Promise.all([
    supabase.from('working_hours').select('*').order('start_time'),
    supabase.from('special_days').select('*').gte('day', today).lte('day', last),
    supabase.from('time_off').select('*').gte('ends_at', new Date().toISOString()).order('starts_at'),
    supabase
      .from('appointments')
      .select('starts_at')
      .in('status', ['pending', 'confirmed'])
      .gte('starts_at', zonedToUtc(today, '00:00', tz).toISOString())
      .lt('starts_at', zonedToUtc(addDays(last, 1), '00:00', tz).toISOString()),
  ])
  const week = (hours ?? []) as WorkingHours[]
  const special = new Map((specials ?? []).map((d) => [d.day as string, d as { start_time: string | null; end_time: string | null }]))
  const absences = ((offs ?? []) as TimeOff[]).filter((t) => t.kind !== 'block')
  const perDay = new Map<string, number>()
  for (const a of appts ?? []) {
    const d = toLocalDate(a.starts_at, tz)
    perDay.set(d, (perDay.get(d) ?? 0) + 1)
  }

  const weekRanges = (wd: number) => week.filter((h) => h.weekday === wd)
  const rangeText = (r: WorkingHours[]) => (r.length ? `${hhmm(r[0].start_time)}–${hhmm(r[r.length - 1].end_time)}` : '')

  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => {
    const d = addDays(today, i)
    const wd = new Date(`${d}T12:00:00Z`).getUTCDay()
    const noon = zonedToUtc(d, '12:00', tz).getTime()
    const absent = absences.some((t) => new Date(t.starts_at).getTime() <= noon && new Date(t.ends_at).getTime() > noon)
    const sp = special.get(d)
    const regular = weekRanges(wd)
    let status: DayStatus
    let initial = DEFAULT_RANGE
    if (absent) status = { open: false, text: 'Absente', absent: true, custom: Boolean(sp) }
    else if (sp) {
      status = sp.start_time
        ? { open: true, text: `${hhmm(sp.start_time)}–${hhmm(sp.end_time!)}`, custom: true }
        : { open: false, text: 'Fermé', custom: true }
      if (sp.start_time) initial = { start: hhmm(sp.start_time), end: hhmm(sp.end_time!) }
    } else if (regular.length) {
      status = { open: true, text: rangeText(regular) }
      initial = { start: hhmm(regular[0].start_time), end: hhmm(regular[regular.length - 1].end_time) }
    } else status = { open: false, text: 'Fermé' }
    return { d, wd, status, initial, appointments: perDay.get(d) ?? 0 }
  })

  // Regroupe par semaine (du lundi au dimanche).
  const mondayOf = (d: string) => addDays(d, -((new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7))
  const thisMonday = mondayOf(today)
  const weeks = new Map<string, typeof days>()
  for (const day of days) {
    const m = mondayOf(day.d)
    if (!weeks.has(m)) weeks.set(m, [])
    weeks.get(m)!.push(day)
  }
  const dayMonth = new Intl.DateTimeFormat(s.locale, { day: 'numeric', month: 'long', timeZone: 'UTC' })
  const dayLabel = new Intl.DateTimeFormat(s.locale, { weekday: 'long', day: 'numeric', month: 'short', timeZone: 'UTC' })
  const weekLabel = (m: string) =>
    m === thisMonday ? 'Cette semaine' : m === addDays(thisMonday, 7) ? 'Semaine prochaine' : `Semaine du ${dayMonth.format(new Date(`${m}T12:00:00Z`))}`

  const openSoon = days.slice(0, 14).filter((x) => x.status.open).length

  return (
    <>
      <PageHeader title="Mes dispos" description="Touchez un jour pour l’ouvrir ou le fermer. Les clientes ne peuvent réserver que les jours ouverts." />

      {openSoon === 0 && (
        <p className="mb-6 rounded-2xl bg-alerte/10 px-4 py-3 text-[0.95rem] font-medium text-alerte">
          Aucun jour ouvert dans les 2 prochaines semaines : personne ne peut réserver pour l’instant.
        </p>
      )}

      <div className="space-y-8">
        {[...weeks].map(([monday, list]) => (
          <section key={monday}>
            <h2 className="mb-3 font-display text-[1.25rem] font-semibold text-laque">{weekLabel(monday)}</h2>
            <ul className="space-y-2">
              {list.map((x) => (
                <DayEditor
                  key={`${x.d}-${x.status.text}`}
                  kind="day"
                  id={x.d}
                  label={capitalize(dayLabel.format(new Date(`${x.d}T12:00:00Z`)))}
                  sub={x.d === today ? 'Aujourd’hui' : x.status.custom ? 'Changé pour ce jour' : undefined}
                  status={x.status}
                  initial={x.initial}
                  appointments={x.appointments}
                  highlight={x.d === today}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <details className="group mt-10 rounded-2xl border border-nude/80 bg-perle">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4">
          <Repeat className="size-5 text-laque" />
          <span className="flex-1">
            <span className="block font-semibold">Ma semaine type</span>
            <span className="block text-sm text-brume">Les horaires qui se répètent chaque semaine (facultatif).</span>
          </span>
        </summary>
        <div className="border-t border-nude px-3 pt-3 pb-4">
          <p className="mb-3 px-1 text-sm text-brume">Un jour changé dans la liste du dessus reste prioritaire.</p>
          <ul className="space-y-2">
            {ORDER.map((wd) => {
              const r = weekRanges(wd)
              return (
                <DayEditor
                  key={`${wd}-${rangeText(r)}`}
                  kind="weekday"
                  id={String(wd)}
                  label={WEEKDAYS[wd]}
                  status={r.length ? { open: true, text: rangeText(r) } : { open: false, text: 'Fermé' }}
                  initial={r.length ? { start: hhmm(r[0].start_time), end: hhmm(r[r.length - 1].end_time) } : DEFAULT_RANGE}
                />
              )
            })}
          </ul>
        </div>
      </details>

      <details className="group mt-4 rounded-2xl border border-nude/80 bg-perle">
        <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4">
          <CalendarX2 className="size-5 text-laque" />
          <span className="flex-1">
            <span className="block font-semibold">Absence de plusieurs jours</span>
            <span className="block text-sm text-brume">Vacances, examens… tout est fermé sur la période.</span>
          </span>
        </summary>
        <div className="border-t border-nude px-4 pt-4 pb-5">
          <ActionForm action={addAbsence} resetOnSuccess className="grid gap-4 sm:grid-cols-2">
            <Field label="Du">
              <input type="date" name="from" min={today} required className={inputCls} />
            </Field>
            <Field label="Au">
              <input type="date" name="to" min={today} className={inputCls} />
            </Field>
            <div className="sm:col-span-2">
              <Submit>Ajouter l’absence</Submit>
            </div>
          </ActionForm>
          {absences.length > 0 && (
            <ul className="mt-5 divide-y divide-nude">
              {absences.map((t) => {
                const lastDay = new Date(new Date(t.ends_at).getTime() - 1)
                const a = formatDate(t.starts_at, tz, 'day', s.locale)
                const b = formatDate(lastDay, tz, 'day', s.locale)
                return (
                  <li key={t.id} className="flex items-center justify-between gap-3 py-3">
                    <span>{a === b ? capitalize(a) : `Du ${a} au ${b}`}</span>
                    <ActionForm action={removeAbsence}>
                      <input type="hidden" name="id" value={t.id} />
                      <Submit variant="danger">Retirer</Submit>
                    </ActionForm>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </details>
    </>
  )
}
