// Formats et calculs de dates — toujours dans le fuseau horaire de l'atelier,
// quel que soit le fuseau du serveur (Vercel tourne en UTC).

export function formatPrice(cents: number, currency = 'CHF', locale = 'fr-CH') {
  const whole = cents % 100 === 0
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100)
}

export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}

type DateStyle = 'full' | 'long' | 'day' | 'short' | 'time' | 'weekday' | 'monthYear'

const STYLES: Record<DateStyle, Intl.DateTimeFormatOptions> = {
  full: { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' },
  long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  day: { weekday: 'long', day: 'numeric', month: 'long' },
  short: { weekday: 'short', day: 'numeric', month: 'short' },
  time: { hour: '2-digit', minute: '2-digit' },
  weekday: { weekday: 'long' },
  monthYear: { month: 'long', year: 'numeric' },
}

export function formatDate(value: string | Date, tz: string, style: DateStyle = 'full', locale = 'fr-CH') {
  const date = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat(locale, { ...STYLES[style], timeZone: tz }).format(date)
}

export function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** Décalage (ms) entre l'heure locale du fuseau et UTC à un instant donné. */
function tzOffset(date: Date, tz: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const asUtc = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second'))
  return asUtc - Math.floor(date.getTime() / 1000) * 1000
}

/** "2026-12-01" + "14:30" (heure de l'atelier) → instant UTC. */
export function zonedToUtc(date: string, time: string, tz: string) {
  const [y, mo, d] = date.split('-').map(Number)
  const [h, mi] = time.split(':').map(Number)
  const guess = Date.UTC(y, mo - 1, d, h, mi)
  const first = tzOffset(new Date(guess), tz)
  let utc = guess - first
  const second = tzOffset(new Date(utc), tz)
  if (second !== first) utc = guess - second
  return new Date(utc)
}

/** Instant → "YYYY-MM-DD" dans le fuseau de l'atelier. */
export function toLocalDate(value: string | Date, tz: string) {
  const date = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}

/** Instant → "HH:MM" dans le fuseau de l'atelier. */
export function toLocalTime(value: string | Date, tz: string) {
  const date = typeof value === 'string' ? new Date(value) : value
  return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date)
}

/** Ajoute n jours à une date "YYYY-MM-DD" (calendrier, sans fuseau). */
export function addDays(date: string, n: number) {
  const [y, m, d] = date.split('-').map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

/** Jour de la semaine d'une date "YYYY-MM-DD" (0 = dimanche). */
export function weekdayOf(date: string) {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay()
}

export const WEEKDAYS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

export function initials(first: string, last: string) {
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
}

export function instagramUrl(handle: string | null | undefined) {
  if (!handle) return null
  return `https://instagram.com/${handle.replace(/^@/, '')}`
}

export function telHref(phone: string | null | undefined) {
  return phone ? `tel:${phone.replace(/[^\d+]/g, '')}` : undefined
}
