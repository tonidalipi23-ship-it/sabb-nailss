'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

/** Bouton de réservation toujours à portée de pouce sur mobile. */
export function MobileCta() {
  const pathname = usePathname()
  const [visible, setVisible] = useState(false)
  const hidden = pathname.startsWith('/reserver') || pathname.startsWith('/reservation')

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight * 0.6)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])

  return (
    <AnimatePresence>
      {visible && !hidden && (
        <motion.div
          className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden"
          initial={{ y: 90 }}
          animate={{ y: 0 }}
          exit={{ y: 90 }}
          transition={{ type: 'spring', damping: 26, stiffness: 260 }}
        >
          <Link href="/reserver" className="btn-laque w-full py-4 text-base shadow-[0_12px_32px_-8px_rgb(74_14_28/0.55)]">
            Prendre rendez-vous
          </Link>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
