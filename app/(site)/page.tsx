import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { InstagramIcon } from '@/components/ui/icons'
import { Gallery } from '@/components/site/gallery'
import { Reveal } from '@/components/site/reveal'
import { Sparkle } from '@/components/site/sparkle'
import { Price } from '@/components/site/price'
import { getCatalog, getGallery, getNextSlot, getSettings } from '@/lib/data'
import { capitalize, formatDate, instagramUrl } from '@/lib/format'
import { shortPrice } from '@/lib/rules'
import { env } from '@/lib/env'
import type { Service } from '@/lib/types'

export const revalidate = 60

// « Pose complète XS-S-M » → « XS-S-M » dans la carte « Poses complètes ».
const rowLabel = (name: string) => name.replace(/^(pose complète|remplissage)\s+/i, '')

export default async function HomePage() {
  const [s, { categories, services }, gallery, next] = await Promise.all([getSettings(), getCatalog(), getGallery(), getNextSlot()])
  const price = (c: number) => shortPrice(c, s.currency, s.locale)
  const ig = instagramUrl(s.instagram_handle)
  const nextLabel = next ? capitalize(formatDate(next, s.timezone, 'full', s.locale)) : null
  const photos = gallery.filter((g) => g.image_url)
  const heroImage = s.hero_images?.[0] ?? photos[0]?.image_url ?? null
  const secondImage = s.hero_images?.[1] ?? photos.find((p) => p.image_url !== heroImage)?.image_url ?? null

  // Une carte par catégorie, illustrée par la photo de sa première prestation.
  const groups = categories
    .map((c) => {
      const list = services.filter((x) => x.category_id === c.id)
      const notes = new Set(list.map((x) => x.description ?? ''))
      return { ...c, list, note: notes.size === 1 ? [...notes][0] : '', image: list.find((x) => x.image_url)?.image_url ?? null }
    })
    .filter((g) => g.list.length > 0)
  const from = services.length ? Math.min(...services.map((x) => x.price_cents)) : null

  const serviceNames = new Set(services.map((x) => x.name.toLowerCase()))
  const extras = new Map<string, number>()
  for (const sv of services)
    for (const o of sv.service_options ?? [])
      if (o.price_cents > 0 && !serviceNames.has(o.name.toLowerCase()) && !extras.has(o.name)) extras.set(o.name, o.price_cents)

  const lateMin = s.late_policy?.match(/(\d+)\s*min/i)?.[1]
  const cashOnly = /esp[eè]ces/i.test(s.payment_methods ?? '')
  const twint = s.payment_methods?.match(/twint.*$/i)?.[0]
  const keyRules = [
    lateMin && { big: `${lateMin} min`, small: 'de retard et le rendez-vous est annulé' },
    { big: `${s.cancellation_deadline_hours} h`, small: 'à l’avance au minimum pour annuler' },
    { big: '3 photos', small: 'd’inspiration, au plus tard la veille' },
    s.payment_methods && (cashOnly ? { big: 'Espèces', small: twint ? `uniquement · ${twint}` : 'uniquement' } : { big: 'Paiement', small: s.payment_methods }),
  ].filter(Boolean) as { big: string; small: string }[]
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

      {/* ───────────── Premier écran ───────────── */}
      <section className="relative overflow-hidden">
        {/* aplat nude, à droite, derrière l'arche */}
        <div aria-hidden className="absolute top-0 right-0 hidden h-[88%] w-[38%] rounded-bl-[10rem] bg-rose/55 lg:block" />
        <div className="relative mx-auto grid max-w-[78rem] gap-12 px-5 pt-6 pb-20 md:px-10 md:pt-10 lg:grid-cols-12 lg:items-center lg:gap-6 lg:pb-16">
          <div className="lg:col-span-7">
            <p className="legende monte flex items-center gap-2.5 text-[1.05rem] text-brume" style={{ animationDelay: '0.05s' }}>
              <Sparkle className="size-3 text-or" /> {s.brand_tagline}, sur rendez-vous
            </p>
            <h1 className="display-xl monte mt-6 max-w-[9.5ch] text-laque" style={{ animationDelay: '0.12s' }}>
              {s.hero_title}
            </h1>
            {s.hero_subtitle && (
              <p className="monte mt-7 max-w-[36ch] text-[1.15rem] leading-relaxed text-encre/75" style={{ animationDelay: '0.24s' }}>
                {s.hero_subtitle}
              </p>
            )}
            <div className="monte mt-9 flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-7" style={{ animationDelay: '0.34s' }}>
              <Link href="/reserver" className="btn-laque px-8 py-4 text-[1.05rem]">
                Prendre rendez-vous <ArrowRight className="fleche size-4" />
              </Link>
              <Link href="/#prestations" className="group inline-flex items-center justify-center gap-2 py-2 text-[1.02rem] text-laque">
                <span className="link-underline">Voir les prestations</span>
                {from !== null && <span className="text-[0.95rem] text-brume">dès {price(from)}</span>}
              </Link>
            </div>
            {nextLabel && (
              <p className="monte mt-9 flex items-center gap-3 border-t border-nude pt-6 text-[0.98rem] text-encre/75" style={{ animationDelay: '0.44s' }}>
                <span aria-hidden className="relative flex size-2.5 shrink-0">
                  <span className="absolute inset-0 animate-ping rounded-full bg-succes/40" />
                  <span className="relative size-2.5 rounded-full bg-succes" />
                </span>
                <span>
                  Prochain horaire libre : <strong className="font-medium text-encre">{nextLabel}</strong>
                </span>
              </p>
            )}
          </div>

          {heroImage && (
            <div className="relative mx-auto w-full max-w-[26rem] lg:col-span-5 lg:max-w-none">
              {/* filet doré décalé, en arche */}
              <div aria-hidden className="absolute -top-4 -left-4 h-full w-[84%] rounded-t-full border border-or/45" />
              <div className="devoile relative aspect-[4/5.4] w-[84%] overflow-hidden rounded-b-[1.75rem] shadow-[var(--shadow-flottant)]">
                <div className="absolute inset-0 overflow-hidden rounded-t-full bg-voile">
                  <Image
                    src={heroImage}
                    alt={`Pose réalisée par ${s.brand_name}`}
                    fill
                    priority
                    sizes="(min-width: 1024px) 34vw, 22rem"
                    quality={85}
                    className="object-cover"
                    style={{ objectPosition: 'center 55%' }}
                  />
                </div>
              </div>
              {secondImage && (
                <div className="monte absolute right-0 bottom-[-7%] aspect-[4/5] w-[42%] overflow-hidden rounded-[1.25rem] border-[7px] border-lait shadow-[var(--shadow-flottant)]" style={{ animationDelay: '0.7s' }}>
                  <Image src={secondImage} alt={`Autre pose ${s.brand_name}`} fill sizes="(min-width: 1024px) 16vw, 11rem" quality={80} className="object-cover" style={{ objectPosition: 'center 70%' }} />
                </div>
              )}
              {/* sceau : monogramme et texte circulaire */}
              <Link
                href="/reserver"
                aria-label="Réserver en ligne"
                className="monte group absolute top-[38%] right-[2%] grid size-[6.5rem] place-items-center rounded-full bg-laque text-lait shadow-xl transition duration-500 hover:scale-105 lg:right-[-3%] lg:size-[7.5rem]"
                style={{ animationDelay: '0.9s' }}
              >
                <svg viewBox="0 0 100 100" className="spin-slow absolute inset-0 size-full" aria-hidden>
                  <defs>
                    <path id="sceau" d="M50 50 m-38 0 a38 38 0 1 1 76 0 a38 38 0 1 1 -76 0" />
                  </defs>
                  <text style={{ fontFamily: 'var(--font-sans)', fontWeight: 500, fontSize: '8px' }} className="fill-lait/85">
                    <textPath href="#sceau" textLength="236" lengthAdjust="spacing">
                      RÉSERVER EN LIGNE ✦ RÉSERVER EN LIGNE ✦
                    </textPath>
                  </text>
                </svg>
                <span className="relative font-display text-[2rem] italic leading-none text-or transition duration-500 group-hover:opacity-0" style={{ fontVariationSettings: "'opsz' 96" }}>
                  S
                </span>
                <ArrowUpRight className="absolute size-6 opacity-0 transition duration-500 group-hover:opacity-100" />
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* ───────────── Prestations ───────────── */}
      <section id="prestations" className="mx-auto max-w-[78rem] scroll-mt-24 px-5 pt-16 pb-20 md:px-10 md:pt-24 md:pb-32">
        <Reveal className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <h2 className="display-lg text-laque">Prestations</h2>
          <p className="legende max-w-[30ch] text-[1.1rem] text-brume md:text-right">Touchez un tarif pour réserver directement ce soin.</p>
        </Reveal>

        <div className="mt-12 grid gap-6 md:mt-16 lg:grid-cols-3 lg:gap-7">
          {groups.map((g, gi) => (
            <Reveal key={g.id} delay={gi * 0.08}>
              <article className="group flex h-full flex-col overflow-hidden md:flex-row lg:flex-col rounded-[1.5rem] bg-perle ring-1 ring-nude/80 transition duration-700 ease-[var(--ease-gel)] hover:-translate-y-1 hover:shadow-[var(--shadow-flottant)] hover:ring-or/40">
                {g.image && (
                  <div className="relative aspect-[16/11] overflow-hidden bg-voile md:aspect-auto md:w-[40%] md:shrink-0 lg:aspect-[16/11] lg:w-auto">
                    <Image src={g.image} alt="" fill sizes="(min-width: 1024px) 30vw, (min-width: 768px) 40vw, 100vw" quality={75} className="object-cover transition duration-[1.4s] ease-[var(--ease-gel)] group-hover:scale-[1.06]" style={{ objectPosition: 'center 60%' }} />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6 sm:p-7">
                  <h3 className="font-display text-[1.75rem] leading-tight text-laque" style={{ fontVariationSettings: "'opsz' 48", fontWeight: 500 }}>
                    {g.name}
                  </h3>
                  {g.note && <p className="legende mt-1 text-brume">{g.note}</p>}
                  <ul className="mt-5 flex-1">
                    {g.list.map((sv: Service) => (
                      <li key={sv.id}>
                        <Link
                          href={`/reserver?prestation=${sv.slug}`}
                          className="group/ligne flex items-baseline gap-3 border-t border-nude py-3.5"
                          aria-label={`${sv.name}, ${price(sv.price_cents)} : réserver`}
                        >
                          <span className="text-[1.02rem] text-encre/85 transition duration-300 group-hover/ligne:translate-x-1 group-hover/ligne:text-laque">{rowLabel(sv.name)}</span>
                          <span aria-hidden className="mx-1 min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-brume/35 transition duration-300 group-hover/ligne:border-or" />
                          <Price
                            value={price(sv.price_cents)}
                            className="font-display text-[1.4rem] leading-none tabular-nums text-laque [font-variation-settings:'opsz'_18] font-semibold"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        {(extras.size > 0 || notes.length > 0) && (
          <Reveal className="mt-10 grid gap-8 border-t border-nude pt-8 md:grid-cols-12">
            {extras.size > 0 && (
              <div className="md:col-span-5">
                <p className="legende text-[1.05rem] text-brume">Suppléments</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {[...extras].map(([name, cents]) => (
                    <li key={name} className="rounded-full border border-nude bg-perle px-4 py-2 text-[0.95rem] text-laque">
                      {name} <span className="ml-1 font-medium">+ {price(cents)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {notes.length > 0 && (
              <ul className="space-y-2.5 text-[0.98rem] text-encre/70 md:col-span-7">
                {notes.map((n) => (
                  <li key={n} className="flex gap-3">
                    <Sparkle className="mt-2 size-2.5 shrink-0 text-or" />
                    {n}
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        )}
      </section>

      {/* ───────────── À savoir : bandeau sombre ───────────── */}
      <section id="infos" className="scroll-mt-20 bg-laque-deep text-lait">
        <div className="mx-auto max-w-[78rem] px-5 py-20 md:px-10 md:py-28">
          <Reveal className="flex items-end justify-between gap-6">
            <h2 className="display-lg">À savoir</h2>
            <Sparkle className="mb-3 size-5 text-or" />
          </Reveal>
          <ul className="mt-12 grid grid-cols-2 border-t border-lait/12 lg:grid-cols-4">
            {keyRules.map((r, i) => (
              <li
                key={r.big}
                className={`border-b border-lait/12 py-8 pr-4 md:py-10 lg:border-b-0 ${i % 2 === 1 ? 'border-l pl-5 md:pl-8' : ''} ${i > 0 ? 'lg:border-l lg:pl-8' : ''} md:pr-8`}
              >
                <Reveal delay={i * 0.08}>
                  <p className="font-display text-[clamp(2.2rem,6vw,3.6rem)] leading-none text-lait" style={{ fontVariationSettings: "'opsz' 30", fontWeight: 500 }}>
                    {r.big}
                  </p>
                  <p className="mt-3 max-w-[18ch] text-[0.98rem] leading-snug text-lait/65">{r.small}</p>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ───────────── Réalisations ───────────── */}
      {photos.length > 0 && (
        <section id="realisations" className="mx-auto max-w-[78rem] scroll-mt-24 px-5 py-20 md:px-10 md:py-32">
          <Reveal className="mb-10 flex flex-col gap-4 md:mb-14 md:flex-row md:items-end md:justify-between">
            <h2 className="display-lg text-laque">Réalisations</h2>
            {ig && (
              <a href={ig} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-[1rem] text-encre/75 transition hover:text-laque">
                <InstagramIcon className="size-4" /> <span className="link-underline">Toutes ses poses sur Instagram</span>
              </a>
            )}
          </Reveal>
          <Gallery photos={photos.map((g) => ({ id: g.id, src: g.image_url!, alt: g.caption ?? `Réalisation ${s.brand_name}` }))} />
        </section>
      )}

      {/* ───────────── Appel final ───────────── */}
      <section className="px-3 pb-3 md:px-6 md:pb-6">
        <div className="relative mx-auto max-w-[78rem] overflow-hidden rounded-[2rem] bg-rose/70">
          <div className="grid items-center gap-10 px-6 py-14 md:grid-cols-12 md:px-14 md:py-20">
            <Reveal className="md:col-span-7">
              <h2 className="display-lg max-w-[13ch] text-laque">Votre prochaine pose commence ici.</h2>
              <Link href="/reserver" className="btn-laque mt-9 px-8 py-4 text-[1.05rem]">
                Prendre rendez-vous <ArrowRight className="fleche size-4" />
              </Link>
            </Reveal>
            {photos[2]?.image_url && (
              <Reveal className="hidden md:col-span-4 md:col-start-9 md:block" delay={0.1}>
                <div className="relative aspect-[4/5] overflow-hidden rounded-b-[1.5rem]">
                  <div className="absolute inset-0 overflow-hidden rounded-t-full">
                    <Image src={photos[2].image_url} alt="" fill sizes="25vw" quality={75} className="object-cover" />
                  </div>
                </div>
              </Reveal>
            )}
          </div>
        </div>
      </section>
    </>
  )
}
