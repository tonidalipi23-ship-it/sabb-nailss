'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { CalendarClock, CalendarDays, ExternalLink, House, LogOut, Settings } from 'lucide-react'
import { cn } from '@/lib/cn'
import { getBrowserClient } from '@/lib/supabase/browser'

// Quatre entrées seulement : le reste se trouve dans Réglages.
const NAV = [
  { href: '/admin', label: 'Accueil', icon: House },
  { href: '/admin/agenda', label: 'Agenda', icon: CalendarDays },
  { href: '/admin/disponibilites', label: 'Mes dispos', icon: CalendarClock },
  { href: '/admin/parametres', label: 'Réglages', icon: Settings },
]

const SECONDARY = ['/admin/prestations', '/admin/clientes', '/admin/contenus', '/admin/statistiques', '/admin/promotions']

export function AdminShell({
  brand,
  email,
  badges,
  children,
}: {
  brand: string
  email: string
  badges: Record<string, number>
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()

  const isActive = (href: string) =>
    href === '/admin'
      ? pathname === '/admin'
      : pathname.startsWith(href) || (href === '/admin/parametres' && SECONDARY.some((p) => pathname.startsWith(p)))

  async function logout() {
    await getBrowserClient().auth.signOut()
    router.replace('/admin/login')
    router.refresh()
  }

  return (
    <div className="min-h-[100svh] bg-lait lg:grid lg:grid-cols-[15rem_1fr]">
      {/* Ordinateur : colonne de gauche */}
      <aside className="sticky top-0 hidden h-[100svh] flex-col border-r border-nude/70 bg-perle px-4 py-6 lg:flex">
        <Link href="/admin" className="wordmark mb-8 px-3 text-[1.6rem] text-laque">
          {brand}
        </Link>
        <nav className="flex flex-col gap-1" aria-label="Administration">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[1rem] transition',
                isActive(href) ? 'bg-laque text-lait' : 'text-encre/80 hover:bg-voile',
              )}
            >
              <Icon className="size-5 shrink-0" />
              <span className="flex-1">{label}</span>
              {badges[href] > 0 && (
                <span className={cn('rounded-full px-2 text-xs font-semibold', isActive(href) ? 'bg-lait text-laque' : 'bg-cerise text-white')}>
                  {badges[href]}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-nude pt-4">
          <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-brume hover:bg-voile">
            <ExternalLink className="size-4" /> Voir le site
          </Link>
          <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-brume hover:bg-voile">
            <LogOut className="size-4" /> Se déconnecter
          </button>
          <p className="truncate px-3 pt-2 text-xs text-brume/70">{email}</p>
        </div>
      </aside>

      {/* Téléphone : en-tête simple */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-nude/70 bg-perle/95 px-4 backdrop-blur lg:hidden">
        <Link href="/admin" className="wordmark text-[1.35rem] text-laque">
          {brand}
        </Link>
        <Link href="/" target="_blank" className="flex items-center gap-1.5 text-sm text-brume">
          <ExternalLink className="size-4" /> Le site
        </Link>
      </header>

      <main className="min-w-0 px-4 pt-6 pb-28 sm:px-8 sm:pt-10 lg:pb-10">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>

      {/* Téléphone : barre d'onglets en bas, à portée de pouce */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-nude/70 bg-perle/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
        aria-label="Administration"
      >
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn('relative flex flex-col items-center gap-1 py-2.5 text-[0.75rem]', isActive(href) ? 'text-laque' : 'text-brume')}
          >
            <span className={cn('grid h-8 w-14 place-items-center rounded-full transition', isActive(href) && 'bg-voile')}>
              <Icon className="size-[1.35rem]" />
            </span>
            <span className={cn(isActive(href) && 'font-semibold')}>{label}</span>
            {badges[href] > 0 && (
              <span className="absolute top-1.5 left-[calc(50%+0.6rem)] grid min-w-5 place-items-center rounded-full bg-cerise px-1 text-[0.7rem] font-semibold text-white">
                {badges[href]}
              </span>
            )}
          </Link>
        ))}
      </nav>
    </div>
  )
}
