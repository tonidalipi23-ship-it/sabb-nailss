import Link from 'next/link'
import { X } from 'lucide-react'
import { getSettings } from '@/lib/data'
import { DemoStrip } from '@/components/site/demo-strip'

/** Tunnel de réservation : en-tête épuré, sans distraction. */
export default async function BookingLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings()
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-nude/70 bg-lait/90 backdrop-blur-xl">
        {s.demo_notice && <DemoStrip />}
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 md:px-8">
          <Link href="/" className="font-display text-[1.5rem] leading-none text-encre" style={{ fontWeight: 420 }}>
            {s.brand_name}
          </Link>
          <Link href="/" className="flex items-center gap-1.5 rounded-full px-3 py-2 text-sm text-brume transition hover:text-laque">
            <X className="size-4" /> Quitter
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 pt-8 pb-16 md:px-8 md:pt-12">{children}</main>
    </>
  )
}
