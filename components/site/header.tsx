'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { InstagramIcon } from '@/components/ui/icons'
import { DemoStrip } from './demo-strip'
import { Sparkle } from './sparkle'

const LINKS = [
  { href: '/#prestations', label: 'Prestations' },
  { href: '/#infos', label: 'À savoir' },
  { href: '/#realisations', label: 'Réalisations' },
]
const ease = [0.22, 1, 0.36, 1] as const

/** En-tête : la griffe, trois liens, un bouton. Menu plein écran sur téléphone. */
export function Header({ brand, demoNotice = false, instagram }: { brand: string; demoNotice?: boolean; instagram?: string | null }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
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
          'sticky top-0 z-40 transition-[background-color,box-shadow] duration-500',
          open ? 'bg-transparent' : scrolled ? 'bg-lait/88 shadow-[0_1px_0_rgb(42_30_25/0.07)] backdrop-blur-xl' : 'bg-lait/0',
        )}
      >
        {demoNotice && <DemoStrip />}
        <div className="mx-auto flex h-[4.5rem] max-w-[78rem] items-center justify-between gap-6 px-5 md:px-10">
          <Link href="/" className={cn('wordmark relative z-50 text-[1.7rem] transition-colors duration-500', open ? 'text-lait' : 'text-laque')} aria-label={`${brand}, accueil`}>
            {brand}
          </Link>

          <nav className="hidden items-center gap-9 text-[0.98rem] md:flex" aria-label="Navigation principale">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="group relative text-encre/75 transition hover:text-laque">
                {l.label}
                <span className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-0 bg-or transition-transform duration-500 group-hover:scale-x-100" />
              </Link>
            ))}
          </nav>

          <div className="relative z-50 flex items-center gap-2">
            <Link href="/reserver" className={cn('btn-laque px-5 py-2.5 text-[0.95rem]', open && 'pointer-events-none opacity-0')}>
              Réserver
            </Link>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              className={cn('grid size-11 place-items-center rounded-full transition md:hidden', open ? 'text-lait' : 'text-laque')}
              aria-expanded={open}
              aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
            >
              <span className="relative block h-3 w-6">
                <span className={cn('absolute left-0 h-px w-6 bg-current transition-all duration-500', open ? 'top-1.5 rotate-45' : 'top-0')} />
                <span className={cn('absolute left-0 h-px bg-current transition-all duration-500', open ? 'top-1.5 w-6 -rotate-45' : 'top-3 w-4')} />
              </span>
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-30 flex flex-col bg-laque-deep px-6 pt-28 pb-[max(2rem,env(safe-area-inset-bottom))] text-lait md:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.65, ease }}
          >
            <nav className="flex flex-col" aria-label="Menu">
              {[{ href: '/', label: 'Accueil' }, ...LINKS].map((item, i) => (
                <motion.div
                  key={item.href}
                  initial={{ opacity: 0, y: 26 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.18 + i * 0.07, duration: 0.6, ease }}
                  className="border-b border-lait/10"
                >
                  <Link href={item.href} onClick={() => setOpen(false)} className="group flex items-center justify-between py-4">
                    <span className="font-display text-[2.6rem] leading-none" style={{ fontVariationSettings: "'opsz' 96", fontWeight: 500 }}>
                      {item.label}
                    </span>
                    <ArrowRight className="size-5 text-or opacity-60 transition group-active:translate-x-1" aria-hidden />
                  </Link>
                </motion.div>
              ))}
            </nav>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.6 }} className="mt-auto space-y-6">
              <Link href="/reserver" onClick={() => setOpen(false)} className="btn-lait w-full py-4 text-[1.05rem]">
                Prendre rendez-vous <ArrowRight className="fleche size-4" />
              </Link>
              <div className="flex items-center justify-between text-sm text-lait/60">
                {instagram ? (
                  <a href={instagram} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-lait">
                    <InstagramIcon className="size-4" /> Instagram
                  </a>
                ) : (
                  <span />
                )}
                <span className="flex items-center gap-2 text-or">
                  <Sparkle className="size-2.5" /> {brand}
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
