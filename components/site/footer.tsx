import Link from 'next/link'
import { instagramUrl, telHref } from '@/lib/format'
import { groupHours } from '@/lib/hours'
import type { Settings, WorkingHours } from '@/lib/types'
import { InstagramIcon } from '@/components/ui/icons'

export function Footer({ settings: s, hours }: { settings: Settings; hours: WorkingHours[] }) {
  const ig = instagramUrl(s.instagram_handle)
  return (
    <footer className="bg-laque-deep text-lait">
      <div className="mx-auto max-w-7xl px-5 pt-16 pb-28 md:px-8 md:pb-12">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-display text-5xl" style={{ fontWeight: 380 }}>
              {s.brand_name}
            </p>
            <p className="mt-3 max-w-sm text-lait/70">
              {s.brand_tagline}
              {s.city ? ` à ${s.city}` : ''}. Sur rendez-vous uniquement, réservable en ligne à toute heure.
            </p>
            <Link href="/reserver" className="btn-lait mt-7">
              Prendre rendez-vous
            </Link>
          </div>

          <div className="grid gap-10 sm:grid-cols-3 md:col-span-7">
            <div>
              <h2 className="mb-4 text-sm text-lait/50">Horaires</h2>
              <ul className="space-y-2 text-[0.95rem]">
                {groupHours(hours).map((g) => (
                  <li key={g.label}>
                    <span className="block text-lait/60">{g.label}</span>
                    {g.ranges}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="mb-4 text-sm text-lait/50">Contact</h2>
              <address className="space-y-2 text-[0.95rem] not-italic">
                {s.address && (
                  <p>
                    {s.maps_url ? (
                      <a href={s.maps_url} target="_blank" rel="noreferrer" className="link-underline">
                        {s.address}
                      </a>
                    ) : (
                      s.address
                    )}
                  </p>
                )}
                {s.phone && (
                  <p>
                    <a href={telHref(s.phone)} className="link-underline">
                      {s.phone}
                    </a>
                  </p>
                )}
                {s.email && (
                  <p>
                    <a href={`mailto:${s.email}`} className="link-underline break-all">
                      {s.email}
                    </a>
                  </p>
                )}
                {ig && (
                  <p>
                    <a href={ig} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 link-underline">
                      <InstagramIcon className="size-4" /> @{s.instagram_handle?.replace(/^@/, '')}
                    </a>
                  </p>
                )}
              </address>
            </div>
            <div>
              <h2 className="mb-4 text-sm text-lait/50">Le site</h2>
              <ul className="space-y-2 text-[0.95rem]">
                {[
                  ['/prestations', 'Prestations et tarifs'],
                  ['/galerie', 'Galerie'],
                  ['/a-propos', "L'atelier"],
                  ['/faq', 'Questions fréquentes'],
                  ['/contact', 'Contact'],
                  ['/conditions', 'Conditions de réservation'],
                ].map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="link-underline">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-lait/10 pt-6 text-sm text-lait/50 sm:flex-row sm:justify-between">
          <p>
            © {new Date().getFullYear()} {s.brand_name}
          </p>
          <p className="flex gap-5">
            <Link href="/conditions#confidentialite" className="hover:text-lait">
              Confidentialité
            </Link>
            <Link href="/admin" className="hover:text-lait" rel="nofollow">
              Espace pro
            </Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
