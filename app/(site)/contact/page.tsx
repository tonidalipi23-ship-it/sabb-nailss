import type { Metadata } from 'next'
import Link from 'next/link'
import { MapPin, Phone, Mail } from 'lucide-react'
import { PageIntro } from '@/components/site/blocks'
import { ContactForm } from '@/components/site/contact-form'
import { InstagramIcon } from '@/components/ui/icons'
import { getSettings, getWorkingHours } from '@/lib/data'
import { instagramUrl, telHref } from '@/lib/format'
import { groupHours } from '@/lib/hours'

export const revalidate = 60
export const metadata: Metadata = { title: 'Contact' }

export default async function ContactPage() {
  const [s, hours] = await Promise.all([getSettings(), getWorkingHours()])
  const ig = instagramUrl(s.instagram_handle)
  return (
    <>
      <PageIntro title="Contact">
        Une question avant de réserver, une demande particulière ? L&apos;atelier vous répond.{' '}
        <Link href="/reserver" className="link-underline text-laque">
          Pour un rendez-vous, réservez directement en ligne
        </Link>
        .
      </PageIntro>
      <div className="mx-auto grid max-w-7xl gap-14 px-5 pb-24 md:grid-cols-12 md:px-8 md:pb-32">
        <div className="md:col-span-7">
          <ContactForm />
        </div>
        <aside className="space-y-10 md:col-span-4 md:col-start-9">
          <ul className="space-y-4">
            {s.address && (
              <li className="flex gap-3">
                <MapPin className="mt-1 size-4 shrink-0 text-laque" />
                {s.maps_url ? (
                  <a href={s.maps_url} target="_blank" rel="noreferrer" className="link-underline">
                    {s.address}
                  </a>
                ) : (
                  <span>{s.address}</span>
                )}
              </li>
            )}
            {s.phone && (
              <li className="flex gap-3">
                <Phone className="mt-1 size-4 shrink-0 text-laque" />
                <a href={telHref(s.phone)} className="link-underline">
                  {s.phone}
                </a>
              </li>
            )}
            {s.email && (
              <li className="flex gap-3">
                <Mail className="mt-1 size-4 shrink-0 text-laque" />
                <a href={`mailto:${s.email}`} className="link-underline break-all">
                  {s.email}
                </a>
              </li>
            )}
            {ig && (
              <li className="flex gap-3">
                <InstagramIcon className="mt-1 size-4 shrink-0 text-laque" />
                <a href={ig} target="_blank" rel="noreferrer" className="link-underline">
                  @{s.instagram_handle?.replace(/^@/, '')}
                </a>
              </li>
            )}
          </ul>
          <div>
            <h2 className="mb-3 font-semibold">Horaires</h2>
            <dl className="space-y-1.5 text-[0.95rem]">
              {groupHours(hours).map((g) => (
                <div key={g.label} className="flex justify-between gap-4 border-b border-nude pb-1.5">
                  <dt className="text-brume">{g.label}</dt>
                  <dd className="text-right">{g.ranges}</dd>
                </div>
              ))}
            </dl>
          </div>
        </aside>
      </div>
    </>
  )
}
