import { env } from '@/lib/env'
import { capitalize, formatDate, formatDuration, formatPrice, toLocalTime } from '@/lib/format'
import type { Appointment, Client, Settings } from '@/lib/types'

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

const C = { laque: '#2a1e19', lait: '#f7f2ec', perle: '#fffcf8', encre: '#2a1e19', brume: '#74635a', nude: '#e3d6cb' }

export type Ctx = { appt: Appointment; client: Client; settings: Settings }

export const manageUrl = (appt: Appointment) => `${env.siteUrl}/reservation/${appt.manage_token}`

function layout(s: Settings, preheader: string, body: string) {
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(s.brand_name)}</title></head>
<body style="margin:0;background:${C.lait};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:${C.encre}">
<span style="display:none;max-height:0;overflow:hidden">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.lait};padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 8px 20px;font-family:Georgia,'Times New Roman',serif;font-size:30px;color:${C.laque}">${esc(s.brand_name)}</td></tr>
<tr><td style="background:${C.perle};border-radius:24px;padding:32px 28px">${body}</td></tr>
<tr><td style="padding:20px 8px;font-size:12px;line-height:1.6;color:${C.brume}">
${esc(s.brand_name)}${s.address ? ` · ${esc(s.address)}` : ''}${s.phone ? `<br>${esc(s.phone)}` : ''}${s.email ? ` · ${esc(s.email)}` : ''}
</td></tr></table></td></tr></table></body></html>`
}

const h1 = (t: string) =>
  `<h1 style="margin:0 0 12px;font-family:Georgia,'Times New Roman',serif;font-weight:normal;font-size:26px;line-height:1.2;color:${C.laque}">${t}</h1>`
const p = (t: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.6">${t}</p>`
const button = (href: string, label: string) =>
  `<p style="margin:24px 0 8px"><a href="${href}" style="display:inline-block;background:${C.laque};color:${C.lait};text-decoration:none;font-weight:600;font-size:15px;padding:14px 26px;border-radius:999px">${label}</a></p>`

function details({ appt, client, settings: s }: Ctx, withClient = false) {
  const money = (c: number) => formatPrice(c, s.currency, s.locale)
  const minutes = Math.round((new Date(appt.ends_at).getTime() - new Date(appt.starts_at).getTime()) / 60000)
  const rows: [string, string][] = [
    ['Prestation', esc(appt.service_name)],
    ...(appt.options.length ? [['Options', esc(appt.options.map((o) => o.name).join(', '))] as [string, string]] : []),
    ['Date', capitalize(formatDate(appt.starts_at, s.timezone, 'long', s.locale))],
    // La durée n'est indiquée qu'à l'atelier, pas aux clientes.
    ['Heure', withClient ? `${toLocalTime(appt.starts_at, s.timezone)} (durée ${formatDuration(minutes)})` : toLocalTime(appt.starts_at, s.timezone)],
    ...(appt.discount_cents ? [['Remise', `− ${money(appt.discount_cents)}${appt.promo_code ? ` (${esc(appt.promo_code)})` : ''}`] as [string, string]] : []),
    ['Total', money(appt.total_cents)],
    ...(appt.deposit_cents
      ? [['Acompte', `${money(appt.deposit_cents)} ${appt.deposit_status === 'paid' ? '(payé)' : appt.deposit_status === 'refunded' ? '(remboursé)' : '(en attente)'}`] as [string, string]]
      : []),
    ...(s.address && !withClient ? [['Adresse', esc(s.address)] as [string, string]] : []),
    ...(withClient
      ? ([
          ['Cliente', esc(`${client.first_name} ${client.last_name}`)],
          ['Téléphone', esc(client.phone ?? '—')],
          ['E-mail', esc(client.email ?? '—')],
          ...(appt.client_notes ? [['Précisions', esc(appt.client_notes).replace(/\n/g, '<br>')] as [string, string]] : []),
        ] as [string, string][])
      : []),
  ]
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 8px;border-top:1px solid ${C.nude}">
${rows
  .map(
    ([k, v]) =>
      `<tr><td style="padding:10px 12px 10px 0;border-bottom:1px solid ${C.nude};font-size:13px;color:${C.brume};vertical-align:top;width:110px">${k}</td><td style="padding:10px 0;border-bottom:1px solid ${C.nude};font-size:15px">${v}</td></tr>`,
  )
  .join('')}
</table>`
}

function textDetails({ appt, settings: s }: Ctx) {
  return [
    `Prestation : ${appt.service_name}`,
    appt.options.length ? `Options : ${appt.options.map((o) => o.name).join(', ')}` : '',
    `Date : ${formatDate(appt.starts_at, s.timezone, 'full', s.locale)}`,
    `Total : ${formatPrice(appt.total_cents, s.currency, s.locale)}`,
    s.address ? `Adresse : ${s.address}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

const policyLine = (s: Settings) =>
  `<p style="margin:16px 0 0;font-size:13px;line-height:1.6;color:${C.brume}">Annulation gratuite jusqu'à ${s.cancellation_deadline_hours} h avant, depuis le lien ci-dessus.${s.late_policy ? ` ${esc(s.late_policy)}` : ''}</p>`

// --------------------------------------------------------------------------
//  E-mails cliente
// --------------------------------------------------------------------------

export function clientBookingEmail(ctx: Ctx) {
  const { appt, client, settings: s } = ctx
  const pending = appt.status === 'pending'
  const subject = pending
    ? `Demande de rendez-vous reçue · ${s.brand_name}`
    : `Rendez-vous confirmé · ${formatDate(appt.starts_at, s.timezone, 'short', s.locale)} à ${toLocalTime(appt.starts_at, s.timezone)}`
  const intro = pending
    ? `Merci ${esc(client.first_name)}, votre demande est bien enregistrée et le créneau vous est réservé. Vous recevrez un e-mail dès sa validation.`
    : `Merci ${esc(client.first_name)}, votre rendez-vous est confirmé. À très bientôt à l'atelier.`
  const html = layout(
    s,
    intro,
    h1(pending ? 'Demande bien reçue' : 'C’est réservé') +
      p(intro) +
      details(ctx) +
      button(manageUrl(appt), 'Gérer mon rendez-vous') +
      `<p style="margin:0;font-size:13px"><a href="${manageUrl(appt)}/agenda" style="color:${C.laque}">Ajouter à mon agenda</a></p>` +
      policyLine(s),
  )
  const text = `${intro}\n\n${textDetails(ctx)}\n\nGérer mon rendez-vous : ${manageUrl(appt)}`
  return { subject, html, text }
}

export function clientConfirmedEmail(ctx: Ctx) {
  const { appt, client, settings: s } = ctx
  const subject = `Rendez-vous confirmé · ${formatDate(appt.starts_at, s.timezone, 'short', s.locale)} à ${toLocalTime(appt.starts_at, s.timezone)}`
  const intro = `Bonne nouvelle ${esc(client.first_name)} : votre rendez-vous est confirmé.`
  return {
    subject,
    html: layout(s, intro, h1('Rendez-vous confirmé') + p(intro) + details(ctx) + button(manageUrl(appt), 'Gérer mon rendez-vous') + policyLine(s)),
    text: `${intro}\n\n${textDetails(ctx)}\n\n${manageUrl(appt)}`,
  }
}

export function clientRescheduledEmail(ctx: Ctx, previousStart: string) {
  const { client, settings: s } = ctx
  const before = formatDate(previousStart, s.timezone, 'full', s.locale)
  const subject = `Votre rendez-vous a été modifié · ${s.brand_name}`
  const intro = `Bonjour ${esc(client.first_name)}, votre rendez-vous initialement prévu ${esc(before)} a été modifié. Voici les nouvelles informations.`
  return {
    subject,
    html: layout(s, intro, h1('Rendez-vous modifié') + p(intro) + details(ctx) + button(manageUrl(ctx.appt), 'Voir mon rendez-vous')),
    text: `${intro}\n\n${textDetails(ctx)}\n\n${manageUrl(ctx.appt)}`,
  }
}

export function clientCancelledEmail(ctx: Ctx, refunded: boolean) {
  const { appt, client, settings: s } = ctx
  const byClient = appt.cancelled_by === 'client'
  const subject = `Rendez-vous annulé · ${s.brand_name}`
  const intro = byClient
    ? `Bonjour ${esc(client.first_name)}, l'annulation de votre rendez-vous est bien prise en compte.`
    : `Bonjour ${esc(client.first_name)}, votre rendez-vous a malheureusement dû être annulé par l'atelier.${appt.cancel_reason ? ` Motif : ${esc(appt.cancel_reason)}.` : ''}`
  const refundLine = refunded ? p('L’acompte versé vous est remboursé ; il apparaît sous 5 à 10 jours selon votre banque.') : ''
  return {
    subject,
    html: layout(s, intro, h1('Rendez-vous annulé') + p(intro) + details(ctx) + refundLine + button(`${env.siteUrl}/reserver`, 'Reprendre un rendez-vous')),
    text: `${intro}\n\n${textDetails(ctx)}\n\nReprendre un rendez-vous : ${env.siteUrl}/reserver`,
  }
}

export function clientReminderEmail(ctx: Ctx) {
  const { appt, client, settings: s } = ctx
  const when = formatDate(appt.starts_at, s.timezone, 'full', s.locale)
  const subject = `Rappel : votre rendez-vous ${when}`
  const intro = `Bonjour ${esc(client.first_name)}, petit rappel de votre rendez-vous ${esc(when)}.`
  return {
    subject,
    html: layout(
      s,
      intro,
      h1('À bientôt') +
        p(intro) +
        details(ctx) +
        (s.booking_terms ? p(`<span style="color:${C.brume};font-size:14px">${esc(s.booking_terms)}</span>`) : '') +
        button(manageUrl(appt), 'Gérer mon rendez-vous') +
        policyLine(s),
    ),
    text: `${intro}\n\n${textDetails(ctx)}\n\n${manageUrl(appt)}`,
  }
}

// --------------------------------------------------------------------------
//  E-mails à l'atelier
// --------------------------------------------------------------------------

export function adminBookingEmail(ctx: Ctx, kind: 'new' | 'cancelled') {
  const { appt, client, settings: s } = ctx
  const when = `${formatDate(appt.starts_at, s.timezone, 'short', s.locale)} ${toLocalTime(appt.starts_at, s.timezone)}`
  const subject =
    kind === 'new'
      ? `${appt.status === 'pending' ? 'À valider' : 'Nouvelle réservation'} : ${client.first_name} ${client.last_name}, ${when}`
      : `Annulation : ${client.first_name} ${client.last_name}, ${when}`
  const intro =
    kind === 'new'
      ? appt.status === 'pending'
        ? 'Une nouvelle demande attend votre validation.'
        : 'Une nouvelle réservation vient d’être confirmée.'
      : 'La cliente a annulé son rendez-vous. Le créneau est de nouveau disponible.'
  return {
    subject,
    html: layout(s, intro, h1(kind === 'new' ? 'Nouvelle réservation' : 'Rendez-vous annulé') + p(intro) + details(ctx, true) + button(`${env.siteUrl}/admin/agenda/${appt.id}`, 'Ouvrir dans l’espace admin')),
    text: `${intro}\n\n${textDetails(ctx)}\nCliente : ${client.first_name} ${client.last_name} — ${client.phone ?? ''} — ${client.email}\n\n${env.siteUrl}/admin/agenda/${appt.id}`,
  }
}

export function adminContactEmail(s: Settings, m: { name: string; email: string; phone?: string | null; message: string }) {
  const intro = `Nouveau message de ${esc(m.name)} (${esc(m.email)}${m.phone ? `, ${esc(m.phone)}` : ''}).`
  return {
    subject: `Message de ${m.name} · ${s.brand_name}`,
    html: layout(s, intro, h1('Nouveau message') + p(intro) + p(esc(m.message).replace(/\n/g, '<br>'))),
    text: `${intro}\n\n${m.message}`,
  }
}
