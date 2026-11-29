'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { Visual } from '@/components/ui/visual'

// Cinq ongles disposés comme une main posée : auriculaire → pouce.
const NAILS = [
  { finish: 'french', left: 1, bottom: 12, w: 14, h: 39, rotate: -9 },
  { finish: 'chrome', left: 18.5, bottom: 22, w: 16.5, h: 51, rotate: -3.5 },
  { finish: 'cerise', left: 38, bottom: 28, w: 18, h: 57, rotate: 0 },
  { finish: 'marbre', left: 58.5, bottom: 21, w: 16.5, h: 51, rotate: 3.5 },
  { finish: 'oeil-de-chat', left: 79, bottom: 0, w: 19.5, h: 45, rotate: 15 },
]

const ease = [0.22, 1, 0.36, 1] as const

type Props = {
  title: string
  subtitle: string
  images: string[]
  nextSlot: string | null
  demoNotice?: boolean
}

export function Hero({ title, subtitle, images, nextSlot, demoNotice }: Props) {
  const reduce = useReducedMotion()

  return (
    <section className="relative overflow-hidden bg-laque text-lait">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(60% 55% at 72% 48%, rgb(158 27 50 / 0.55), transparent 70%), radial-gradient(40% 40% at 10% 100%, rgb(44 8 17 / 0.9), transparent 70%)',
        }}
      />
      <div
        className={`relative mx-auto grid min-h-[100svh] max-w-7xl items-center gap-6 px-5 pb-12 md:grid-cols-12 md:gap-10 md:px-8 ${demoNotice ? 'pt-28 md:pt-32' : 'pt-20 md:pt-24'}`}
      >
        <div className="order-2 md:order-1 md:col-span-6 lg:col-span-6">
          <motion.h1
            className="display-xl max-w-[13ch] text-balance"
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease }}
          >
            {title}
          </motion.h1>
          <motion.div
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
          >
            <p className="lead mt-6 max-w-[46ch] text-lait/75">{subtitle}</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href="/reserver" className="btn-lait px-8 py-4 text-base">
                Prendre rendez-vous
              </Link>
              <Link href="/prestations" className="link-underline text-[0.95rem] text-lait/85">
                Voir les prestations et tarifs
              </Link>
            </div>
            {nextSlot && (
              <p className="mt-7 flex items-center gap-2.5 text-sm text-lait/70">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#f3a3b2] opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-[#f3a3b2]" />
                </span>
                Prochain créneau libre : {nextSlot}
              </p>
            )}
          </motion.div>
        </div>

        <div className="order-1 md:order-2 md:col-span-6">
          <div className="relative mx-auto aspect-[10/8] w-full max-w-[34rem] md:aspect-square">
            {NAILS.map((n, i) => (
              <motion.div
                key={n.finish}
                className="absolute"
                style={{ left: `${n.left}%`, bottom: `${n.bottom}%`, width: `${n.w}%`, height: `${n.h}%`, rotate: n.rotate }}
                initial={reduce ? false : { opacity: 0, y: 70 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 1.1, delay: 0.15 + i * 0.09, ease }}
              >
                <div
                  className="sheen nail relative h-full w-full shadow-2xl"
                  style={{ ['--sheen-delay' as string]: `${1.2 + i * 0.08}s` }}
                >
                  <Visual
                    src={images[i]}
                    finish={n.finish}
                    alt=""
                    priority={i === 2}
                    sizes="(min-width: 768px) 12vw, 22vw"
                    className="h-full w-full"
                  />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
