import { NextResponse, after } from 'next/server'
import { clientCancellation, getByToken } from '@/lib/appointments'
import { createServiceClient } from '@/lib/supabase/service'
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

  const refund = appt.deposit_status === 'paid' && settings.deposit_refundable
  const refunded = refund ? await refundDeposit(appt.stripe_payment_intent) : false

  const { error } = await createServiceClient()
    .from('appointments')
    .update({
      status: 'cancelled',
      cancelled_at: new Date().toISOString(),
      cancelled_by: 'client',
      ...(refunded ? { deposit_status: 'refunded' } : {}),
    })
    .eq('id', appt.id)
  if (error) return NextResponse.json({ error: 'L’annulation a échoué, réessayez.' }, { status: 500 })

  after(() => notifyBookingCancelled(appt.id, { refunded }))
  return NextResponse.json({ ok: true, refunded })
}
