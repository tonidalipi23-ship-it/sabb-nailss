import Link from 'next/link'
import { Sparkle } from '@/components/site/sparkle'

export default function NotFound() {
  return (
    <main className="relative grid min-h-[100svh] place-items-center overflow-hidden bg-laque-deep px-6 text-center text-lait">
      <div aria-hidden className="absolute top-1/2 left-1/2 size-[36rem] -translate-x-1/2 -translate-y-1/2 rounded-t-full border border-or/20" />
      <div className="relative">
        <Sparkle className="monte mx-auto size-5 text-or" />
        <p className="display-xl monte mt-6" style={{ animationDelay: '0.08s' }}>Page introuvable</p>
        <p className="lead mx-auto mt-4 max-w-[40ch] text-lait/75">
          Ce lien n’existe pas ou plus.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link href="/" className="btn-lait">
            Retour à l’accueil
          </Link>
          <Link href="/reserver" className="btn-ghost">
            Prendre rendez-vous
          </Link>
        </div>
      </div>
    </main>
  )
}
