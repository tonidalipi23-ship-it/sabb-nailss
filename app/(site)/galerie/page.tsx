import type { Metadata } from 'next'
import { PageIntro, CtaBand, GalleryTile } from '@/components/site/blocks'
import { InstagramIcon } from '@/components/ui/icons'
import { getGallery, getSettings } from '@/lib/data'
import { instagramUrl } from '@/lib/format'

export const revalidate = 60
export const metadata: Metadata = { title: 'Galerie' }

export default async function GaleriePage() {
  const [s, items] = await Promise.all([getSettings(), getGallery()])
  const ig = instagramUrl(s.instagram_handle)
  return (
    <>
      <PageIntro title="Galerie">
        Quelques poses réalisées à l&apos;atelier. Montrez celle qui vous plaît dans les précisions de votre réservation.
        {ig && (
          <a href={ig} target="_blank" rel="noreferrer" className="mt-5 flex w-fit items-center gap-2 text-base font-medium text-laque link-underline">
            <InstagramIcon className="size-4" /> Plus de réalisations sur Instagram
          </a>
        )}
      </PageIntro>
      <div className="mx-auto max-w-7xl px-5 pb-20 md:px-8 md:pb-28">
        {items.length === 0 ? (
          <p className="text-brume">Les photos arrivent bientôt.</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
            {items.map((item, i) => (
              <GalleryTile
                key={item.id}
                item={item}
                sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                className={i % 4 === 1 ? 'md:mt-12' : i % 4 === 3 ? 'lg:mt-12' : ''}
              />
            ))}
          </div>
        )}
      </div>
      <CtaBand title="Envie de la même ?" text="Réservez votre créneau et joignez votre inspiration dans les précisions." />
    </>
  )
}
