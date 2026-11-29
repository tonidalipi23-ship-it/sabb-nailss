import type { Metadata } from 'next'
import { PageIntro, CtaBand, Nuancier } from '@/components/site/blocks'
import { Visual } from '@/components/ui/visual'
import { getSettings } from '@/lib/data'

export const revalidate = 60
export const metadata: Metadata = { title: "L'atelier" }

const PROMISES = [
  { title: 'Hygiène stricte', text: 'Outils désinfectés entre chaque cliente, limes à usage unique, poste nettoyé après chaque pose.' },
  { title: 'Ongles naturels respectés', text: 'Une préparation précise et une dépose en douceur, pour que vos ongles restent sains d’une pose à l’autre.' },
  { title: 'Produits professionnels', text: 'Gels et semi-permanents de qualité professionnelle. Signalez toute allergie au moment de réserver.' },
  { title: 'Le temps qu’il faut', text: 'Une cliente à la fois et des créneaux calculés selon la prestation choisie, sans précipitation.' },
]

export default async function AProposPage() {
  const s = await getSettings()
  return (
    <>
      <PageIntro title={s.about_title ?? "L'atelier"} />
      <section className="mx-auto grid max-w-7xl gap-12 px-5 pb-20 md:grid-cols-12 md:px-8 md:pb-28">
        <div className="md:col-span-6">
          {s.about_image_url ? (
            <Visual src={s.about_image_url} alt={`${s.owner_name}, ${s.brand_name}`} sizes="(min-width: 768px) 45vw, 100vw" className="aspect-[4/5] w-full rounded-[2rem]" />
          ) : (
            <Nuancier />
          )}
        </div>
        <div className="md:col-span-5 md:col-start-8">
          <div className="prose-texte lead text-encre/80">
            {(s.about_text ?? '').split(/\n{2,}/).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
          <p className="mt-8 font-display text-2xl text-laque" style={{ fontWeight: 400 }}>
            {s.owner_name}
          </p>
          <p className="text-sm text-brume">
            Prothésiste ongulaire{s.city ? `, ${s.city}` : ''}
          </p>
        </div>
      </section>
      <section className="bg-voile/60">
        <div className="mx-auto max-w-7xl px-5 py-20 md:px-8 md:py-28">
          <h2 className="display-lg max-w-[18ch] text-laque">Ce qui ne change jamais</h2>
          <ul className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {PROMISES.map((p) => (
              <li key={p.title} className="border-t border-laque/20 pt-6">
                <h3 className="text-lg font-semibold">{p.title}</h3>
                <p className="mt-2 text-encre/75">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="h-20 md:h-28" />
      <CtaBand title="Venez découvrir l'atelier." text="Réservez en ligne, l'adresse et les détails pratiques sont dans l'e-mail de confirmation." />
    </>
  )
}
