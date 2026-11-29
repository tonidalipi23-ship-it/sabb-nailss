import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

// Rafraîchit la session Supabase et protège l'espace /admin.
// L'autorisation réelle (est-ce bien l'administratrice ?) est vérifiée côté serveur
// dans le layout admin et par les règles RLS de la base.
export async function proxy(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const isLogin = request.nextUrl.pathname.startsWith('/admin/login')
  const isAuthCallback = request.nextUrl.pathname.startsWith('/admin/auth')

  if (!url || !key) return NextResponse.next()

  let response = NextResponse.next({ request })
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value))
        response = NextResponse.next({ request })
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user && !isLogin && !isAuthCallback) {
    const login = request.nextUrl.clone()
    login.pathname = '/admin/login'
    login.searchParams.set('next', request.nextUrl.pathname)
    return NextResponse.redirect(login)
  }
  if (user && isLogin) {
    const home = request.nextUrl.clone()
    home.pathname = '/admin'
    home.search = ''
    return NextResponse.redirect(home)
  }
  return response
}

export const config = {
  matcher: ['/admin/:path*'],
}
