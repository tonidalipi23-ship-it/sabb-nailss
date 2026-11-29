'use server'

import { revalidatePath } from 'next/cache'
import { adminSettings, dbError, fail, int, ok, optStr, requireAdmin, str, type ActionResult } from '@/lib/admin'
import { addDays, zonedToUtc } from '@/lib/format'

const refresh = () => revalidatePath('/', 'layout')

export async function addWorkingHours(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const days = fd.getAll('weekday').map((d) => Number(d)).filter((d) => d >= 0 && d <= 6)
  const start = str(fd, 'start_time')
  const end = str(fd, 'end_time')
  if (!days.length) return fail('Choisissez au moins un jour.')
  if (!start || !end || end <= start) return fail('L’heure de fin doit être après l’heure de début.')
  const { error } = await supabase.from('working_hours').insert(days.map((weekday) => ({ weekday, start_time: start, end_time: end })))
  if (error) return fail(dbError(error))
  refresh()
  return ok('Plage horaire ajoutée.')
}

export async function deleteWorkingHours(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('working_hours').delete().eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  refresh()
  return ok('Plage supprimée.')
}

/**
 * Vacances (plusieurs jours), fermeture (un jour) ou blocage (quelques heures).
 * Les dates sont saisies à l'heure de l'atelier puis converties en UTC.
 */
export async function addTimeOff(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { timezone } = await adminSettings(supabase)
  const kind = str(fd, 'kind') as 'vacation' | 'closure' | 'block'
  const startDate = str(fd, 'start_date')
  if (!startDate) return fail('Choisissez une date.')

  let startsAt: Date
  let endsAt: Date
  if (kind === 'block') {
    const from = str(fd, 'start_time')
    const to = str(fd, 'end_time')
    if (!from || !to || to <= from) return fail('Indiquez une heure de début et une heure de fin valides.')
    startsAt = zonedToUtc(startDate, from, timezone)
    endsAt = zonedToUtc(startDate, to, timezone)
  } else {
    const endDate = kind === 'vacation' ? str(fd, 'end_date') || startDate : startDate
    if (endDate < startDate) return fail('La date de fin doit être après la date de début.')
    startsAt = zonedToUtc(startDate, '00:00', timezone)
    endsAt = zonedToUtc(addDays(endDate, 1), '00:00', timezone)
  }

  const { error } = await supabase
    .from('time_off')
    .insert({ kind, starts_at: startsAt.toISOString(), ends_at: endsAt.toISOString(), reason: optStr(fd, 'reason') })
  if (error) return fail(dbError(error))

  // Signale les rendez-vous déjà pris sur la période (ils ne sont pas annulés automatiquement).
  const { count } = await supabase
    .from('appointments')
    .select('id', { count: 'exact', head: true })
    .in('status', ['pending', 'confirmed'])
    .lt('starts_at', endsAt.toISOString())
    .gt('ends_at', startsAt.toISOString())
  refresh()
  return ok(
    count
      ? `Indisponibilité ajoutée. Attention : ${count} rendez-vous existant${count > 1 ? 's' : ''} sur cette période, à gérer dans l’agenda.`
      : 'Indisponibilité ajoutée : ces créneaux ne sont plus proposés.',
  )
}

export async function deleteTimeOff(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('time_off').delete().eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  refresh()
  return ok('Indisponibilité supprimée, les créneaux sont de nouveau proposés.')
}

export async function saveBookingRules(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase
    .from('settings')
    .update({
      slot_interval_minutes: int(fd, 'slot_interval_minutes', 30),
      buffer_minutes: int(fd, 'buffer_minutes', 0),
      min_notice_hours: int(fd, 'min_notice_hours', 0),
      max_advance_days: int(fd, 'max_advance_days', 60),
    })
    .eq('id', 1)
  if (error) return fail(dbError(error))
  refresh()
  return ok('Règles de réservation enregistrées.')
}
