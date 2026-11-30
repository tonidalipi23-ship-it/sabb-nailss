'use client'

import Image from 'next/image'
import { useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

type Photo = { id: string; src: string; alt: string }

// Formats alternés : la grille respire comme une page de magazine.
const RATIOS = ['aspect-[4/5]', 'aspect-[1/1]', 'aspect-[4/5.6]', 'aspect-[4/5]', 'aspect-[4/4.6]', 'aspect-[4/5.4]']

/** Réalisations en colonnes « magazine » ; la photo s'ouvre en grand quand on la touche. */
export function Gallery({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState<number | null>(null)
  const go = useCallback((dir: 1 | -1) => setOpen((i) => (i === null ? i : (i + dir + photos.length) % photos.length)), [photos.length])

  useEffect(() => {
    if (open === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = ''
      window.removeEventListener('keydown', onKey)
    }
  }, [open, go])

  return (
    <>
      <ul className="columns-2 gap-3 sm:gap-4 md:columns-3 md:gap-5">
        {photos.map((p, i) => (
          <motion.li
            key={p.id}
            className="mb-3 break-inside-avoid sm:mb-4 md:mb-5"
            initial={{ opacity: 0, y: 26 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '0px 0px -6% 0px' }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: (i % 3) * 0.08 }}
          >
            <button
              type="button"
              onClick={() => setOpen(i)}
              className={`group relative block w-full overflow-hidden rounded-[1.1rem] bg-voile md:rounded-[1.4rem] ${RATIOS[i % RATIOS.length]}`}
              aria-label={`Agrandir : ${p.alt}`}
            >
              <Image
                src={p.src}
                alt={p.alt}
                fill
                sizes="(min-width: 768px) 32vw, 48vw"
                quality={70}
                className="object-cover transition duration-[1.4s] ease-[var(--ease-gel)] group-hover:scale-[1.05]"
              />
              <span className="pointer-events-none absolute inset-x-0 bottom-0 hidden translate-y-2 bg-gradient-to-t from-encre/70 to-transparent px-4 pt-10 pb-4 text-left text-[0.92rem] text-lait opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100 md:block">
                {p.alt}
              </span>
            </button>
          </motion.li>
        ))}
      </ul>

      <AnimatePresence>
        {open !== null && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col bg-laque-deep/97"
            role="dialog"
            aria-modal="true"
            aria-label={photos[open].alt}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="flex items-center justify-between px-5 py-4 text-lait">
              <span className="legende text-lait/60 tabular-nums">
                {open + 1} / {photos.length}
              </span>
              <button type="button" onClick={() => setOpen(null)} className="grid size-11 place-items-center rounded-full bg-lait/10 transition hover:bg-lait/20" aria-label="Fermer">
                <X className="size-5" />
              </button>
            </div>
            <div className="relative flex-1">
              <AnimatePresence mode="wait">
                <motion.div
                  key={open}
                  className="absolute inset-0"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Image src={photos[open].src} alt={photos[open].alt} fill sizes="100vw" quality={85} className="object-contain" />
                </motion.div>
              </AnimatePresence>
              <button type="button" onClick={() => go(-1)} className="group absolute inset-y-0 left-0 flex w-1/3 items-center justify-start pl-4" aria-label="Photo précédente">
                <span className="hidden size-12 place-items-center rounded-full bg-lait/10 text-lait transition group-hover:bg-lait/20 md:grid">
                  <ChevronLeft className="size-5" />
                </span>
              </button>
              <button type="button" onClick={() => go(1)} className="group absolute inset-y-0 right-0 flex w-1/3 items-center justify-end pr-4" aria-label="Photo suivante">
                <span className="hidden size-12 place-items-center rounded-full bg-lait/10 text-lait transition group-hover:bg-lait/20 md:grid">
                  <ChevronRight className="size-5" />
                </span>
              </button>
            </div>
            <p className="legende px-5 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-[1.05rem] text-lait/80">{photos[open].alt}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
