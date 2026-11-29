import Link from 'next/link'
import { instagramUrl } from '@/lib/format'
import type { Settings } from '@/lib/types'
import { InstagramIcon } from '@/components/ui/icons'

export function Footer({ settings: s }: { settings: Settings }) {
  const ig = instagramUrl(s.instagram_handle)
  return (
    <footer className="bg-laque-deep text-lait">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 pt-12 pb-28 md:flex-row md:items-end md:justify-between md:px-8 md:pb-12">
        <div>
          <p className="wordmark text-[2rem]">{s.brand_name}</p>
          <p className="mt-2 text-sm text-lait/65">{s.brand_tagline}, sur rendez-vous uniquement.</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-lait/80" aria-label="Liens">
          {ig && (
            <a href={ig} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 hover:text-lait">
              <InstagramIcon className="size-4" /> @{s.instagram_handle?.replace(/^@/, '')}
            </a>
          )}
          <Link href="/conditions" className="hover:text-lait">
            Conditions
          </Link>
          <Link href="/admin" className="hover:text-lait" rel="nofollow">
            Espace pro
          </Link>
        </nav>
      </div>
    </footer>
  )
}
