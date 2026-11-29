'use server'

import { revalidatePath } from 'next/cache'
import { adminSettings, dbError, fail, ok, requireAdmin, str, type ActionResult } from '@/lib/admin'
import { capitalize, formatDate, zonedToUtc } from '@/lib/format'

const refresh = () => revalidatePath('/', 'layout')
const DATE = /^\d{4}-\d{2}-\d{2}$/
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/** Ajoute un horaire (date + heure) proposé aux clientes. */
export async function addSlot(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { timezone, locale } = await adminSettings(supabase)
  const date = str(fd, 'date')
  const time = str(fd, 'time').slice(0, 5)
  if (!DATE.test(date)) return fail('Choisissez la date.')
  if (!TIME.test(time)) return fail('Choisissez l’heure.')
  const startsAt = zonedToUtc(date, time, timezone)
  if (startsAt.getTime() <= Date.now()) return fail('Cet horaire est déjà passé.')
  const { error } = await supabase.from('open_slots').insert({ starts_at: startsAt.toISOString() })
  if (error) return fail(error.code === '23505' ? 'Cet horaire existe déjà.' : dbError(error))
  refresh()
  return ok(`Ajouté : ${capitalize(formatDate(startsAt, timezone, 'full', locale))}.`)
}

/** Retire un horaire encore libre. */
export async function deleteSlot(fd: FormData) {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  if (id) await supabase.from('open_slots').delete().eq('id', id)
  refresh()
}
