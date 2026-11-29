import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-laque px-6 text-center text-lait">
      <div>
        <p className="display-xl">Page introuvable</p>
        <p className="lead mx-auto mt-4 max-w-[40ch] text-lait/75">
          Ce lien n’existe pas ou plus. Si vous cherchiez votre rendez-vous, utilisez le lien reçu par e-mail.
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
