import type { Metadata } from 'next'
import { PageIntro } from '@/components/site/blocks'
import { getSettings } from '@/lib/data'
import { formatPrice } from '@/lib/format'

export const revalidate = 60
export const metadata: Metadata = { title: 'Conditions de réservation' }

function Block({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-nude py-10 md:grid md:grid-cols-12 md:gap-10">
      <h2 className="display-md text-laque md:col-span-4">{title}</h2>
      <div className="prose-texte mt-4 max-w-[65ch] text-encre/80 md:col-span-8 md:mt-0">{children}</div>
    </section>
  )
}

const paragraphs = (text: string | null) => (text ?? '').split(/\n{2,}/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)

export default async function ConditionsPage() {
  const s = await getSettings()
  const deposit =
    s.deposit_type === 'percent' ? `${s.deposit_value} % du prix total` : formatPrice(s.deposit_value, s.currency, s.locale)
  return (
    <>
      <PageIntro title="Conditions de réservation">
        À lire avant votre rendez-vous : elles permettent de garder des créneaux justes pour toutes les clientes.
      </PageIntro>
      <div className="mx-auto max-w-7xl px-5 pb-24 md:px-8 md:pb-32">
        <Block title="Avant votre venue">{paragraphs(s.booking_terms)}</Block>
        <Block title="Annulation et modification">
          {paragraphs(s.cancellation_policy)}
          <p>
            Délai d&apos;annulation en ligne : jusqu&apos;à {s.cancellation_deadline_hours} heures avant le rendez-vous, depuis le lien
            reçu par e-mail.
          </p>
        </Block>
        <Block title="Retards">{paragraphs(s.late_policy)}</Block>
        {s.deposit_enabled && (
          <Block title="Acompte">
            <p>
              Un acompte de {deposit} est demandé en ligne pour confirmer la réservation. Il est déduit du montant à régler sur place.
              {s.deposit_refundable
                ? ` Il est remboursé en cas d'annulation au moins ${s.cancellation_deadline_hours} heures avant le rendez-vous.`
                : ' Il n’est pas remboursable en cas d’annulation.'}
            </p>
          </Block>
        )}
        {s.payment_methods && (
          <Block title="Paiement">
            <p>{s.payment_methods}.</p>
          </Block>
        )}
        <Block id="confidentialite" title="Vos données personnelles">
          <p>
            Les informations saisies lors de la réservation (nom, e-mail, téléphone, précisions) servent uniquement à organiser votre
            rendez-vous, à vous envoyer la confirmation et le rappel, et à vous contacter en cas d&apos;imprévu. Elles ne sont ni vendues ni
            transmises à des tiers à des fins commerciales.
          </p>
          <p>
            Elles sont hébergées par nos prestataires techniques (hébergement du site, base de données, envoi d&apos;e-mails et, le cas
            échéant, paiement en ligne). Vous pouvez demander à consulter, corriger ou supprimer vos données en écrivant à{' '}
            {s.email ? (
              <a href={`mailto:${s.email}`} className="link-underline">
                {s.email}
              </a>
            ) : (
              "l'atelier"
            )}
            .
          </p>
        </Block>
      </div>
    </>
  )
}
