import { addDays, toLocalDate, weekdayOf, zonedToUtc } from './format'

export type View = 'jour' | 'semaine' | 'mois'

/** Bornes (UTC) d'une vue jour/semaine/mois à l'heure de l'atelier. */
export function rangeFor(view: View, date: string, tz: string) {
  let from = date
  let to = addDays(date, 1)
  if (view === 'semaine') {
    from = addDays(date, -((weekdayOf(date) + 6) % 7))
    to = addDays(from, 7)
  } else if (view === 'mois') {
    from = `${date.slice(0, 7)}-01`
    const [y, m] = from.split('-').map(Number)
    to = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)
  }
  return { from, to, start: zonedToUtc(from, '00:00', tz), end: zonedToUtc(to, '00:00', tz) }
}

export function shiftDate(view: View, date: string, dir: 1 | -1) {
  if (view === 'jour') return addDays(date, dir)
  if (view === 'semaine') return addDays(date, 7 * dir)
  const [y, m] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1 + dir, 1)).toISOString().slice(0, 10)
}

export const todayIn = (tz: string) => toLocalDate(new Date(), tz)
