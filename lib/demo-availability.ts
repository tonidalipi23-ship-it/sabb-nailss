// Disponibilités simulées pour l'aperçu local sans base de données.
import { DEMO_HOURS } from './demo'
import { addDays, toLocalDate, weekdayOf, zonedToUtc } from './format'
import type { Settings } from './types'

const busy = (t: number) => {
  const x = Math.sin(t / 1e6) * 10000
  return x - Math.floor(x) < 0.32
}

export function demoSlots(date: string, duration: number, s: Settings) {
  const tz = s.timezone
  const earliest = Date.now() + s.min_notice_hours * 3600_000
  const out: string[] = []
  for (const r of DEMO_HOURS.filter((h) => h.weekday === weekdayOf(date))) {
    const end = zonedToUtc(date, r.end_time.slice(0, 5), tz).getTime()
    for (let t = zonedToUtc(date, r.start_time.slice(0, 5), tz).getTime(); t + duration * 60_000 <= end; t += s.slot_interval_minutes * 60_000) {
      if (t >= earliest && !busy(t)) out.push(new Date(t).toISOString())
    }
  }
  return out
}

export function demoDays(from: string, to: string, duration: number, s: Settings) {
  const days: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) if (demoSlots(d, duration, s).length) days.push(d)
  return days
}

export function demoNextSlot(s: Settings) {
  let d = toLocalDate(new Date(), s.timezone)
  for (let i = 0; i < 30; i++, d = addDays(d, 1)) {
    const slots = demoSlots(d, 60, s)
    if (slots.length) return slots[0]
  }
  return null
}
