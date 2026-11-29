'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { InstagramIcon } from '@/components/ui/icons'
import { DemoStrip } from './demo-strip'

const NAV = [
  { href: '/prestations', label: 'Prestations' },
  { href: '/galerie', label: 'Galerie' },
  { href: '/a-propos', label: "L'atelier" },
  { href: '/faq', label: 'Questions' },
  { href: '/contact', label: 'Contact' },
]

export function Header({
  brand,
  tagline,
  instagram,
  demoNotice = false,
}: {
  brand: string
  tagline: string
  instagram: string | null
  demoNotice?: boolean
}) {
  const pathname = usePathname()
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const onDark = pathname === '/' && !scrolled && !open

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [open])

  return (
    <>
      <header
        className={cn(
          'fixed inset-x-0 top-0 z-40 transition-colors duration-500',
          onDark ? 'text-lait' : 'text-encre',
          scrolled && !open && 'bg-lait/85 shadow-[0_1px_0_rgb(74_14_28/0.08)] backdrop-blur-xl',
        )}
      >
        {demoNotice && <DemoStrip />}
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:h-20 md:px-8">
          <Link href="/" className="group flex items-baseline gap-2" aria-label={`${brand}, accueil`}>
            <span className="font-display text-[1.65rem] leading-none" style={{ fontWeight: 420 }}>
              {brand}
            </span>
            <span className="hidden text-xs opacity-70 sm:inline">{tagline}</span>
          </Link>

          <nav className="hidden items-center gap-8 text-[0.95rem] lg:flex" aria-label="Navigation principale">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn('transition-opacity hover:opacity-100', pathname.startsWith(item.href) ? 'opacity-100' : 'opacity-75')}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/reserver"
              className={cn('hidden px-5 py-2.5 text-sm sm:inline-flex', onDark ? 'btn-lait' : 'btn-laque')}
            >
              Prendre rendez-vous
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className="-mr-2 grid size-11 place-items-center rounded-full lg:hidden"
              aria-expanded={open}
              aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
            >
              {open ? <X className="size-6" /> : <Menu className="size-6" />}
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-30 flex flex-col bg-laque px-6 pt-24 pb-10 text-lait lg:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          >
            <nav className="flex flex-col gap-1" aria-label="Menu mobile">
              {[{ href: '/', label: 'Accueil' }, ...NAV].map((item, i) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.05, duration: 0.4 }}
                >
                  <Link href={item.href} className="display-lg block py-1.5">
                    {item.label}
                  </Link>
                </motion.div>
              ))}
            </nav>
            <div className="mt-auto space-y-5">
              <Link href="/reserver" className="btn-lait w-full py-4 text-base">
                Prendre rendez-vous
              </Link>
              {instagram && (
                <a href={instagram} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-2 text-sm opacity-80">
                  <InstagramIcon /> Suivre l&apos;atelier sur Instagram
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
