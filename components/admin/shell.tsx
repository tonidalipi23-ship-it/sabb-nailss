'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  CalendarOff,
  ChartColumn,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  Sparkles,
  Tag,
  Users,
  X,
} from 'lucide-react'
import { cn } from '@/lib/cn'
import { getBrowserClient } from '@/lib/supabase/browser'

const NAV = [
  { href: '/admin', label: 'Tableau de bord', icon: LayoutDashboard },
  { href: '/admin/agenda', label: 'Agenda', icon: CalendarDays },
  { href: '/admin/clientes', label: 'Clientes', icon: Users },
  { href: '/admin/prestations', label: 'Prestations', icon: Sparkles },
  { href: '/admin/disponibilites', label: 'Disponibilités', icon: CalendarOff },
  { href: '/admin/promotions', label: 'Codes promo', icon: Tag },
  { href: '/admin/contenus', label: 'Contenus du site', icon: ImageIcon },
  { href: '/admin/messages', label: 'Messages', icon: MessageSquare },
  { href: '/admin/statistiques', label: 'Statistiques', icon: ChartColumn },
  { href: '/admin/parametres', label: 'Paramètres', icon: Settings },
]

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
  const [open, setOpen] = useState(false)
  useEffect(() => setOpen(false), [pathname])

  async function logout() {
    await getBrowserClient().auth.signOut()
    router.replace('/admin/login')
    router.refresh()
  }

  const nav = (
    <nav className="flex flex-1 flex-col gap-0.5" aria-label="Administration">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href)
        const badge = badges[href]
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              'flex items-center gap-3 rounded-xl px-3 py-2.5 text-[0.95rem] transition',
              active ? 'bg-laque text-lait' : 'text-encre/80 hover:bg-voile',
            )}
          >
            <Icon className="size-[1.1rem] shrink-0" />
            <span className="flex-1">{label}</span>
            {badge > 0 && (
              <span className={cn('rounded-full px-2 text-xs font-semibold', active ? 'bg-lait text-laque' : 'bg-cerise text-white')}>{badge}</span>
            )}
          </Link>
        )
      })}
      <div className="mt-auto space-y-0.5 border-t border-nude pt-4">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-brume hover:bg-voile">
          <ExternalLink className="size-4" /> Voir le site
        </Link>
        <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-brume hover:bg-voile">
          <LogOut className="size-4" /> Se déconnecter
        </button>
        <p className="truncate px-3 pt-2 text-xs text-brume/70">{email}</p>
      </div>
    </nav>
  )

  return (
    <div className="min-h-[100svh] bg-lait lg:grid lg:grid-cols-[16.5rem_1fr]">
      <aside className="sticky top-0 hidden h-[100svh] flex-col border-r border-nude/70 bg-perle px-4 py-6 lg:flex">
        <Link href="/admin" className="mb-8 px-3 font-display text-2xl text-laque" style={{ fontWeight: 420 }}>
          {brand} <span className="text-sm text-brume">admin</span>
        </Link>
        {nav}
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-nude/70 bg-perle/95 px-4 backdrop-blur lg:hidden">
        <Link href="/admin" className="font-display text-xl text-laque" style={{ fontWeight: 420 }}>
          {brand}
        </Link>
        <button type="button" onClick={() => setOpen(true)} className="grid size-10 place-items-center" aria-label="Ouvrir le menu">
          <Menu className="size-5" />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" className="absolute inset-0 bg-encre/40" aria-label="Fermer le menu" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[82vw] max-w-xs flex-col bg-perle px-4 py-5 shadow-2xl">
            <button type="button" onClick={() => setOpen(false)} className="mb-4 ml-auto grid size-10 place-items-center" aria-label="Fermer">
              <X className="size-5" />
            </button>
            {nav}
          </div>
        </div>
      )}

      <main className="min-w-0 px-4 py-6 sm:px-8 sm:py-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  )
}
