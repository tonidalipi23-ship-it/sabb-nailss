import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { getStripe, refundDeposit } from '@/lib/stripe'
import { serverEnv } from '@/lib/server-env'
import { createServiceClient } from '@/lib/supabase/service'
import { notifyBookingCancelled, notifyBookingCreated } from '@/lib/email/notify'

/** Événements Stripe : paiement de l'acompte réussi ou session expirée. */
export async function POST(req: Request) {
  const signature = req.headers.get('stripe-signature')
  if (!signature || !serverEnv.stripeWebhookSecret) return new NextResponse('Configuration manquante', { status: 400 })

  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(await req.text(), signature, serverEnv.stripeWebhookSecret)
  } catch (e) {
    return new NextResponse(`Signature invalide : ${e instanceof Error ? e.message : ''}`, { status: 400 })
  }

  const sb = createServiceClient()

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object
    const id = session.metadata?.appointment_id
    if (!id || session.payment_status !== 'paid') return NextResponse.json({ received: true })

    const [{ data: appt }, { data: settings }] = await Promise.all([
      sb.from('appointments').select('id, status').eq('id', id).maybeSingle(),
      sb.from('settings').select('auto_confirm').eq('id', 1).maybeSingle(),
    ])
    if (!appt || !['awaiting_payment', 'expired'].includes(appt.status)) return NextResponse.json({ received: true })

    const paymentIntent = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id ?? null
    const { error } = await sb
      .from('appointments')
      .update({
        status: settings?.auto_confirm === false ? 'pending' : 'confirmed',
        deposit_status: 'paid',
        stripe_payment_intent: paymentIntent,
        hold_expires_at: null,
      })
      .eq('id', id)

    if (error) {
      // Cas très rare : le créneau a été repris entre-temps. On rembourse et on prévient.
      const refunded = await refundDeposit(paymentIntent)
      await sb
        .from('appointments')
        .update({
          status: 'cancelled',
          cancelled_by: 'admin',
          cancelled_at: new Date().toISOString(),
          cancel_reason: 'le créneau n’était plus disponible au moment du paiement',
          deposit_status: refunded ? 'refunded' : 'paid',
          stripe_payment_intent: paymentIntent,
        })
        .eq('id', id)
      await notifyBookingCancelled(id, { refunded })
      return NextResponse.json({ received: true })
    }

    await notifyBookingCreated(id)
  }

  if (event.type === 'checkout.session.expired') {
    const id = event.data.object.metadata?.appointment_id
    if (id) {
      await sb.from('appointments').update({ hold_expires_at: new Date(Date.now() - 1000).toISOString() }).eq('id', id).eq('status', 'awaiting_payment')
      await sb.rpc('expire_holds')
    }
  }

  return NextResponse.json({ received: true })
}
