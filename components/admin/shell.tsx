'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { CalendarClock, CalendarDays, ExternalLink, House, LogOut, Settings } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Sparkle } from '@/components/site/sparkle'
import { getBrowserClient } from '@/lib/supabase/browser'

// Quatre entrées seulement : le reste se trouve dans Réglages.
const NAV = [
  { href: '/admin', label: 'Accueil', icon: House },
  { href: '/admin/agenda', label: 'Agenda', icon: CalendarDays },
  { href: '/admin/disponibilites', label: 'Horaires', icon: CalendarClock },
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
      <aside className="sticky top-0 hidden h-[100svh] flex-col bg-laque-deep px-4 py-7 text-lait lg:flex">
        <Link href="/admin" className="mb-10 px-3">
          <span className="wordmark block text-[1.6rem] text-lait">{brand}</span>
          <span className="legende mt-0.5 flex items-center gap-1.5 text-[0.95rem] text-or">
            <Sparkle className="size-2.5" /> Espace pro
          </span>
        </Link>
        <nav className="flex flex-col gap-1" aria-label="Administration">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                'relative flex items-center gap-3 rounded-2xl px-3.5 py-3 text-[1rem] transition duration-300',
                isActive(href) ? 'bg-lait/10 text-lait' : 'text-lait/60 hover:bg-lait/5 hover:text-lait',
              )}
            >
              {isActive(href) && <span aria-hidden className="absolute top-3 bottom-3 left-0 w-[3px] rounded-full bg-or" />}
              <Icon className="size-5 shrink-0" />
              <span className="flex-1">{label}</span>
              {badges[href] > 0 && (
                <span className="rounded-full bg-or px-2 text-xs font-semibold text-laque-deep">
                  {badges[href]}
                </span>
              )}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-lait/10 pt-4">
          <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-lait/55 transition hover:bg-lait/5 hover:text-lait">
            <ExternalLink className="size-4" /> Voir le site
          </Link>
          <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-lait/55 transition hover:bg-lait/5 hover:text-lait">
            <LogOut className="size-4" /> Se déconnecter
          </button>
          <p className="truncate px-3 pt-2 text-xs text-lait/35">{email}</p>
        </div>
      </aside>

      {/* Téléphone : en-tête simple */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-nude/70 bg-lait/92 px-4 backdrop-blur-xl lg:hidden">
        <Link href="/admin" className="flex items-baseline gap-2">
          <span className="wordmark text-[1.35rem] text-laque">{brand}</span>
          <span className="legende text-[0.9rem] text-or">pro</span>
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
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-nude/70 bg-perle/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-16px_36px_-30px_rgb(42_30_25/0.5)] backdrop-blur-xl lg:hidden"
        aria-label="Administration"
      >
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn('relative flex flex-col items-center gap-1 py-2.5 text-[0.75rem]', isActive(href) ? 'text-laque' : 'text-brume')}
          >
            <span className={cn('grid h-8 w-14 place-items-center rounded-full transition duration-300', isActive(href) ? 'bg-laque text-lait' : '')}>
              <Icon className="size-[1.35rem]" />
            </span>
            <span className={cn(isActive(href) && 'font-semibold')}>{label}</span>
            {badges[href] > 0 && (
              <span className="absolute top-1.5 left-[calc(50%+0.6rem)] grid min-w-5 place-items-center rounded-full bg-or px-1 text-[0.7rem] font-semibold text-laque-deep ring-2 ring-perle">
                {badges[href]}
              </span>
            )}
          </Link>
        ))}
      </nav>
    </div>
  )
}
