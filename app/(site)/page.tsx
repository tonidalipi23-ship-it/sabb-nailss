import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { InstagramIcon } from '@/components/ui/icons'
import { Gallery } from '@/components/site/gallery'
import { getCatalog, getGallery, getNextSlot, getSettings } from '@/lib/data'
import { capitalize, formatDate, instagramUrl } from '@/lib/format'
import { shortPrice } from '@/lib/rules'
import { env } from '@/lib/env'
import { cn } from '@/lib/cn'
import type { Service } from '@/lib/types'

export const revalidate = 60

// « Pose complète XS-S-M » → ligne « Pose complète », colonne « XS-S-M ».
const SIZE = /\s+([XSML]{1,3}(?:-[XSML]{1,3})*)$/

function priceGrid(services: Service[]) {
  const rows = new Map<string, Map<string, Service>>()
  const sizes: string[] = []
  const others: Service[] = []
  for (const sv of services) {
    const m = sv.name.match(SIZE)
    if (!m) {
      others.push(sv)
      continue
    }
    const base = sv.name.slice(0, m.index).trim()
    if (!sizes.includes(m[1])) sizes.push(m[1])
    if (!rows.has(base)) rows.set(base, new Map())
    rows.get(base)!.set(m[1], sv)
  }
  return { sizes, rows: [...rows], others }
}

export default async function HomePage() {
  const [s, { services }, gallery, next] = await Promise.all([getSettings(), getCatalog(), getGallery(), getNextSlot()])
  const price = (c: number) => shortPrice(c, s.currency, s.locale)
  const ig = instagramUrl(s.instagram_handle)
  const nextLabel = next ? capitalize(formatDate(next, s.timezone, 'full', s.locale)) : null
  const photos = gallery.filter((g) => g.image_url)
  const heroImage = s.hero_images?.[0] ?? photos[0]?.image_url ?? null
  const secondImage = s.hero_images?.[1] ?? photos.find((p) => p.image_url !== heroImage)?.image_url ?? null
  const { sizes, rows, others } = priceGrid(services)

  // Suppléments (nail art, ongles cassés…) : options qui ne sont pas déjà une prestation.
  const serviceNames = new Set(services.map((x) => x.name.toLowerCase()))
  const extras = new Map<string, number>()
  for (const sv of services)
    for (const o of sv.service_options ?? [])
      if (o.price_cents > 0 && !serviceNames.has(o.name.toLowerCase()) && !extras.has(o.name)) extras.set(o.name, o.price_cents)

  // Les règles importantes, en gros.
  const lateMin = s.late_policy?.match(/(\d+)\s*min/i)?.[1]
  const cashOnly = /esp[eè]ces/i.test(s.payment_methods ?? '')
  const twint = s.payment_methods?.match(/twint.*$/i)?.[0]
  const keyRules = [
    lateMin && { big: `${lateMin} min`, small: 'de retard = rendez-vous annulé' },
    { big: `${s.cancellation_deadline_hours} h`, small: 'à l’avance minimum pour annuler' },
    { big: '3 photos', small: 'd’inspiration, au plus tard la veille' },
    s.payment_methods && (cashOnly ? { big: 'Espèces', small: twint ?? 'uniquement', strong: true } : { big: 'Paiement', small: s.payment_methods, strong: true }),
  ].filter(Boolean) as { big: string; small: string; strong?: boolean }[]
  const notes = (s.booking_terms ?? '')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l && !/inspiration/i.test(l))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NailSalon',
    name: s.brand_name,
    description: s.seo_description,
    url: env.siteUrl,
    sameAs: ig ? [ig] : undefined,
    priceRange: '$',
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      {/* Ouverture : titre, bouton, et ses poses en arche avec le sceau « Réserver » */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pt-8 pb-14 md:grid-cols-12 md:gap-8 md:px-8 md:pt-16 md:pb-24">
        <div className="md:col-span-6">
          <p className="flex items-center gap-2 text-[0.95rem] text-brume">
            <span aria-hidden className="text-or">✦</span> {s.brand_tagline}, sur rendez-vous
          </p>
          <h1 className="display-xl mt-4 max-w-[13ch] text-laque">{s.hero_title}</h1>
          {s.hero_subtitle && <p className="lead mt-5 max-w-[34ch] text-encre/75">{s.hero_subtitle}</p>}
          <Link href="/reserver" className="btn-laque mt-8 w-full px-9 py-4 text-base shadow-[0_18px_36px_-18px_rgb(69_51_44/0.7)] sm:w-auto">
            Prendre rendez-vous
          </Link>
          {nextLabel && (
            <p className="mt-4 flex items-center gap-2 text-[0.95rem] text-encre/75">
              <span aria-hidden className="relative flex size-2.5">
                <span className="absolute inset-0 animate-ping rounded-full bg-succes/50" />
                <span className="relative size-2.5 rounded-full bg-succes" />
              </span>
              Prochain créneau : <strong className="font-semibold text-encre">{nextLabel}</strong>
            </p>
          )}
        </div>

        {heroImage && (
          <div className="relative mx-auto w-full max-w-md md:col-span-6 md:max-w-none md:pl-10">
            <div aria-hidden className="absolute -top-6 -right-4 h-[85%] w-[75%] rounded-t-full bg-rose/60 md:-right-2" />
            {/* Deux niveaux : le cadre arrondit le bas, l'arche arrondit le haut. */}
            <div className="relative aspect-[3/4] w-[78%] overflow-hidden rounded-[1.75rem] shadow-[0_40px_70px_-40px_rgb(69_51_44/0.6)]">
              <div className="absolute inset-0 overflow-hidden rounded-t-full bg-voile">
                <Image src={heroImage} alt={`Pose réalisée par ${s.brand_name}`} fill priority sizes="(min-width: 768px) 38vw, 78vw" quality={85} className="object-cover" style={{ objectPosition: 'center 55%' }} />
              </div>
            </div>
            {secondImage && (
              <div className="absolute right-0 bottom-[-8%] aspect-square w-[46%] overflow-hidden rounded-[1.5rem] border-[6px] border-lait bg-voile shadow-[0_30px_50px_-30px_rgb(69_51_44/0.7)]">
                <Image src={secondImage} alt={`Autre pose ${s.brand_name}`} fill sizes="(min-width: 768px) 22vw, 46vw" quality={80} className="object-cover" style={{ objectPosition: 'center 70%' }} />
              </div>
            )}
            <Link
              href="/reserver"
              aria-label="Réserver en ligne"
              className="absolute top-[52%] right-[30%] grid size-24 -translate-y-1/2 translate-x-1/2 place-items-center rounded-full bg-laque text-lait shadow-xl transition hover:scale-105 md:size-28"
            >
              <svg viewBox="0 0 100 100" className="spin-slow absolute inset-0 size-full" aria-hidden>
                <defs>
                  <path id="sceau" d="M50 50 m-37 0 a37 37 0 1 1 74 0 a37 37 0 1 1 -74 0" />
                </defs>
                <text className="fill-lait text-[9.6px] tracking-[0.18em]" style={{ fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
                  <textPath href="#sceau">RÉSERVER EN LIGNE ✦ {s.brand_name.toUpperCase()} ✦</textPath>
                </text>
              </svg>
              <ArrowUpRight className="size-6" />
            </Link>
          </div>
        )}
      </section>

      {/* Tarifs */}
      <section id="tarifs" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-14 md:px-8 md:pt-20">
        <div className="relative mx-auto max-w-3xl rounded-[1.5rem] bg-perle px-4 pt-12 pb-7 shadow-[0_28px_60px_-42px_rgb(69_51_44/0.55)] ring-1 ring-nude/80 sm:px-10">
          <span aria-hidden className="vichy absolute -top-3.5 left-1/2 h-7 w-36 -translate-x-1/2 -rotate-2 rounded-[2px] shadow-sm" />
          <h2 className="display-lg text-center text-laque">Tarifs</h2>

          {rows.length > 0 && (
            <table className="mt-8 w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-laque/60">
                  <th scope="col" className="pb-2 font-normal">
                    <span className="sr-only">Prestation</span>
                  </th>
                  {sizes.map((z) => (
                    <th key={z} scope="col" className="pb-2 text-center text-sm font-semibold text-brume">
                      {z}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([base, bySize]) => (
                  <tr key={base} className="border-b border-nude">
                    <th scope="row" className="py-4 pr-2 font-display text-[1.08rem] leading-tight font-semibold text-laque sm:text-[1.2rem]">
                      {base}
                    </th>
                    {sizes.map((z) => {
                      const sv = bySize.get(z)
                      return (
                        <td key={z} className="py-2 text-center">
                          {sv ? (
                            <Link
                              href={`/reserver?prestation=${sv.slug}`}
                              className="inline-block min-w-[3.6rem] rounded-xl px-2 py-2 font-display text-[1.25rem] font-semibold tabular-nums transition hover:bg-voile sm:text-[1.4rem]"
                              aria-label={`${sv.name}, ${price(sv.price_cents)} : réserver`}
                            >
                              {price(sv.price_cents)}
                            </Link>
                          ) : (
                            <span className="text-brume">–</span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {others.length > 0 && (
            <ul className="mt-2">
              {others.map((sv) => (
                <li key={sv.id}>
                  <Link href={`/reserver?prestation=${sv.slug}`} className="flex items-baseline gap-3 border-b border-nude py-4 transition hover:text-laque">
                    <span className="font-display text-[1.08rem] font-semibold text-laque sm:text-[1.2rem]">{sv.name}</span>
                    <span className="flex-1" />
                    <span className="font-display text-[1.25rem] font-semibold tabular-nums sm:text-[1.4rem]">{price(sv.price_cents)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {extras.size > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span className="mr-1 text-sm font-semibold text-brume">Suppléments</span>
              {[...extras].map(([name, cents]) => (
                <span key={name} className="rounded-full bg-voile px-3.5 py-1.5 text-[0.92rem] text-laque">
                  {name} <strong className="font-semibold">+ {price(cents)}</strong>
                </span>
              ))}
            </div>
          )}

          {notes.length > 0 && (
            <ul className="mt-6 space-y-1.5 text-[0.9rem] text-encre/70">
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}

          <Link href="/reserver" className="btn-laque mt-8 w-full py-4 text-base">
            Choisir ma prestation
          </Link>
        </div>
      </section>

      {/* À savoir, en gros */}
      <section id="infos" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-16 md:px-8 md:pt-24">
        <h2 className="display-lg text-laque">À savoir</h2>
        <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
          {keyRules.map((r) => (
            <li key={r.big} className={cn('rounded-[1.25rem] p-4 sm:p-5', r.strong ? 'bg-laque text-lait' : 'bg-voile')}>
              <p className={cn('font-display text-[1.75rem] leading-none font-semibold sm:text-[2.1rem]', !r.strong && 'text-laque')}>{r.big}</p>
              <p className={cn('mt-2 text-[0.92rem] leading-snug', r.strong ? 'text-lait/85' : 'text-encre/75')}>{r.small}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Réalisations */}
      {photos.length > 0 && (
        <section id="realisations" className="mx-auto max-w-6xl scroll-mt-24 overflow-hidden px-5 pt-16 md:px-8 md:pt-24">
          <div className="mb-6 flex items-end justify-between gap-4">
            <h2 className="display-lg text-laque">Réalisations</h2>
            {ig && (
              <a href={ig} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-[0.95rem] text-encre/75 hover:text-laque">
                <InstagramIcon className="size-4" /> Instagram
              </a>
            )}
          </div>
          <Gallery photos={photos.map((g) => ({ id: g.id, src: g.image_url!, alt: g.caption ?? `Réalisation ${s.brand_name}` }))} />
        </section>
      )}

      {/* Dernier appel */}
      <section className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        <div className="rounded-[1.75rem] bg-laque px-6 py-10 text-center text-lait sm:px-10 md:py-14">
          <p className="display-md mx-auto max-w-[18ch]">Prête pour vos prochains ongles ?</p>
          <Link href="/reserver" className="btn-lait mt-7 w-full px-8 py-4 text-base sm:w-auto">
            Prendre rendez-vous
          </Link>
        </div>
      </section>
    </>
  )
}
