import type { Metadata } from 'next'
import Link from 'next/link'
import { PageIntro, CtaBand } from '@/components/site/blocks'
import { ServiceRow } from '@/components/site/service-row'
import { getCatalog, getSettings } from '@/lib/data'

export const revalidate = 60
export const metadata: Metadata = { title: 'Prestations et tarifs' }

export default async function PrestationsPage() {
  const [s, { categories, services }] = await Promise.all([getSettings(), getCatalog()])
  const groups = categories
    .map((c) => ({ ...c, services: services.filter((x) => x.category_id === c.id) }))
    .filter((c) => c.services.length > 0)
  const uncategorized = services.filter((x) => !categories.some((c) => c.id === x.category_id))

  return (
    <>
      <PageIntro title="Prestations et tarifs">
        Chaque prix comprend la préparation des ongles, la mise en forme et une couleur unie. Les options se choisissent au moment de la
        réservation et s&apos;ajoutent au total.
      </PageIntro>

      {groups.length > 1 && (
        <nav
          aria-label="Catégories"
          className="sticky top-16 z-20 border-y border-nude bg-lait/90 backdrop-blur-xl md:top-20"
        >
          <div className="scroll-x mx-auto flex max-w-7xl gap-2 px-5 py-3 md:px-8">
            {groups.map((c) => (
              <a
                key={c.id}
                href={`#${c.slug}`}
                className="shrink-0 rounded-full border border-nude bg-perle px-4 py-2 text-sm transition hover:border-laque hover:text-laque"
              >
                {c.name}
              </a>
            ))}
          </div>
        </nav>
      )}

      <div className="mx-auto max-w-7xl px-5 pb-20 md:px-8 md:pb-28">
        {groups.map((c) => (
          <section key={c.id} id={c.slug} className="grid scroll-mt-36 gap-6 border-b border-nude py-14 md:grid-cols-12 md:py-20">
            <div className="md:col-span-4">
              <h2 className="display-lg text-laque">{c.name}</h2>
              {c.description && <p className="mt-4 max-w-[34ch] text-encre/70">{c.description}</p>}
            </div>
            <div className="divide-y divide-nude md:col-span-8">
              {c.services.map((service) => (
                <ServiceRow key={service.id} service={service} currency={s.currency} locale={s.locale} showOptions />
              ))}
            </div>
          </section>
        ))}
        {uncategorized.length > 0 && (
          <section className="divide-y divide-nude py-14">
            {uncategorized.map((service) => (
              <ServiceRow key={service.id} service={service} currency={s.currency} locale={s.locale} showOptions />
            ))}
          </section>
        )}
        <p className="mt-10 max-w-[60ch] text-sm text-brume">
          Durées indicatives. Une pose réalisée ailleurs doit être déposée avant toute nouvelle prestation. Consultez les{' '}
          <Link href="/conditions" className="link-underline text-encre">
            conditions de réservation
          </Link>
          .
        </p>
      </div>

      <CtaBand title="Vous avez choisi ?" text="Sélectionnez votre prestation, ajoutez vos options et prenez le créneau qui vous convient." />
    </>
  )
}
