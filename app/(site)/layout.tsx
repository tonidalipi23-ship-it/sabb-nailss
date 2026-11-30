import { Header } from '@/components/site/header'
import { Footer } from '@/components/site/footer'
import { MobileCta } from '@/components/site/mobile-cta'
import { getSettings } from '@/lib/data'
import { isDemo } from '@/lib/env'
import { instagramUrl } from '@/lib/format'

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings()
  return (
    <>
      <Header brand={settings.brand_name} demoNotice={settings.demo_notice} instagram={instagramUrl(settings.instagram_handle)} />
      <main id="contenu">{children}</main>
      {isDemo && (
        <div className="bg-encre px-4 py-3 text-center text-xs text-lait/80">
          Aperçu avec des données d&apos;exemple : connectez Supabase pour activer les réservations réelles.
        </div>
      )}
      <Footer settings={settings} />
      <MobileCta />
    </>
  )
}
