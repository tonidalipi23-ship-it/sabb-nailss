'use client'

import Image from 'next/image'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'

type Photo = { id: string; src: string; alt: string }

/** Réalisations : défilement au doigt, et la photo s'ouvre en grand quand on la touche. */
export function Gallery({ photos }: { photos: Photo[] }) {
  const rail = useRef<HTMLUListElement>(null)
  const [open, setOpen] = useState<number | null>(null)

  const scroll = (dir: 1 | -1) => rail.current?.scrollBy({ left: dir * rail.current.clientWidth * 0.8, behavior: 'smooth' })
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
      <div className="relative">
        <ul ref={rail} className="scroll-x -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3 px-5 md:-mx-8 md:scroll-px-8 md:px-8">
          {photos.map((p, i) => (
            <li key={p.id} className="w-[72%] shrink-0 snap-start sm:w-[42%] lg:w-[30%]">
              <button
                type="button"
                onClick={() => setOpen(i)}
                className="relative block aspect-[4/5] w-full overflow-hidden rounded-2xl bg-voile"
                aria-label={`Agrandir : ${p.alt}`}
              >
                <Image src={p.src} alt={p.alt} fill sizes="(min-width: 1024px) 30vw, (min-width: 640px) 42vw, 72vw" quality={70} className="object-cover transition duration-500 hover:scale-[1.03]" />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-4 hidden justify-end gap-2 md:flex">
          <button type="button" onClick={() => scroll(-1)} className="grid size-11 place-items-center rounded-full border border-nude bg-perle hover:border-laque" aria-label="Photos précédentes">
            <ChevronLeft className="size-5" />
          </button>
          <button type="button" onClick={() => scroll(1)} className="grid size-11 place-items-center rounded-full border border-nude bg-perle hover:border-laque" aria-label="Photos suivantes">
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open !== null && (
          <motion.div
            className="fixed inset-0 z-50 flex flex-col bg-encre/95"
            role="dialog"
            aria-modal="true"
            aria-label={photos[open].alt}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center justify-between px-4 py-3 text-lait">
              <span className="text-sm text-lait/70 tabular-nums">
                {open + 1} / {photos.length}
              </span>
              <button type="button" onClick={() => setOpen(null)} className="grid size-11 place-items-center rounded-full bg-lait/10" aria-label="Fermer">
                <X className="size-6" />
              </button>
            </div>
            <div className="relative flex-1">
              <Image src={photos[open].src} alt={photos[open].alt} fill sizes="100vw" quality={85} className="object-contain" />
              <button type="button" onClick={() => go(-1)} className="absolute inset-y-0 left-0 w-1/3" aria-label="Photo précédente" />
              <button type="button" onClick={() => go(1)} className="absolute inset-y-0 right-0 w-1/3" aria-label="Photo suivante" />
            </div>
            <p className="px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-center text-sm text-lait/80">{photos[open].alt}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
