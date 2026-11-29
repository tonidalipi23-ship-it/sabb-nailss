import Link from 'next/link'
import { Hero } from '@/components/site/hero'
import { ServiceRow } from '@/components/site/service-row'
import { CtaBand, GalleryStrip, Nuancier, Testimonials } from '@/components/site/blocks'
import { Visual } from '@/components/ui/visual'
import { InstagramIcon } from '@/components/ui/icons'
import { getCatalog, getGallery, getNextSlot, getSettings, getTestimonials } from '@/lib/data'
import { capitalize, formatDate, instagramUrl } from '@/lib/format'
import { env } from '@/lib/env'
import { getWorkingHours } from '@/lib/data'

export const revalidate = 60

const STEPS = [
  {
    title: 'Choisissez votre prestation',
    text: 'Tarifs et durées sont affichés pour chaque pose, avec les options possibles : french, chrome, nail art, dépose.',
  },
  {
    title: 'Prenez un créneau libre',
    text: 'Le calendrier montre uniquement les horaires encore disponibles, mis à jour à chaque réservation.',
  },
  {
    title: 'Recevez la confirmation',
    text: 'Un e-mail récapitulatif arrive aussitôt, puis un rappel la veille. Vous pouvez annuler en ligne si besoin.',
  },
]

export default async function HomePage() {
  const [s, { services }, gallery, testimonials, next] = await Promise.all([
    getSettings(),
    getCatalog(),
    getGallery(),
    getTestimonials(),
    getNextSlot(),
  ])
  const popular = services.filter((x) => x.popular).slice(0, 5)
  const featured = gallery.filter((g) => g.featured).slice(0, 8)
  const nextLabel = next ? formatDate(next, s.timezone, 'full', s.locale) : null
  const ig = instagramUrl(s.instagram_handle)
  const hours = await getWorkingHours()
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  // Données structurées pour Google (fiche « salon de manucure »)
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NailSalon',
    name: s.brand_name,
    description: s.seo_description,
    url: env.siteUrl,
    telephone: s.phone ?? undefined,
    email: s.email ?? undefined,
    address: s.address ? { '@type': 'PostalAddress', streetAddress: s.address, addressLocality: s.city ?? undefined } : undefined,
    sameAs: ig ? [ig] : undefined,
    priceRange: '$$',
    openingHoursSpecification: hours.map((h) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: DAYS[h.weekday],
      opens: h.start_time.slice(0, 5),
      closes: h.end_time.slice(0, 5),
    })),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <Hero
        title={s.hero_title ?? ''}
        subtitle={s.hero_subtitle ?? ''}
        images={s.hero_images ?? []}
        nextSlot={nextLabel}
        demoNotice={s.demo_notice}
      />

      {/* Prestations les plus demandées */}
      <section className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-32">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-4">
            <div className="md:sticky md:top-28">
              <h2 className="display-lg text-laque">Les plus demandées</h2>
              <p className="mt-5 max-w-[36ch] text-encre/75">
                Les tarifs incluent la préparation des ongles et une couleur unie. Les options s&apos;ajoutent au moment de réserver.
              </p>
              <Link href="/prestations" className="link-underline mt-6 inline-block font-medium text-laque">
                Toutes les prestations et tarifs
              </Link>
            </div>
          </div>
          <div className="divide-y divide-nude border-y border-nude md:col-span-8">
            {popular.map((service) => (
              <ServiceRow key={service.id} service={service} currency={s.currency} locale={s.locale} compact />
            ))}
          </div>
        </div>
      </section>

      {/* L'atelier */}
      <section className="bg-voile/60">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 md:grid-cols-12 md:px-8 md:py-28">
          <div className="md:col-span-6">
            {s.about_image_url ? (
              <Visual src={s.about_image_url} alt={`L'atelier ${s.brand_name}`} sizes="(min-width: 768px) 45vw, 100vw" className="aspect-[4/5] w-full rounded-[2rem]" />
            ) : (
              <Nuancier />
            )}
          </div>
          <div className="md:col-span-5 md:col-start-8">
            <h2 className="display-lg text-laque">{s.about_title}</h2>
            <div className="prose-texte mt-6 text-encre/80">
              {(s.about_text ?? '').split(/\n{2,}/).map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <p className="mt-6 font-display text-xl text-laque" style={{ fontWeight: 400 }}>
              {s.owner_name}
            </p>
            <Link href="/a-propos" className="link-underline mt-6 inline-block font-medium text-laque">
              Découvrir l&apos;atelier
            </Link>
          </div>
        </div>
      </section>

      {/* Galerie */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl overflow-hidden px-5 py-20 md:px-8 md:py-28">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <h2 className="display-lg max-w-[14ch] text-laque">Réalisations récentes</h2>
            <div className="flex items-center gap-6 text-[0.95rem]">
              <Link href="/galerie" className="link-underline font-medium text-laque">
                Toute la galerie
              </Link>
              {ig && (
                <a href={ig} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-encre/70 hover:text-laque">
                  <InstagramIcon className="size-4" /> Instagram
                </a>
              )}
            </div>
          </div>
          <GalleryStrip items={featured} />
        </section>
      )}

      {/* Réserver en ligne */}
      <section className="mx-auto max-w-7xl px-5 pb-20 md:px-8 md:pb-28">
        <div className="grid gap-12 border-t border-nude pt-16 md:grid-cols-12 md:pt-20">
          <div className="md:col-span-4">
            <h2 className="display-lg text-laque">Réserver sans attendre de réponse</h2>
            <p className="mt-5 max-w-[36ch] text-encre/75">
              Plus besoin d&apos;écrire en message privé : votre rendez-vous est confirmé en moins d&apos;une minute, même le soir.
            </p>
          </div>
          <ol className="grid gap-10 sm:grid-cols-3 md:col-span-8 md:gap-8">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="font-display text-5xl text-cerise/80" style={{ fontWeight: 300 }} aria-hidden>
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-encre/75">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Avis */}
      {testimonials.length > 0 && (
        <section className="mx-auto max-w-7xl overflow-hidden px-5 pb-20 md:px-8 md:pb-28">
          <h2 className="display-lg mb-10 text-laque">Elles en parlent</h2>
          <Testimonials items={testimonials} />
        </section>
      )}

      <CtaBand
        title="Votre prochaine pose commence ici."
        text={`Choisissez votre prestation et votre horaire. ${s.payment_methods ? `Paiement : ${s.payment_methods}.` : ''}`}
        nextSlot={nextLabel ? capitalize(nextLabel) : null}
      />
    </>
  )
}
