import { NextResponse, after } from 'next/server'
import { z } from 'zod'
import { isDemo } from '@/lib/env'
import { isStripeConfigured } from '@/lib/server-env'
import { createServiceClient } from '@/lib/supabase/service'
import { bookingErrorCode, bookingErrorMessage } from '@/lib/booking-errors'
import { createDepositCheckout } from '@/lib/stripe'
import { notifyBookingCreated } from '@/lib/email/notify'
import { DEFAULT_SETTINGS } from '@/lib/demo'
import type { Appointment, Settings } from '@/lib/types'

const Body = z.object({
  serviceId: z.string().min(1),
  optionIds: z.array(z.string()).max(20).default([]),
  startsAt: z.iso.datetime({ offset: true }),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  email: z.email().max(160),
  phone: z.string().trim().min(8).max(30),
  notes: z.string().max(1500).optional(),
  promoCode: z.string().max(40).optional(),
  acceptTerms: z.literal(true),
  website: z.string().max(0).optional(), // champ piège anti-robots
})

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: bookingErrorMessage('INVALID_CLIENT') }, { status: 400 })
  }
  const b = parsed.data

  if (isDemo) {
    if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: bookingErrorMessage('NOT_CONFIGURED') }, { status: 503 })
    }
    return NextResponse.json({ token: 'demo' })
  }

  let sb: ReturnType<typeof createServiceClient>
  try {
    sb = createServiceClient()
  } catch {
    return NextResponse.json({ error: bookingErrorMessage('NOT_CONFIGURED') }, { status: 503 })
  }

  const { data: settingsRow } = await sb.from('settings').select('*').eq('id', 1).maybeSingle()
  const settings: Settings = { ...DEFAULT_SETTINGS, ...(settingsRow ?? {}) }
  const withDeposit = isStripeConfigured && settings.deposit_enabled

  const { data: appt, error } = await sb
    .rpc('create_booking', {
      p_service_id: b.serviceId,
      p_option_ids: b.optionIds,
      p_starts_at: b.startsAt,
      p_first_name: b.firstName,
      p_last_name: b.lastName,
      p_email: b.email,
      p_phone: b.phone,
      p_client_notes: b.notes ?? null,
      p_promo_code: b.promoCode ?? null,
      p_with_deposit: withDeposit,
    })
    .single<Appointment>()

  if (error || !appt) {
    const code = bookingErrorCode(error?.message)
    if (!code) console.error('[booking]', error?.message)
    return NextResponse.json({ error: bookingErrorMessage(code), code }, { status: code === 'SLOT_UNAVAILABLE' ? 409 : 400 })
  }

  // Acompte : le créneau est retenu 35 minutes le temps du paiement.
  if (appt.status === 'awaiting_payment') {
    try {
      const session = await createDepositCheckout(appt, { email: b.email.toLowerCase() }, settings)
      await sb.from('appointments').update({ stripe_session_id: session.id, payment_url: session.url }).eq('id', appt.id)
      return NextResponse.json({ token: appt.manage_token, paymentUrl: session.url })
    } catch (e) {
      console.error('[booking] Stripe :', e instanceof Error ? e.message : e)
      // Libère immédiatement le créneau (et le code promo éventuel).
      await sb.from('appointments').update({ hold_expires_at: new Date(Date.now() - 1000).toISOString() }).eq('id', appt.id)
      await sb.rpc('expire_holds')
      return NextResponse.json({ error: bookingErrorMessage('PAYMENT_FAILED') }, { status: 502 })
    }
  }

  after(() => notifyBookingCreated(appt.id))
  return NextResponse.json({ token: appt.manage_token })
}
