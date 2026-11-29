import { NextResponse, after } from 'next/server'
import { clientCancellation, getByToken } from '@/lib/appointments'
import { createDataClient, createServiceClient, hasServiceKey } from '@/lib/supabase/service'
import { refundDeposit } from '@/lib/stripe'
import { notifyBookingCancelled } from '@/lib/email/notify'

export async function POST(_req: Request, ctx: RouteContext<'/api/bookings/[token]/cancel'>) {
  const { token } = await ctx.params
  const found = await getByToken(token).catch(() => null)
  if (!found) return NextResponse.json({ error: 'Rendez-vous introuvable.' }, { status: 404 })
  const { appt, settings } = found

  const { active, allowed } = clientCancellation(appt, settings)
  if (!active) return NextResponse.json({ error: 'Ce rendez-vous est déjà annulé ou terminé.' }, { status: 409 })
  if (!allowed) {
    return NextResponse.json(
      { error: `L’annulation en ligne n’est plus possible à moins de ${settings.cancellation_deadline_hours} h du rendez-vous. Contactez l’atelier.` },
      { status: 403 },
    )
  }

  // Acompte payé et remboursable : remboursement Stripe (nécessite la clé secrète).
  let refunded = false
  if (appt.deposit_status === 'paid' && settings.deposit_refundable && hasServiceKey) {
    const { data } = await createServiceClient().from('appointments').select('stripe_payment_intent').eq('id', appt.id).maybeSingle()
    refunded = await refundDeposit(data?.stripe_payment_intent ?? null)
  }

  const { error } = await createDataClient().rpc('cancel_booking', { p_token: token })
  if (error) {
    const late = error.message.includes('TOO_LATE')
    return NextResponse.json(
      { error: late ? 'Le délai d’annulation en ligne est dépassé. Contactez l’atelier.' : 'L’annulation a échoué, réessayez.' },
      { status: late ? 403 : 500 },
    )
  }
  if (refunded) await createServiceClient().from('appointments').update({ deposit_status: 'refunded' }).eq('id', appt.id)

  after(() => notifyBookingCancelled(appt.id, { refunded }))
  return NextResponse.json({ ok: true, refunded })
}
