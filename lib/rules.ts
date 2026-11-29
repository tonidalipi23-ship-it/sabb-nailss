import { formatPrice } from './format'
import type { Settings } from './types'

/** Prix à la suisse, comme sur ses tarifs : « 30.- ». */
export function shortPrice(cents: number, currency = 'CHF', locale = 'fr-CH') {
  if (currency === 'CHF' && cents % 100 === 0) return `${cents / 100}.-`
  return formatPrice(cents, currency, locale)
}

/**
 * Règles affichées sur le site, tirées des paramètres (modifiables dans l'admin).
 * La première ligne de « avant votre venue » sert aussi de rappel après la réservation.
 */
export function houseRules(s: Pick<Settings, 'booking_terms' | 'late_policy' | 'cancellation_policy' | 'payment_methods'>) {
  const lines = (s.booking_terms ?? '')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter(Boolean)
  const rules = [lines[0], s.late_policy, s.cancellation_policy, ...lines.slice(1)].filter((x): x is string => Boolean(x && x.trim()))
  return { reminder: lines[0] ?? null, rules, payment: s.payment_methods?.trim() || null }
}
