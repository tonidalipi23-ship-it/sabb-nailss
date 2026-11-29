'use server'

import { revalidatePath } from 'next/cache'
import { bool, cents, dbError, fail, int, ok, optStr, requireAdmin, str, type ActionResult } from '@/lib/admin'

export async function saveSettings(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const section = str(fd, 'section')
  let row: Record<string, unknown>

  if (section === 'identite') {
    const brand = str(fd, 'brand_name')
    if (!brand) return fail('Le nom de la marque est obligatoire.')
    row = {
      brand_name: brand,
      brand_tagline: str(fd, 'brand_tagline'),
      owner_name: str(fd, 'owner_name'),
      email: optStr(fd, 'email'),
      phone: optStr(fd, 'phone'),
      instagram_handle: optStr(fd, 'instagram_handle')?.replace(/^@/, '') ?? null,
      address: optStr(fd, 'address'),
      city: optStr(fd, 'city'),
      maps_url: optStr(fd, 'maps_url'),
      payment_methods: optStr(fd, 'payment_methods'),
      currency: (str(fd, 'currency') || 'CHF').toUpperCase(),
      timezone: str(fd, 'timezone') || 'Europe/Zurich',
      demo_notice: bool(fd, 'demo_notice'),
    }
  } else if (section === 'politique') {
    row = {
      auto_confirm: !bool(fd, 'manual_validation'),
      cancellation_deadline_hours: int(fd, 'cancellation_deadline_hours', 48),
      cancellation_policy: optStr(fd, 'cancellation_policy'),
      late_policy: optStr(fd, 'late_policy'),
      booking_terms: optStr(fd, 'booking_terms'),
    }
  } else if (section === 'acompte') {
    const type = str(fd, 'deposit_type') === 'fixed' ? 'fixed' : 'percent'
    row = {
      deposit_enabled: bool(fd, 'deposit_enabled'),
      deposit_type: type,
      deposit_value: type === 'fixed' ? cents(fd, 'deposit_value') : Math.min(100, int(fd, 'deposit_value', 30)),
      deposit_refundable: bool(fd, 'deposit_refundable'),
    }
  } else if (section === 'notifications') {
    row = {
      notify_admin_email: optStr(fd, 'notify_admin_email'),
      reminders_enabled: bool(fd, 'reminders_enabled'),
      reminder_hours_before: int(fd, 'reminder_hours_before', 30),
    }
  } else {
    return fail('Section inconnue.')
  }

  const { error } = await supabase.from('settings').update(row).eq('id', 1)
  if (error) return fail(dbError(error))
  revalidatePath('/', 'layout')
  return ok('Paramètres enregistrés.')
}

export async function changePassword(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const password = str(fd, 'password')
  if (password.length < 10) return fail('Choisissez un mot de passe d’au moins 10 caractères.')
  if (password !== str(fd, 'confirm')) return fail('Les deux mots de passe ne correspondent pas.')
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return fail(error.message)
  return ok('Mot de passe modifié.')
}
