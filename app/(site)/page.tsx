import Image from 'next/image'
import Link from 'next/link'
import { Banknote } from 'lucide-react'
import { InstagramIcon } from '@/components/ui/icons'
import { Visual } from '@/components/ui/visual'
import { getCatalog, getGallery, getNextSlot, getSettings } from '@/lib/data'
import { capitalize, formatDate, instagramUrl } from '@/lib/format'
import { houseRules, shortPrice } from '@/lib/rules'
import { env } from '@/lib/env'
import { cn } from '@/lib/cn'
import type { Service } from '@/lib/types'

export const revalidate = 60

// « Pose complète XS-S-M » s'affiche « XS-S-M » sous le titre « Poses complètes ».
const shortName = (name: string) => name.replace(/^(pose complète|remplissage)\s+/i, '')

export default async function HomePage() {
  const [s, { categories, services }, gallery, next] = await Promise.all([getSettings(), getCatalog(), getGallery(), getNextSlot()])
  const price = (c: number) => shortPrice(c, s.currency, s.locale)
  const ig = instagramUrl(s.instagram_handle)
  const { rules, payment } = houseRules(s)
  const nextLabel = next ? capitalize(formatDate(next, s.timezone, 'full', s.locale)) : null
  const photos = gallery.filter((g) => g.image_url)
  const heroImage = s.hero_images?.[0] ?? photos[0]?.image_url ?? null

  const groups = categories
    .map((c) => {
      const list = services.filter((x) => x.category_id === c.id)
      const notes = new Set(list.map((x) => x.description ?? ''))
      // Une note commune à toute la catégorie s'affiche une seule fois.
      const shared = notes.size === 1 ? [...notes][0] : ''
      return { ...c, list, shared }
    })
    .filter((g) => g.list.length > 0)

  const serviceNames = new Set(services.map((x) => x.name.toLowerCase()))
  const extras = new Map<string, number>()
  for (const sv of services) {
    for (const o of sv.service_options ?? []) {
      if (o.price_cents > 0 && !serviceNames.has(o.name.toLowerCase()) && !extras.has(o.name)) extras.set(o.name, o.price_cents)
    }
  }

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

      {/* Réserver */}
      <section className="mx-auto grid max-w-6xl gap-10 px-5 pt-10 pb-16 md:grid-cols-12 md:items-center md:px-8 md:pt-16 md:pb-24">
        <div className="md:col-span-6">
          <p className="text-brume">{s.brand_tagline}, sur rendez-vous uniquement.</p>
          <h1 className="display-xl mt-4 max-w-[11ch] text-laque">{s.hero_title}</h1>
          {s.hero_subtitle && <p className="lead mt-5 max-w-[38ch] text-encre/80">{s.hero_subtitle}</p>}
          <Link href="/reserver" className="btn-laque mt-8 w-full px-8 py-4 text-base sm:w-auto">
            Prendre rendez-vous
          </Link>
          {nextLabel && (
            <p className="mt-4 text-sm text-brume">
              Prochain créneau libre : <span className="font-semibold text-encre">{nextLabel}</span>
            </p>
          )}
        </div>
        {heroImage && (
          <div className="md:col-span-5 md:col-start-8">
            <Visual
              src={heroImage}
              alt={`Pose réalisée par ${s.brand_name}`}
              priority
              position="center 55%"
              sizes="(min-width: 768px) 40vw, 100vw"
              className="aspect-[5/4] w-full rounded-[1.75rem] md:aspect-[4/5]"
            />
          </div>
        )}
      </section>

      {/* Tarifs + à savoir */}
      <section className="mx-auto grid max-w-6xl gap-14 px-5 md:grid-cols-12 md:gap-10 md:px-8">
        <div id="tarifs" className="scroll-mt-24 md:col-span-7">
          <div className="relative rounded-[1.25rem] bg-perle px-6 pt-12 pb-8 shadow-[0_28px_60px_-42px_rgb(78_69_57/0.55)] ring-1 ring-nude/80 sm:px-10">
            <span aria-hidden className="vichy absolute -top-3.5 left-1/2 h-7 w-36 -translate-x-1/2 -rotate-2 rounded-[2px] shadow-sm" />
            <h2 className="display-lg text-laque">Tarifs</h2>

            {groups.map((g) => (
              <div key={g.id} className="mt-8">
                <h3 className="border-b border-laque/60 pb-2 font-display text-[1.15rem] font-semibold text-laque">{g.name}</h3>
                {g.shared && <p className="mt-2 text-sm text-brume">{g.shared}</p>}
                <ul>
                  {g.list.map((sv: Service) => (
                    <li key={sv.id}>
                      <Link
                        href={`/reserver?prestation=${sv.slug}`}
                        className="group flex items-baseline gap-3 border-b border-nude py-3 transition hover:text-laque"
                      >
                        <span className="font-display text-[1.08rem] italic">{shortName(sv.name)}</span>
                        {!g.shared && sv.description && <span className="hidden text-sm text-brume sm:inline">{sv.description}</span>}
                        <span className="flex-1" />
                        <span className="font-display text-[1.1rem] font-semibold tabular-nums">{price(sv.price_cents)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            {extras.size > 0 && (
              <div className="mt-8">
                <h3 className="border-b border-laque/60 pb-2 font-display text-[1.15rem] font-semibold text-laque">Suppléments</h3>
                <ul>
                  {[...extras].map(([name, cents]) => (
                    <li key={name} className="flex items-baseline gap-3 border-b border-nude py-3">
                      <span className="font-display text-[1.08rem] italic">{name}</span>
                      <span className="flex-1" />
                      <span className="font-display text-[1.1rem] font-semibold tabular-nums">+ {price(cents)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div id="infos" className="scroll-mt-24 md:col-span-5 md:pt-6">
          <h2 className="display-md text-laque">À savoir avant de venir</h2>
          <ul className="mt-6 space-y-4">
            {rules.map((r) => (
              <li key={r} className="flex gap-3 text-encre/85">
                <span aria-hidden className="mt-[0.6rem] size-1.5 shrink-0 rounded-full bg-laque" />
                {r}
              </li>
            ))}
          </ul>
          {payment && (
            <p className="mt-8 flex items-start gap-3 rounded-2xl bg-voile px-5 py-4 font-medium text-laque">
              <Banknote className="mt-0.5 size-5 shrink-0" aria-hidden /> {payment}
            </p>
          )}
        </div>
      </section>

      {/* Réalisations */}
      {photos.length > 0 && (
        <section id="realisations" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20 md:px-8 md:py-28">
          <div className="mb-8 flex items-end justify-between gap-4">
            <h2 className="display-lg text-laque">Réalisations</h2>
            {ig && (
              <a href={ig} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-[0.95rem] text-encre/75 hover:text-laque">
                <InstagramIcon className="size-4" /> Instagram
              </a>
            )}
          </div>
          <ul className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3">
            {photos.map((g, i) => (
              // La première photo prend deux colonnes : la grille reste pleine avec 11 photos.
              <li
                key={g.id}
                className={cn('relative overflow-hidden rounded-xl bg-voile sm:rounded-2xl', i === 0 && photos.length % 2 === 1 ? 'col-span-2 aspect-[8/5]' : 'aspect-[4/5]')}
              >
                <Image
                  src={g.image_url!}
                  alt={g.caption ?? `Réalisation ${s.brand_name}`}
                  fill
                  sizes={i === 0 ? '(min-width: 768px) 66vw, 100vw' : '(min-width: 768px) 33vw, 50vw'}
                  quality={80}
                  className="object-cover"
                  style={i === 0 ? { objectPosition: 'center 72%' } : undefined}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-5 pb-20 md:px-8 md:pb-28">
        <div className="flex flex-col items-start gap-5 border-t border-nude pt-12 sm:flex-row sm:items-center sm:justify-between">
          <p className="display-md max-w-[20ch] text-laque">Votre prochaine pose se réserve ici.</p>
          <Link href="/reserver" className="btn-laque w-full px-8 py-4 sm:w-auto">
            Prendre rendez-vous
          </Link>
        </div>
      </section>
    </>
  )
}
