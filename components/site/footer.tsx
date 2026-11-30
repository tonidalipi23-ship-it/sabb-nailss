import Link from 'next/link'
import { instagramUrl } from '@/lib/format'
import type { Settings } from '@/lib/types'
import { InstagramIcon } from '@/components/ui/icons'
import { Sparkle } from './sparkle'

export function Footer({ settings: s }: { settings: Settings }) {
  const ig = instagramUrl(s.instagram_handle)
  return (
    <footer className="bg-laque-deep text-lait">
      <div className="mx-auto max-w-[78rem] px-5 pt-20 pb-32 md:px-10 md:pb-14">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="wordmark text-[clamp(2.8rem,9vw,5.5rem)] text-lait">{s.brand_name}</p>
            <p className="legende mt-3 text-[1.1rem] text-lait/60">{s.brand_tagline}, sur rendez-vous uniquement.</p>
          </div>
          <Link href="/reserver" className="btn-lait self-start md:self-auto">
            Prendre rendez-vous
          </Link>
        </div>
        <div className="mt-14 flex items-center gap-4 text-or/70">
          <span className="h-px flex-1 bg-lait/10" />
          <Sparkle className="size-3" />
          <span className="h-px flex-1 bg-lait/10" />
        </div>
        <div className="mt-8 flex flex-col gap-5 text-[0.95rem] text-lait/60 sm:flex-row sm:items-center sm:justify-between">
          <nav className="flex flex-wrap gap-x-7 gap-y-3" aria-label="Liens">
            {ig && (
              <a href={ig} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 transition hover:text-lait">
                <InstagramIcon className="size-4" /> @{s.instagram_handle?.replace(/^@/, '')}
              </a>
            )}
            <Link href="/conditions" className="transition hover:text-lait">
              Conditions
            </Link>
            <Link href="/admin" className="transition hover:text-lait" rel="nofollow">
              Espace pro
            </Link>
          </nav>
          <p className="text-lait/40">© {new Date().getFullYear()} {s.brand_name}</p>
        </div>
      </div>
    </footer>
  )
}
