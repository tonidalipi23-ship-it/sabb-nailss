import 'server-only'
import { isEmailConfigured, serverEnv } from '@/lib/server-env'

type Email = { to: string; subject: string; html: string; text: string; replyTo?: string | null }


/** Envoi via l'API Resend. Sans clé configurée, l'e-mail est simplement journalisé. */
export async function sendEmail({ to, subject, html, text, replyTo }: Email) {
  if (!isEmailConfigured) {
    console.info(`[email non envoyé — RESEND_API_KEY absente] à ${to} : ${subject}`)
    return false
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${serverEnv.resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: serverEnv.emailFrom,
        to: [to],
        subject,
        html,
        text,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    })
    if (!res.ok) {
      console.error(`[email] échec (${res.status}) :`, await res.text())
      return false
    }
    return true
  } catch (e) {
    console.error('[email] erreur réseau :', e instanceof Error ? e.message : e)
    return false
  }
}
