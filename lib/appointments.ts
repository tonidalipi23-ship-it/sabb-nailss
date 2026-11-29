import 'server-only'
import { createDataClient } from './supabase/service'
import { DEFAULT_SETTINGS } from './demo'
import type { Appointment, Client, Settings } from './types'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Rendez-vous lu par son lien privé (fonction get_booking de la base). */
export async function getByToken(token: string) {
  if (!UUID.test(token)) return null
  const sb = createDataClient()
  const [{ data, error }, { data: settings }] = await Promise.all([
    sb.rpc('get_booking', { p_token: token }),
    sb.from('settings').select('*').eq('id', 1).maybeSingle(),
  ])
  if (error) console.error('[get_booking]', error.message)
  if (!data) return null
  const { clients, ...appt } = data as Appointment & { clients: Client }
  return { appt: appt as Appointment, client: clients, settings: { ...DEFAULT_SETTINGS, ...(settings ?? {}) } as Settings }
}

/** Nombre de photos d'inspiration déjà envoyées pour ce rendez-vous. */
export async function getInspirationCount(token: string) {
  if (!UUID.test(token)) return 0
  const { data, error } = await createDataClient().rpc('inspiration_count', { p_token: token })
  if (error) console.error('[inspiration_count]', error.message)
  return typeof data === 'number' ? data : 0
}

export const ACTIVE_STATUSES = ['pending', 'confirmed'] as const

/** La cliente peut-elle encore annuler elle-même ? */
export function clientCancellation(appt: Appointment, s: Settings) {
  const active = (ACTIVE_STATUSES as readonly string[]).includes(appt.status)
  const deadline = new Date(appt.starts_at).getTime() - s.cancellation_deadline_hours * 3600_000
  return { active, allowed: active && Date.now() < deadline }
}
