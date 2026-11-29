import 'server-only'
import Stripe from 'stripe'
import { env } from './env'
import { serverEnv } from './server-env'
import { formatDate } from './format'
import type { Appointment, Settings } from './types'

let stripe: Stripe | undefined

export function getStripe() {
  if (!serverEnv.stripeSecret) throw new Error('STRIPE_SECRET_KEY manquante')
  stripe ??= new Stripe(serverEnv.stripeSecret)
  return stripe
}

/** Crée la page de paiement Stripe pour l'acompte (valable 30 minutes). */
export async function createDepositCheckout(appt: Appointment, client: { email: string }, settings: Settings) {
  return getStripe().checkout.sessions.create({
    mode: 'payment',
    locale: 'fr',
    customer_email: client.email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: settings.currency.toLowerCase(),
          unit_amount: appt.deposit_cents,
          product_data: {
            name: `Acompte · ${appt.service_name}`,
            description: `${settings.brand_name}, ${formatDate(appt.starts_at, settings.timezone, 'full', settings.locale)}. Déduit du prix total.`,
          },
        },
      },
    ],
    metadata: { appointment_id: appt.id },
    payment_intent_data: { metadata: { appointment_id: appt.id } },
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
    success_url: `${env.siteUrl}/reservation/${appt.manage_token}?paiement=ok`,
    cancel_url: `${env.siteUrl}/reservation/${appt.manage_token}?paiement=annule`,
  })
}

/** Rembourse intégralement l'acompte. Renvoie true si le remboursement est lancé. */
export async function refundDeposit(paymentIntent: string | null) {
  if (!paymentIntent || !serverEnv.stripeSecret) return false
  try {
    await getStripe().refunds.create({ payment_intent: paymentIntent })
    return true
  } catch (e) {
    console.error('[stripe] remboursement impossible :', e instanceof Error ? e.message : e)
    return false
  }
}
