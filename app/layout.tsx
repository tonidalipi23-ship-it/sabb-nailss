import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/figtree/index.css'
import './globals.css'
import { getSettings } from '@/lib/data'
import { env } from '@/lib/env'
import { MotionProvider } from '@/components/motion-provider'

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings()
  const title = `${s.brand_name} — ${s.brand_tagline}${s.city ? ` à ${s.city}` : ''}`
  return {
    metadataBase: new URL(env.siteUrl),
    title: { default: title, template: `%s · ${s.brand_name}` },
    description: s.seo_description ?? undefined,
    openGraph: { title, description: s.seo_description ?? undefined, type: 'website', locale: 'fr_CH', siteName: s.brand_name },
    icons: { icon: '/icon.svg' },
  }
}

export const viewport: Viewport = {
  themeColor: '#f7f6f2',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  )
}
