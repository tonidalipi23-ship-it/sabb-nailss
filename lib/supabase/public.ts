import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'

/** Client en lecture seule pour les pages publiques (sans cookies → pages statiques). */
export function createPublicClient() {
  return createClient(env.supabaseUrl, env.supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
