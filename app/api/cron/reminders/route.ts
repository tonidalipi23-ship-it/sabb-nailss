import { NextResponse } from 'next/server'
import { serverEnv } from '@/lib/server-env'
import { createServiceClient, hasServiceKey } from '@/lib/supabase/service'
import { sendReminder } from '@/lib/email/notify'

export const maxDuration = 60

/**
 * Rappels automatiques. Appelé par Vercel Cron (voir vercel.json) avec
 * l'en-tête « Authorization: Bearer CRON_SECRET ».
 */
export async function GET(req: Request) {
  if (!serverEnv.cronSecret || req.headers.get('authorization') !== `Bearer ${serverEnv.cronSecret}`) {
    return new NextResponse('Non autorisé', { status: 401 })
  }

  if (!hasServiceKey) return NextResponse.json({ sent: 0, skipped: 'clé secrète Supabase non configurée' })

  const sb = createServiceClient()
  await sb.rpc('expire_holds')

  const { data: settings } = await sb.from('settings').select('reminders_enabled, reminder_hours_before').eq('id', 1).maybeSingle()
  if (settings && !settings.reminders_enabled) return NextResponse.json({ sent: 0, disabled: true })

  const hours = settings?.reminder_hours_before ?? 30
  const now = new Date()
  const until = new Date(now.getTime() + hours * 3600_000)

  const { data: due, error } = await sb
    .from('appointments')
    .select('id')
    .in('status', ['confirmed', 'pending'])
    .is('reminder_sent_at', null)
    .gt('starts_at', now.toISOString())
    .lte('starts_at', until.toISOString())
    .limit(200)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let sent = 0
  for (const { id } of due ?? []) {
    if (await sendReminder(id)) {
      await sb.from('appointments').update({ reminder_sent_at: new Date().toISOString() }).eq('id', id)
      sent++
    }
  }
  return NextResponse.json({ sent, checked: due?.length ?? 0 })
}
