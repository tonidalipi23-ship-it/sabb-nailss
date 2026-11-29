import { NextResponse, type NextRequest } from 'next/server'
import { createSessionClient } from '@/lib/supabase/server'

/** Lien reçu par e-mail (mot de passe oublié) : ouvre la session puis redirige. */
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get('code')
  const next = req.nextUrl.searchParams.get('next') ?? '/admin/parametres#mot-de-passe'
  if (code) {
    const supabase = await createSessionClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(next.startsWith('/') ? next : '/admin', req.url))
  }
  return NextResponse.redirect(new URL('/admin/login?lien=invalide', req.url))
}
