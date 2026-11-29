'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { adminSettings, bool, cents, dbError, fail, int, ok, optStr, requireAdmin, str, type ActionResult } from '@/lib/admin'
import { zonedToUtc } from '@/lib/format'
import { refundDeposit } from '@/lib/stripe'
import { notifyBookingCancelled, notifyBookingConfirmed, notifyBookingCreated, notifyBookingRescheduled } from '@/lib/email/notify'
import type { Appointment } from '@/lib/types'

const refresh = () => revalidatePath('/admin', 'layout')

export async function confirmAppointment(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  const { error } = await supabase.from('appointments').update({ status: 'confirmed' }).eq('id', id).eq('status', 'pending')
  if (error) return fail(dbError(error))
  after(() => notifyBookingConfirmed(id))
  refresh()
  return ok('Rendez-vous confirmé, la cliente est prévenue.')
}

export async function setStatus(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const status = str(fd, 'status')
  if (!['completed', 'no_show', 'confirmed'].includes(status)) return fail('Statut inconnu.')
  const { error } = await supabase.from('appointments').update({ status }).eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  refresh()
  return ok('Statut mis à jour.')
}

export async function cancelAppointment(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  const { data: appt } = await supabase.from('appointments').select('*').eq('id', id).maybeSingle<Appointment>()
  if (!appt) return fail('Rendez-vous introuvable.')
  const refunded = bool(fd, 'refund') && appt.deposit_status === 'paid' ? await refundDeposit(appt.stripe_payment_intent) : false
  const { error } = await supabase
    .from('appointments')
    .update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      cancelled_by: 'admin',
      cancel_reason: optStr(fd, 'reason'),
      ...(refunded ? { deposit_status: 'refunded' } : {}),
    })
    .eq('id', id)
  if (error) return fail(dbError(error))
  const notifyClient = bool(fd, 'notify')
  after(() => notifyBookingCancelled(id, { refunded, notifyClient }))
  refresh()
  return ok(`Rendez-vous annulé${refunded ? ', acompte remboursé' : ''}${notifyClient ? ', cliente prévenue' : ''}.`)
}

export async function updateAppointment(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const settings = await adminSettings(supabase)
  const id = str(fd, 'id')
  const { data: appt } = await supabase.from('appointments').select('*').eq('id', id).maybeSingle<Appointment>()
  if (!appt) return fail('Rendez-vous introuvable.')

  const date = str(fd, 'date')
  const time = str(fd, 'time')
  const duration = int(fd, 'duration')
  if (!date || !time || duration < 5) return fail('Date, heure et durée sont obligatoires.')
  const startsAt = zonedToUtc(date, time, settings.timezone)
  const endsAt = new Date(startsAt.getTime() + duration * 60_000)

  const serviceId = str(fd, 'service_id')
  let serviceName = appt.service_name
  let options = appt.options
  if (serviceId && serviceId !== appt.service_id) {
    const { data: svc } = await supabase.from('services').select('name').eq('id', serviceId).maybeSingle()
    if (!svc) return fail('Prestation introuvable.')
    serviceName = svc.name
    options = []
  }

  const moved = startsAt.toISOString() !== new Date(appt.starts_at).toISOString()
  const { error } = await supabase
    .from('appointments')
    .update({
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      service_id: serviceId || appt.service_id,
      service_name: serviceName,
      options,
      total_cents: cents(fd, 'total'),
      admin_notes: optStr(fd, 'admin_notes'),
      ...(moved ? { reminder_sent_at: null } : {}),
    })
    .eq('id', id)
  if (error) return fail(dbError(error))

  if (moved && bool(fd, 'notify')) after(() => notifyBookingRescheduled(id, appt.starts_at))
  refresh()
  return ok(moved ? 'Rendez-vous déplacé.' : 'Modifications enregistrées.')
}

export async function createAppointment(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const settings = await adminSettings(supabase)

  // Cliente existante ou nouvelle fiche
  let clientId = str(fd, 'client_id')
  if (!clientId || clientId === 'new') {
    const first = str(fd, 'first_name')
    const last = str(fd, 'last_name')
    const email = str(fd, 'email').toLowerCase() || null
    if (!first || !last) return fail('Indiquez au moins le prénom et le nom de la cliente.')
    if (email) {
      const { data: existing } = await supabase.from('clients').select('id').eq('email', email).maybeSingle()
      if (existing) clientId = existing.id
    }
    if (!clientId || clientId === 'new') {
      const { data: created, error } = await supabase
        .from('clients')
        .insert({ first_name: first, last_name: last, email, phone: optStr(fd, 'phone') })
        .select('id')
        .single()
      if (error || !created) return fail(dbError(error))
      clientId = created.id
    }
  }

  const { data: svc } = await supabase.from('services').select('id, name, price_cents, duration_minutes').eq('id', str(fd, 'service_id')).maybeSingle()
  if (!svc) return fail('Choisissez une prestation.')
  const date = str(fd, 'date')
  const time = str(fd, 'time')
  if (!date || !time) return fail('Choisissez la date et l’heure.')
  const duration = int(fd, 'duration', svc.duration_minutes)
  const startsAt = zonedToUtc(date, time, settings.timezone)
  const total = str(fd, 'total') ? cents(fd, 'total') : svc.price_cents

  await supabase.rpc('expire_holds')
  const { data: appt, error } = await supabase
    .from('appointments')
    .insert({
      client_id: clientId,
      service_id: svc.id,
      service_name: svc.name,
      starts_at: startsAt.toISOString(),
      ends_at: new Date(startsAt.getTime() + duration * 60_000).toISOString(),
      status: str(fd, 'status') === 'pending' ? 'pending' : 'confirmed',
      source: 'admin',
      price_cents: total,
      total_cents: total,
      admin_notes: optStr(fd, 'admin_notes'),
    })
    .select('id')
    .single()
  if (error || !appt) return fail(dbError(error))

  if (bool(fd, 'notify')) after(() => notifyBookingCreated(appt.id))
  refresh()
  redirect(`/admin/agenda/${appt.id}?cree=1`)
}
