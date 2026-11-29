import 'server-only'
import { createServiceClient, hasServiceKey } from '@/lib/supabase/service'
import { DEFAULT_SETTINGS } from '@/lib/demo'
import type { Appointment, Client, Settings } from '@/lib/types'
import { sendEmail } from './send'
import {
  adminBookingEmail,
  adminContactEmail,
  clientBookingEmail,
  clientCancelledEmail,
  clientConfirmedEmail,
  clientReminderEmail,
  clientRescheduledEmail,
  type Ctx,
} from './templates'

// Chaque notification recharge le rendez-vous depuis la base : le contenu
// de l'e-mail reflète toujours l'état réel, même envoyé en différé.

async function loadSettings(): Promise<Settings> {
  const { data } = await createServiceClient().from('settings').select('*').eq('id', 1).maybeSingle()
  return { ...DEFAULT_SETTINGS, ...(data ?? {}) }
}

async function load(appointmentId: string): Promise<Ctx | null> {
  const sb = createServiceClient()
  const [{ data: appt }, settings] = await Promise.all([
    sb.from('appointments').select('*, clients(*)').eq('id', appointmentId).maybeSingle(),
    loadSettings(),
  ])
  if (!appt) return null
  const { clients, ...rest } = appt as Appointment & { clients: Client }
  return { appt: rest as Appointment, client: clients, settings }
}

const adminAddress = (s: Settings) => s.notify_admin_email || s.email

async function safely(label: string, run: () => Promise<unknown>) {
  if (!hasServiceKey) {
    console.info(`[notify] ${label} : e-mail non envoyé (clé secrète Supabase non configurée)`)
    return
  }
  try {
    await run()
  } catch (e) {
    console.error(`[notify] ${label} :`, e instanceof Error ? e.message : e)
  }
}

/** Après une réservation (en ligne ou payée) : e-mail cliente + alerte atelier. */
export function notifyBookingCreated(appointmentId: string) {
  return safely('nouvelle réservation', async () => {
    const ctx = await load(appointmentId)
    if (!ctx) return
    if (ctx.client.email) await sendEmail({ to: ctx.client.email, ...clientBookingEmail(ctx), replyTo: ctx.settings.email })
    const admin = adminAddress(ctx.settings)
    if (admin && ctx.appt.source === 'online') await sendEmail({ to: admin, ...adminBookingEmail(ctx, 'new'), replyTo: ctx.client.email })
  })
}

export function notifyBookingConfirmed(appointmentId: string) {
  return safely('confirmation', async () => {
    const ctx = await load(appointmentId)
    if (ctx?.client.email) await sendEmail({ to: ctx.client.email, ...clientConfirmedEmail(ctx), replyTo: ctx.settings.email })
  })
}

export function notifyBookingRescheduled(appointmentId: string, previousStart: string) {
  return safely('modification', async () => {
    const ctx = await load(appointmentId)
    if (ctx?.client.email) await sendEmail({ to: ctx.client.email, ...clientRescheduledEmail(ctx, previousStart), replyTo: ctx.settings.email })
  })
}

export function notifyBookingCancelled(appointmentId: string, { refunded = false, notifyClient = true } = {}) {
  return safely('annulation', async () => {
    const ctx = await load(appointmentId)
    if (!ctx) return
    if (notifyClient && ctx.client.email) await sendEmail({ to: ctx.client.email, ...clientCancelledEmail(ctx, refunded), replyTo: ctx.settings.email })
    const admin = adminAddress(ctx.settings)
    if (ctx.appt.cancelled_by === 'client' && admin) await sendEmail({ to: admin, ...adminBookingEmail(ctx, 'cancelled') })
  })
}

export async function sendReminder(appointmentId: string) {
  if (!hasServiceKey) return false
  const ctx = await load(appointmentId)
  if (!ctx?.client.email) return false
  return sendEmail({ to: ctx.client.email, ...clientReminderEmail(ctx), replyTo: ctx.settings.email })
}

export function notifyContactMessage(m: { name: string; email: string; phone?: string | null; message: string }) {
  return safely('message de contact', async () => {
    const settings = await loadSettings()
    const admin = adminAddress(settings)
    if (admin) await sendEmail({ to: admin, ...adminContactEmail(settings, m), replyTo: m.email })
  })
}
