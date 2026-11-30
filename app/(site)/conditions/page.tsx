import type { Metadata } from 'next'
import { Banknote } from 'lucide-react'
import { getSettings } from '@/lib/data'
import { instagramUrl } from '@/lib/format'
import { houseRules } from '@/lib/rules'
import { Sparkle } from '@/components/site/sparkle'
import { Reveal } from '@/components/site/reveal'

export const revalidate = 60
export const metadata: Metadata = { title: 'Conditions' }

export default async function ConditionsPage() {
  const s = await getSettings()
  const { rules, payment } = houseRules(s)
  const ig = instagramUrl(s.instagram_handle)
  return (
    <div className="mx-auto max-w-3xl px-5 pt-10 pb-24 md:px-8 md:pt-16">
      <h1 className="display-lg monte text-laque">Conditions</h1>
      <p className="legende monte mt-3 text-[1.1rem] text-brume" style={{ animationDelay: '0.1s' }}>
        À lire avant votre rendez-vous.
      </p>
      <ul className="mt-10 border-t border-nude">
        {rules.map((r, i) => (
          <li key={r} className="monte flex gap-4 border-b border-nude py-5 text-[1.05rem] text-encre/85" style={{ animationDelay: `${0.15 + i * 0.06}s` }}>
            <Sparkle className="mt-[0.45rem] size-3 shrink-0 text-or" />
            {r}
          </li>
        ))}
      </ul>
      {payment && (
        <p className="mt-8 flex items-start gap-3 rounded-[1.25rem] bg-laque-deep px-5 py-5 text-lait sm:px-6">
          <Banknote className="mt-0.5 size-5 shrink-0 text-or" aria-hidden /> {payment}
        </p>
      )}

      <Reveal>
      <h2 id="confidentialite" className="display-md mt-16 scroll-mt-24 text-laque">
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
      </Reveal>
    </div>
  )
}
