import Link from 'next/link'
import { DemoStrip } from './demo-strip'

const LINKS = [
  { href: '/#tarifs', label: 'Tarifs' },
  { href: '/#realisations', label: 'Réalisations' },
  { href: '/#infos', label: 'À savoir' },
]

/** En-tête minimal : le logo et un seul bouton, la réservation. */
export function Header({ brand, demoNotice = false }: { brand: string; demoNotice?: boolean }) {
  return (
    <header className="sticky top-0 z-40 border-b border-nude/60 bg-lait/90 backdrop-blur-xl">
      {demoNotice && <DemoStrip />}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 md:px-8">
        <Link href="/" className="wordmark text-[1.65rem] text-laque" aria-label={`${brand}, accueil`}>
          {brand}
        </Link>
        <nav className="flex items-center gap-7 text-[0.95rem]" aria-label="Navigation principale">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hidden text-encre/75 transition hover:text-laque md:inline">
              {l.label}
            </Link>
          ))}
          <Link href="/reserver" className="btn-laque px-5 py-2.5 text-sm">
            Réserver
          </Link>
        </nav>
      </div>
    </header>
  )
}
