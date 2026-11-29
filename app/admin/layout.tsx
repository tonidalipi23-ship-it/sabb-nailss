import type { Metadata } from 'next'
import { isDemo } from '@/lib/env'

export const metadata: Metadata = {
  title: 'Espace admin',
  robots: { index: false, follow: false },
  // L'admin s'installe comme une app sur le téléphone (écran d'accueil) pour recevoir les notifications.
  manifest: '/admin.webmanifest',
  appleWebApp: { title: 'sabb admin', statusBarStyle: 'default' },
  icons: { icon: '/icon.svg', apple: '/admin-apple-touch-icon.png' },
}

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  if (isDemo) {
    return (
      <main className="grid min-h-[100svh] place-items-center px-6">
        <div className="max-w-lg rounded-[2rem] bg-perle p-8">
          <h1 className="font-display text-3xl text-laque">Espace admin</h1>
          <p className="mt-3 text-encre/80">
            L’espace administrateur s’active dès que Supabase est connecté. Suivez le guide <strong>LISEZMOI.md</strong> : création du
            projet Supabase, variables d’environnement, puis création de votre compte avec <code>npm run create-admin</code>.
          </p>
        </div>
      </main>
    )
  }
  return children
}
