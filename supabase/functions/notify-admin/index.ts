// Fonction Edge « notify-admin » : envoie les notifications de réservation sur le téléphone de l'admin.
//
//   GET  → renvoie la clé publique VAPID (créée automatiquement la première fois).
//   POST { outbox_id } → appelée par la base (pg_net) ; envoie la ligne de push_outbox une seule fois.
//
// Aucun secret à configurer : la fonction utilise les clés que Supabase lui fournit
// et range ses propres clés VAPID dans la table push_keys.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { generateVapidKeys, sendNotification, type VapidKeys } from './webpush.ts'

const SUBJECT = 'mailto:contact@sabb-nailss.ch'
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}

function serviceKey(): string {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}')
    if (keys.default) return keys.default
  } catch {
    // ancienne configuration
  }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
}

const db = createClient(Deno.env.get('SUPABASE_URL') ?? '', serviceKey(), {
  auth: { persistSession: false, autoRefreshToken: false },
})

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

let cachedKeys: VapidKeys | null = null

async function getKeys(): Promise<VapidKeys> {
  if (cachedKeys) return cachedKeys
  const read = () => db.from('push_keys').select('public_jwk, private_jwk, application_server_key').maybeSingle()
  let { data, error } = await read()
  if (error) throw error
  if (!data) {
    const k = await generateVapidKeys()
    const ins = await db
      .from('push_keys')
      .upsert(
        { id: true, public_jwk: k.publicJwk, private_jwk: k.privateJwk, application_server_key: k.applicationServerKey },
        { onConflict: 'id', ignoreDuplicates: true },
      )
    if (ins.error) throw ins.error
    ;({ data, error } = await read())
    if (error || !data) throw error ?? new Error('push_keys vide')
  }
  cachedKeys = { publicJwk: data.public_jwk, privateJwk: data.private_jwk, applicationServerKey: data.application_server_key }
  return cachedKeys
}

type Job = { id: string; kind: 'new_booking' | 'cancelled_by_client' | 'test'; appointment_id: string | null }
type Message = { title: string; body: string; url: string; tag: string }

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

async function buildMessage(job: Job): Promise<Message> {
  if (job.kind === 'test' || !job.appointment_id) {
    return {
      title: 'Notifications activées',
      body: 'Vous recevrez une alerte à chaque nouvelle réservation et à chaque annulation.',
      url: '/admin',
      tag: `test-${job.id}`,
    }
  }
  const [{ data: a }, { data: s }] = await Promise.all([
    db
      .from('appointments')
      .select('id, status, starts_at, service_name, clients(first_name, last_name)')
      .eq('id', job.appointment_id)
      .maybeSingle(),
    db.from('settings').select('timezone').limit(1).maybeSingle(),
  ])
  const cancelled = job.kind === 'cancelled_by_client'
  if (!a) {
    return { title: cancelled ? 'Rendez-vous annulé' : 'Nouvelle réservation', body: '', url: '/admin/agenda', tag: job.id }
  }
  const client = (Array.isArray(a.clients) ? a.clients[0] : a.clients) as { first_name?: string; last_name?: string } | null
  const name = [client?.first_name, client?.last_name ? `${client.last_name.charAt(0)}.` : ''].filter(Boolean).join(' ') || 'Une cliente'
  const when = new Intl.DateTimeFormat('fr-CH', {
    timeZone: s?.timezone || 'Europe/Zurich',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(a.starts_at))
  const title = cancelled ? 'Rendez-vous annulé' : a.status === 'pending' ? 'Nouvelle demande à valider' : 'Nouvelle réservation'
  return {
    title,
    body: `${name} · ${a.service_name}\n${capitalize(when)}`,
    url: `/admin/agenda/${a.id}`,
    tag: `${job.kind}-${a.id}`,
  }
}

async function deliver(outboxId: string) {
  // Réserve la ligne : une notification ne part qu'une seule fois, même si l'appel est répété.
  const { data: job, error } = await db
    .from('push_outbox')
    .update({ sent_at: new Date().toISOString() })
    .eq('id', outboxId)
    .is('sent_at', null)
    .select('id, kind, appointment_id')
    .maybeSingle()
  if (error) throw error
  if (!job) return { skipped: true }

  const [message, keys, subsRes] = await Promise.all([
    buildMessage(job as Job),
    getKeys(),
    db.from('push_subscriptions').select('id, endpoint, p256dh, auth'),
  ])
  if (subsRes.error) throw subsRes.error

  let sent = 0
  let removed = 0
  const errors: { status: number; detail?: string }[] = []
  await Promise.all(
    (subsRes.data ?? []).map(async (sub) => {
      const r = await sendNotification(sub, message, keys, SUBJECT)
      if (r.ok) {
        sent++
        await db.from('push_subscriptions').update({ last_success_at: new Date().toISOString() }).eq('id', sub.id)
      } else if (r.gone) {
        removed++
        await db.from('push_subscriptions').delete().eq('id', sub.id)
      } else {
        errors.push({ status: r.status, detail: r.detail })
      }
    }),
  )
  const result = { sent, removed, failed: errors.length, errors: errors.slice(0, 3) }
  await db.from('push_outbox').update({ result }).eq('id', job.id)
  if (errors.length) console.error('notify-admin: échecs', JSON.stringify(errors))
  return result
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors })
  try {
    if (req.method === 'GET') {
      const keys = await getKeys()
      return json({ publicKey: keys.applicationServerKey })
    }
    if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)
    const body = await req.json().catch(() => ({}))
    const id = typeof body?.outbox_id === 'string' ? body.outbox_id : ''
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return json({ error: 'bad_request' }, 400)
    return json(await deliver(id))
  } catch (e) {
    console.error('notify-admin:', e instanceof Error ? e.message : e)
    return json({ error: 'internal' }, 500)
  }
})
