export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
  supabaseAnonKey:
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, ''),
}

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabaseAnonKey)

/** Mode démo : aucune base configurée, le site affiche des données d'exemple. */
export const isDemo = !isSupabaseConfigured
