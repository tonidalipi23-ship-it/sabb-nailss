import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'
import { serverEnv } from '@/lib/server-env'

export const hasServiceKey = Boolean(env.supabaseUrl && serverEnv.serviceRoleKey)

/**
 * Client « service » : contourne les règles RLS. À utiliser uniquement côté serveur
 * (routes API), jamais dans un composant client. Facultatif : sert aux e-mails,
 * aux rappels et à l'acompte Stripe.
 */
export function createServiceClient() {
  if (!hasServiceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY manquante (e-mails, rappels et acompte désactivés).')
  }
  return createClient(env.supabaseUrl, serverEnv.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

/**
 * Client pour la réservation : la clé secrète si elle est configurée, sinon la clé
 * publique. Les fonctions de la base (create_booking, get_booking, cancel_booking…)
 * font elles-mêmes toutes les vérifications, la clé publique suffit donc.
 */
export function createDataClient() {
  if (hasServiceKey) return createServiceClient()
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
