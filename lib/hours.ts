import { WEEKDAYS } from './format'
import type { WorkingHours } from './types'

const ORDER = [1, 2, 3, 4, 5, 6, 0] // lundi → dimanche

const hhmm = (t: string) => t.slice(0, 5).replace(/^0/, '')

/** Regroupe les jours consécutifs ayant les mêmes horaires. */
export function groupHours(hours: WorkingHours[]) {
  const byDay = ORDER.map((d) => ({
    day: d,
    ranges: hours
      .filter((h) => h.weekday === d)
      .sort((a, b) => a.start_time.localeCompare(b.start_time))
      .map((h) => `${hhmm(h.start_time)}–${hhmm(h.end_time)}`)
      .join(', '),
  }))
  const groups: { label: string; ranges: string }[] = []
  let i = 0
  while (i < byDay.length) {
    let j = i
    while (j + 1 < byDay.length && byDay[j + 1].ranges === byDay[i].ranges) j++
    const first = WEEKDAYS[byDay[i].day]
    const last = WEEKDAYS[byDay[j].day].toLowerCase()
    groups.push({
      label: i === j ? first : j === i + 1 ? `${first} et ${last}` : `${first} au ${last}`,
      ranges: byDay[i].ranges || 'Fermé',
    })
    i = j + 1
  }
  return groups
}
