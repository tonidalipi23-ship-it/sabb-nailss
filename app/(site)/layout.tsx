import { Header } from '@/components/site/header'
import { Footer } from '@/components/site/footer'
import { MobileCta } from '@/components/site/mobile-cta'
import { getSettings, getWorkingHours } from '@/lib/data'
import { isDemo } from '@/lib/env'
import { instagramUrl } from '@/lib/format'

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, hours] = await Promise.all([getSettings(), getWorkingHours()])
  return (
    <>
      <Header
        brand={settings.brand_name}
        tagline={settings.brand_tagline}
        instagram={instagramUrl(settings.instagram_handle)}
        demoNotice={settings.demo_notice}
      />
      <main id="contenu">{children}</main>
      {isDemo && (
        <div className="bg-encre px-4 py-3 text-center text-xs text-lait/80">
          Aperçu avec des données d&apos;exemple : connectez Supabase pour activer les réservations réelles.
        </div>
      )}
      <Footer settings={settings} hours={hours} />
      <MobileCta />
    </>
  )
}
