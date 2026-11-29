import { adminSettings, requireAdmin } from '@/lib/admin'
import { WEEKDAYS, formatDate, toLocalTime } from '@/lib/format'
import { Empty, PageHeader, Panel } from '@/components/admin/layout-bits'
import { BookingRulesForm, DeleteHours, DeleteTimeOff, TimeOffForm, WorkingHoursForm } from '@/components/admin/simple-forms'
import type { TimeOff, WorkingHours } from '@/lib/types'

const ORDER = [1, 2, 3, 4, 5, 6, 0]
const KIND = { vacation: 'Vacances', closure: 'Fermeture', block: 'Blocage' }

export default async function AvailabilityPage() {
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const tz = s.timezone
  const [{ data: hours }, { data: offs }] = await Promise.all([
    supabase.from('working_hours').select('*').order('start_time'),
    supabase.from('time_off').select('*').gte('ends_at', new Date().toISOString()).order('starts_at'),
  ])
  const wh = (hours ?? []) as WorkingHours[]
  const timeOff = (offs ?? []) as TimeOff[]
  const hhmm = (t: string) => t.slice(0, 5)

  const period = (t: TimeOff) => {
    if (t.kind === 'block') return `${formatDate(t.starts_at, tz, 'day', s.locale)}, ${toLocalTime(t.starts_at, tz)}–${toLocalTime(t.ends_at, tz)}`
    const lastDay = new Date(new Date(t.ends_at).getTime() - 1)
    const a = formatDate(t.starts_at, tz, 'day', s.locale)
    const b = formatDate(lastDay, tz, 'day', s.locale)
    return a === b ? a : `du ${a} au ${b}`
  }

  return (
    <>
      <PageHeader title="Disponibilités" description="Vos horaires d’ouverture, vos congés et les règles de réservation. Les créneaux proposés aux clientes en découlent automatiquement." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Horaires de travail" description="Plusieurs plages par jour possibles (pause déjeuner).">
          <ul className="mb-6 divide-y divide-nude">
            {ORDER.map((d) => {
              const ranges = wh.filter((h) => h.weekday === d)
              return (
                <li key={d} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <span className="w-24 font-semibold">{WEEKDAYS[d]}</span>
                  {ranges.length === 0 ? (
                    <span className="text-sm text-brume">Fermé</span>
                  ) : (
                    <span className="flex flex-wrap gap-2">
                      {ranges.map((r) => (
                        <span key={r.id} className="inline-flex items-center gap-1 rounded-full border border-nude bg-white py-0.5 pr-0.5 pl-3 text-sm tabular-nums">
                          {hhmm(r.start_time)}–{hhmm(r.end_time)}
                          <DeleteHours id={r.id} />
                        </span>
                      ))}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
          <p className="mb-3 text-sm font-semibold">Ajouter une plage</p>
          <WorkingHoursForm />
        </Panel>

        <div className="space-y-6">
          <div id="bloquer" className="scroll-mt-24">
            <Panel title="Bloquer des dates ou des horaires" description="Vacances, jour de fermeture, rendez-vous personnel : ces créneaux disparaissent du site.">
              <TimeOffForm />
            </Panel>
          </div>
          <Panel title="Indisponibilités à venir">
            {timeOff.length === 0 ? (
              <Empty>Aucune indisponibilité prévue.</Empty>
            ) : (
              <ul className="-my-2 divide-y divide-nude">
                {timeOff.map((t) => (
                  <li key={t.id} className="flex items-center justify-between gap-4 py-3">
                    <span>
                      <span className="block font-semibold">{KIND[t.kind]}</span>
                      <span className="text-sm text-brume">
                        {period(t)}
                        {t.reason && `. ${t.reason}`}
                      </span>
                    </span>
                    <DeleteTimeOff id={t.id} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel title="Règles de réservation" className="lg:col-span-2">
          <BookingRulesForm s={s} />
        </Panel>
      </div>
    </>
  )
}
