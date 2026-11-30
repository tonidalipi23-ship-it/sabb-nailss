'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'

/** Bouton de réservation toujours à portée de pouce sur mobile, une fois le premier écran passé. */
export function MobileCta() {
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)
  const hidden = pathname.startsWith('/reserver') || pathname.startsWith('/reservation')

  useEffect(() => {
    const onScroll = () => {
      const footer = document.querySelector('footer')
      const nearEnd = footer ? footer.getBoundingClientRect().top < window.innerHeight : false
      setVisible(window.scrollY > window.innerHeight * 0.8 && !nearEnd)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  return (
    <AnimatePresence>
      {visible && !hidden && (
        <motion.div
          className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden"
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: 'spring', damping: 28, stiffness: 260 }}
        >
          <Link href="/reserver" className="btn-laque w-full py-4 text-[1.05rem] shadow-[0_18px_40px_-14px_rgb(42_30_25/0.6)]">
            Prendre rendez-vous <ArrowRight className="fleche size-4" />
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
