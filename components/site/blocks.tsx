import Link from 'next/link'
import { FINISHES, Visual } from '@/components/ui/visual'
import { Stars } from '@/components/ui/icons'
import type { GalleryItem, Testimonial } from '@/lib/types'
import { cn } from '@/lib/cn'

/** En-tête des pages intérieures. */
export function PageIntro({ title, children, className }: { title: string; children?: React.ReactNode; className?: string }) {
  return (
    <header className={cn('mx-auto max-w-7xl px-5 pt-32 pb-10 md:px-8 md:pt-40 md:pb-14', className)}>
      <h1 className="display-xl max-w-[16ch] text-laque">{title}</h1>
      {children && <div className="lead mt-6 max-w-[58ch] text-encre/75">{children}</div>}
    </header>
  )
}

/** Nuancier : les finitions de l'atelier, présentées comme sur un présentoir. */
export function Nuancier({ className }: { className?: string }) {
  const keys = Object.keys(FINISHES)
  return (
    <div className={cn('rounded-[2rem] bg-perle p-6 sm:p-8', className)}>
      <ul className="grid grid-cols-5 gap-x-3 gap-y-6 sm:gap-x-5">
        {keys.map((k, i) => (
          <li key={k} className="flex flex-col items-center gap-2 text-center">
            <Visual finish={k} nail className={cn('w-full max-w-14 shadow-lg', i % 2 ? 'aspect-[10/17]' : 'aspect-[10/16]')} />
            <span className="text-[0.7rem] leading-tight text-brume sm:text-xs">{FINISHES[k]}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Emplacement d'attente : trois capsules posées sur un présentoir. */
function TipDisplay({ finish, label }: { finish: string; label: string }) {
  return (
    <div className="flex aspect-[4/5] w-full items-center justify-center gap-[7%] bg-gradient-to-b from-perle to-voile" role="img" aria-label={label}>
      {[
        { h: 44, y: 8, r: -6 },
        { h: 56, y: -6, r: 0 },
        { h: 48, y: 4, r: 6 },
      ].map((tip, i) => (
        <div
          key={i}
          className="drop-shadow-[0_16px_18px_rgb(74_14_28/0.28)]"
          style={{ height: `${tip.h}%`, width: '19%', transform: `translateY(${tip.y}%) rotate(${tip.r}deg)` }}
        >
          <Visual finish={finish} nail className="h-full w-full" />
        </div>
      ))}
    </div>
  )
}

export function GalleryTile({ item, sizes, className }: { item: GalleryItem; sizes: string; className?: string }) {
  return (
    <figure className={cn('group', className)}>
      <div className="relative overflow-hidden rounded-[1.75rem]">
        {item.image_url ? (
          <Visual
            src={item.image_url}
            alt={item.caption ?? 'Réalisation'}
            sizes={sizes}
            className="aspect-[4/5] w-full transition duration-700 ease-[var(--ease-gel)] group-hover:scale-[1.03]"
          />
        ) : (
          <TipDisplay finish={item.finish} label={item.caption ?? 'Réalisation'} />
        )}
      </div>
      {item.caption && <figcaption className="mt-3 text-sm text-brume">{item.caption}</figcaption>}
    </figure>
  )
}

export function GalleryStrip({ items }: { items: GalleryItem[] }) {
  return (
    <div className="scroll-x -mx-5 flex scroll-px-5 gap-4 px-5 md:-mx-8 md:scroll-px-8 md:px-8">
      {items.map((item) => (
        <GalleryTile key={item.id} item={item} sizes="(min-width: 768px) 22vw, 64vw" className="w-[64vw] shrink-0 snap-start sm:w-[38vw] md:w-[22vw]" />
      ))}
      <div className="w-1 shrink-0" aria-hidden />
    </div>
  )
}

export function Testimonials({ items }: { items: Testimonial[] }) {
  return (
    <div className="scroll-x -mx-5 flex scroll-px-5 gap-4 px-5 md:-mx-8 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-8">
      {items.map((t) => (
        <figure key={t.id} className="flex w-[82vw] shrink-0 snap-start flex-col rounded-[1.75rem] bg-perle p-7 sm:w-[60vw] md:w-auto">
          <Stars rating={t.rating} className="size-4 text-cerise" />
          <blockquote className="mt-5 flex-1 font-display text-[1.25rem] leading-snug" style={{ fontWeight: 380 }}>
            « {t.text} »
          </blockquote>
          <figcaption className="mt-6 text-sm">
            <span className="font-semibold">{t.author}</span>
            {t.service && <span className="block text-brume">{t.service}</span>}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

export function CtaBand({ title, text, nextSlot }: { title: string; text: string; nextSlot?: string | null }) {
  return (
    <section className="px-3 pb-3 md:px-6 md:pb-6">
      <div className="relative overflow-hidden rounded-[2.25rem] bg-laque px-6 py-16 text-lait md:px-14 md:py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(50% 80% at 100% 0%, rgb(158 27 50 / 0.6), transparent 70%)' }}
        />
        <div className="relative grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
          <div>
            <h2 className="display-lg max-w-[18ch]">{title}</h2>
            <p className="lead mt-4 max-w-[48ch] text-lait/75">{text}</p>
            {nextSlot && <p className="mt-5 text-sm text-lait/70">Prochain créneau libre : {nextSlot}</p>}
          </div>
          <Link href="/reserver" className="btn-lait px-8 py-4 text-base">
            Prendre rendez-vous
          </Link>
        </div>
      </div>
    </section>
  )
}
