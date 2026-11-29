import { NextResponse, after } from 'next/server'
import { z } from 'zod'
import { isDemo } from '@/lib/env'
import { createServiceClient } from '@/lib/supabase/service'
import { notifyContactMessage } from '@/lib/email/notify'

const Body = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.email().max(160),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  message: z.string().trim().min(10).max(4000),
  website: z.string().max(0).optional().or(z.literal('')),
})

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Vérifiez le formulaire : nom, e-mail valide et message de 10 caractères minimum.' }, { status: 400 })
  }
  const m = parsed.data
  if (m.website) return NextResponse.json({ ok: true }) // robot : on ignore sans le signaler
  if (isDemo) return NextResponse.json({ ok: true })

  try {
    const { error } = await createServiceClient()
      .from('contact_messages')
      .insert({ name: m.name, email: m.email.toLowerCase(), phone: m.phone || null, message: m.message })
    if (error) throw error
  } catch (e) {
    console.error('[contact]', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: "Le message n'a pas pu être enregistré. Réessayez dans un instant." }, { status: 500 })
  }
  after(() => notifyContactMessage({ ...m, phone: m.phone || null }))
  return NextResponse.json({ ok: true })
}
