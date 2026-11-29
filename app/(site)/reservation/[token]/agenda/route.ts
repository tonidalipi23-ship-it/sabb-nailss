import { getByToken } from '@/lib/appointments'
import { env } from '@/lib/env'

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
const escapeIcs = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')

/** Fichier .ics : « Ajouter à mon agenda » (iPhone, Google Agenda, Outlook). */
export async function GET(_req: Request, ctx: RouteContext<'/reservation/[token]/agenda'>) {
  const { token } = await ctx.params
  const found = await getByToken(token).catch(() => null)
  if (!found) return new Response('Rendez-vous introuvable', { status: 404 })
  const { appt, settings: s } = found
  const cancelled = ['cancelled', 'expired'].includes(appt.status)

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${s.brand_name}//Reservations//FR`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${appt.id}@${new URL(env.siteUrl).hostname}`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(appt.starts_at)}`,
    `DTEND:${stamp(appt.ends_at)}`,
    `SUMMARY:${escapeIcs(`${appt.service_name} · ${s.brand_name}`)}`,
    s.address ? `LOCATION:${escapeIcs(s.address)}` : '',
    `DESCRIPTION:${escapeIcs(`Gérer le rendez-vous : ${env.siteUrl}/reservation/${appt.manage_token}`)}`,
    `STATUS:${cancelled ? 'CANCELLED' : 'CONFIRMED'}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcs(appt.service_name)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n')

  return new Response(ics, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="rendez-vous-${s.brand_name.toLowerCase().replace(/\W+/g, '-')}.ics"`,
      'Cache-Control': 'no-store',
    },
  })
}
