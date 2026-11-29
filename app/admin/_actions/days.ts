'use server'

import { revalidatePath } from 'next/cache'
import { adminSettings, dbError, fail, ok, requireAdmin, str, type ActionResult } from '@/lib/admin'
import { addDays, zonedToUtc } from '@/lib/format'

const refresh = () => revalidatePath('/', 'layout')
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE = /^\d{4}-\d{2}-\d{2}$/

function readRange(fd: FormData) {
  const start = str(fd, 'start')
  const end = str(fd, 'end')
  if (!TIME.test(start) || !TIME.test(end)) return { error: 'Choisissez une heure de début et de fin.' }
  if (end <= start) return { error: 'L’heure de fin doit être après l’heure de début.' }
  return { start, end }
}

/** Un jour précis : ouvert sur une plage, fermé, ou « comme d'habitude » (semaine type). */
export async function saveDay(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const day = str(fd, 'day')
  const mode = str(fd, 'mode')
  if (!DATE.test(day)) return fail('Jour invalide.')

  if (mode === 'habituel') {
    const { error } = await supabase.from('special_days').delete().eq('day', day)
    if (error) return fail(dbError(error))
    refresh()
    return ok('Ce jour suit à nouveau la semaine type.')
  }

  let row: { day: string; start_time: string | null; end_time: string | null }
  if (mode === 'ouvert') {
    const r = readRange(fd)
    if ('error' in r) return fail(r.error!)
    row = { day, start_time: r.start, end_time: r.end }
  } else {
    row = { day, start_time: null, end_time: null }
  }
  const { error } = await supabase.from('special_days').upsert({ ...row, updated_at: new Date().toISOString() })
  if (error) return fail(dbError(error))

  // Rendez-vous déjà pris en dehors des nouvelles heures : on prévient, sans rien annuler.
  const { timezone } = await adminSettings(supabase)
  const { data: appts } = await supabase
    .from('appointments')
    .select('starts_at, ends_at')
    .in('status', ['pending', 'confirmed'])
    .gte('starts_at', zonedToUtc(day, '00:00', timezone).toISOString())
    .lt('starts_at', zonedToUtc(addDays(day, 1), '00:00', timezone).toISOString())
  const outside = (appts ?? []).filter((a) => {
    if (!row.start_time || !row.end_time) return true
    const from = zonedToUtc(day, row.start_time, timezone).getTime()
    const to = zonedToUtc(day, row.end_time, timezone).getTime()
    return new Date(a.starts_at).getTime() < from || new Date(a.ends_at).getTime() > to
  }).length

  refresh()
  if (outside) return ok(`Enregistré. Attention : ${outside} rendez-vous déjà pris ce jour-là reste${outside > 1 ? 'nt' : ''} à gérer dans l’agenda.`)
  return ok(mode === 'ouvert' ? 'Jour ouvert : les clientes peuvent réserver.' : 'Jour fermé.')
}

/** Semaine type : une plage par jour de la semaine (ou fermé). */
export async function saveWeekday(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const weekday = Number(str(fd, 'weekday'))
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return fail('Jour invalide.')
  const open = str(fd, 'mode') === 'ouvert'
  const r = open ? readRange(fd) : null
  if (r && 'error' in r) return fail(r.error!)

  const del = await supabase.from('working_hours').delete().eq('weekday', weekday)
  if (del.error) return fail(dbError(del.error))
  if (r && !('error' in r)) {
    const { error } = await supabase.from('working_hours').insert({ weekday, start_time: r.start, end_time: r.end })
    if (error) return fail(dbError(error))
  }
  refresh()
  return ok(open ? 'Semaine type mise à jour.' : 'Ce jour est fermé chaque semaine.')
}

/** Absence de plusieurs jours (vacances, examens…). */
export async function addAbsence(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { timezone } = await adminSettings(supabase)
  const from = str(fd, 'from')
  const to = str(fd, 'to') || from
  if (!DATE.test(from) || !DATE.test(to)) return fail('Choisissez les dates.')
  if (to < from) return fail('La date de fin doit être après la date de début.')
  const startsAt = zonedToUtc(from, '00:00', timezone)
  const endsAt = zonedToUtc(addDays(to, 1), '00:00', timezone)
  const { error } = await supabase
    .from('time_off')
    .insert({ kind: 'vacation', starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString(), reason: str(fd, 'reason') || null })
  if (error) return fail(dbError(error))
  refresh()
  return ok('Absence ajoutée : ces jours ne sont plus proposés.')
}

export async function removeAbsence(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('time_off').delete().eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  refresh()
  return ok('Absence supprimée.')
}
