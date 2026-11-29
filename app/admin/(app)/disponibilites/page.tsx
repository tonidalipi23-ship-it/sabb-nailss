import Link from 'next/link'
import { X } from 'lucide-react'
import { adminSettings, requireAdmin } from '@/lib/admin'
import { capitalize, toLocalDate, toLocalTime } from '@/lib/format'
import { PageHeader } from '@/components/admin/layout-bits'
import { AddSlotForm } from '@/components/admin/add-slot-form'
import { deleteSlot } from '@/app/admin/_actions/slots'

type Slot = { id: string; starts_at: string }
type Appt = { id: string; starts_at: string; ends_at: string; clients: { first_name: string } | null }

export default async function SlotsPage() {
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const tz = s.timezone
  const now = new Date().toISOString()

  const [{ data: slots }, { data: appts }] = await Promise.all([
    supabase.from('open_slots').select('id, starts_at').gte('starts_at', now).order('starts_at'),
    supabase.from('appointments').select('id, starts_at, ends_at, clients(first_name)').in('status', ['pending', 'confirmed']).gte('ends_at', now),
  ])
  const list = (slots ?? []) as Slot[]
  const bookings = (appts ?? []) as unknown as Appt[]

  // Pour chaque horaire : réservé (rendez-vous à cette heure), occupé (chevauché) ou libre.
  const state = (slot: Slot) => {
    const t = new Date(slot.starts_at).getTime()
    const exact = bookings.find((a) => new Date(a.starts_at).getTime() === t)
    if (exact) return { kind: 'reserve' as const, appt: exact }
    const covering = bookings.find((a) => new Date(a.starts_at).getTime() < t && new Date(a.ends_at).getTime() > t)
    if (covering) return { kind: 'occupe' as const, appt: covering }
    return { kind: 'libre' as const }
  }

  const days = new Map<string, Slot[]>()
  for (const sl of list) {
    const d = toLocalDate(sl.starts_at, tz)
    if (!days.has(d)) days.set(d, [])
    days.get(d)!.push(sl)
  }
  const dayTitle = new Intl.DateTimeFormat(s.locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' })
  const today = toLocalDate(new Date(), tz)
  const free = list.filter((sl) => state(sl).kind === 'libre').length

  return (
    <>
      <PageHeader title="Mes horaires" description="Ajoutez les horaires où vous êtes libre. Les clientes les voient sur le site ; un horaire réservé devient indisponible tout seul." />

      <AddSlotForm today={today} />

      <p className="mt-8 mb-4 text-sm text-brume">
        {list.length === 0
          ? 'Aucun horaire pour l’instant : personne ne peut réserver.'
          : `${free} horaire${free > 1 ? 's' : ''} libre${free > 1 ? 's' : ''} sur ${list.length}.`}
      </p>

      <div className="space-y-7">
        {[...days].map(([d, items]) => (
          <section key={d}>
            <h2 className="mb-3 font-display text-[1.4rem] leading-tight font-semibold text-laque">
              {d === today ? 'Aujourd’hui' : capitalize(dayTitle.format(new Date(`${d}T12:00:00Z`)))}
            </h2>
            <ul className="flex flex-wrap gap-2">
              {items.map((sl) => {
                const st = state(sl)
                const time = toLocalTime(sl.starts_at, tz)
                if (st.kind === 'libre') {
                  return (
                    <li key={sl.id} className="flex items-center rounded-2xl border border-nude bg-perle pl-4">
                      <span className="text-[1.1rem] font-semibold tabular-nums">{time}</span>
                      <form action={deleteSlot}>
                        <input type="hidden" name="id" value={sl.id} />
                        <button type="submit" className="grid size-11 place-items-center text-brume hover:text-alerte" aria-label={`Retirer ${time}`}>
                          <X className="size-4" />
                        </button>
                      </form>
                    </li>
                  )
                }
                return (
                  <li key={sl.id}>
                    <Link href={`/admin/agenda/${st.appt.id}`} className="flex flex-col rounded-2xl bg-laque px-4 py-2 text-lait">
                      <span className="text-[1.1rem] font-semibold tabular-nums">{time}</span>
                      <span className="text-xs text-lait/80">
                        {st.kind === 'reserve' ? `Réservé · ${st.appt.clients?.first_name ?? 'cliente'}` : 'Occupé'}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  )
}
