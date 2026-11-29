import type { Metadata } from 'next'
import { Banknote } from 'lucide-react'
import { getSettings } from '@/lib/data'
import { instagramUrl } from '@/lib/format'
import { houseRules } from '@/lib/rules'

export const revalidate = 60
export const metadata: Metadata = { title: 'Conditions' }

export default async function ConditionsPage() {
  const s = await getSettings()
  const { rules, payment } = houseRules(s)
  const ig = instagramUrl(s.instagram_handle)
  return (
    <div className="mx-auto max-w-3xl px-5 pt-10 pb-24 md:px-8 md:pt-16">
      <h1 className="display-lg text-laque">Conditions</h1>
      <ul className="mt-8 space-y-4">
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

      <h2 id="confidentialite" className="display-md mt-14 scroll-mt-24 text-laque">
        Vos données
      </h2>
      <div className="prose-texte mt-4 text-encre/80">
        <p>
          Votre nom, votre téléphone et votre e-mail servent uniquement à organiser votre rendez-vous et à vous joindre en cas d&apos;imprévu.
          Ils ne sont ni vendus ni transmis à des tiers. Ils sont hébergés par les prestataires techniques du site (hébergement et base de
          données).
        </p>
        <p>
          Pour les consulter, les corriger ou les supprimer, écrivez à {s.brand_name}
          {ig ? (
            <>
              {' '}
              sur{' '}
              <a href={ig} target="_blank" rel="noreferrer" className="link-underline">
                Instagram
              </a>
            </>
          ) : null}
          .
        </p>
      </div>
    </div>
  )
}
