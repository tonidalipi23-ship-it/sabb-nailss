import 'server-only'
import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'
import { serverEnv } from '@/lib/server-env'

/**
 * Client « service » : contourne les règles RLS. À utiliser uniquement côté serveur
 * (routes API), jamais dans un composant client.
 */
export function createServiceClient() {
  if (!env.supabaseUrl || !serverEnv.serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY manquante : la réservation en ligne est désactivée.')
  }
  return createClient(env.supabaseUrl, serverEnv.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
