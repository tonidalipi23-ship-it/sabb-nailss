import 'server-only'
import { createServiceClient } from './supabase/service'
import { DEFAULT_SETTINGS } from './demo'
import type { Appointment, Client, Settings } from './types'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export async function getByToken(token: string) {
  if (!UUID.test(token)) return null
  const sb = createServiceClient()
  const [{ data }, { data: settings }] = await Promise.all([
    sb.from('appointments').select('*, clients(*)').eq('manage_token', token).maybeSingle(),
    sb.from('settings').select('*').eq('id', 1).maybeSingle(),
  ])
  if (!data) return null
  const { clients, ...appt } = data as Appointment & { clients: Client }
  return { appt: appt as Appointment, client: clients, settings: { ...DEFAULT_SETTINGS, ...(settings ?? {}) } as Settings }
}

export const ACTIVE_STATUSES = ['pending', 'confirmed'] as const

/** La cliente peut-elle encore annuler elle-même ? */
export function clientCancellation(appt: Appointment, s: Settings) {
  const active = (ACTIVE_STATUSES as readonly string[]).includes(appt.status)
  const deadline = new Date(appt.starts_at).getTime() - s.cancellation_deadline_hours * 3600_000
  return { active, allowed: active && Date.now() < deadline }
}
