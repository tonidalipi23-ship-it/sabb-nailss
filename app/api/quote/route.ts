import { NextResponse } from 'next/server'
import { z } from 'zod'
import { isDemo } from '@/lib/env'
import { isStripeConfigured } from '@/lib/server-env'
import { createServiceClient } from '@/lib/supabase/service'
import { bookingErrorMessage } from '@/lib/booking-errors'
import type { Quote } from '@/lib/types'

const Body = z.object({
  serviceId: z.string().min(1),
  optionIds: z.array(z.string()).max(20).default([]),
  promoCode: z.string().max(40).optional(),
})

/** Prévisualise le prix final (code promo, acompte) avant de confirmer. */
export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Requête invalide' }, { status: 400 })
  const { serviceId, optionIds, promoCode } = parsed.data

  if (isDemo) {
    return NextResponse.json({ error: 'Les codes promo sont disponibles une fois Supabase configuré.' }, { status: 400 })
  }

  try {
    const { data, error } = await createServiceClient()
      .rpc('compute_quote', {
        p_service_id: serviceId,
        p_option_ids: optionIds,
        p_promo_code: promoCode ?? null,
        p_with_deposit: isStripeConfigured,
      })
      .single<Quote>()
    if (error || !data) return NextResponse.json({ error: bookingErrorMessage('SERVICE_NOT_FOUND') }, { status: 404 })
    return NextResponse.json({
      quote: data,
      promoMessage: data.promo_error ? bookingErrorMessage(data.promo_error) : null,
    })
  } catch (e) {
    console.error('[quote]', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'Calcul du prix momentanément indisponible.' }, { status: 503 })
  }
}
