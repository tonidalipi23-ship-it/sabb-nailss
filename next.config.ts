import type { NextConfig } from 'next'

const supabaseHost = (() => {
  try {
    return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').hostname
  } catch {
    return undefined
  }
})()

const nextConfig: NextConfig = {
  images: {
    qualities: [70, 75, 80, 85],
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      { protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' },
      ...(supabaseHost ? [{ protocol: 'https' as const, hostname: supabaseHost, pathname: '/storage/v1/object/public/**' }] : []),
    ],
  },
  // Le site se limite à une page : les anciennes adresses mènent à la bonne section.
  async redirects() {
    return [
      { source: '/prestations', destination: '/#tarifs', permanent: false },
      { source: '/galerie', destination: '/#realisations', permanent: false },
      { source: '/faq', destination: '/#infos', permanent: false },
      { source: '/a-propos', destination: '/', permanent: false },
      { source: '/contact', destination: '/', permanent: false },
    ]
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
      { source: '/admin/(.*)', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      // Le service worker des notifications doit toujours être relu (mises à jour immédiates).
      { source: '/admin-sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] },
      { source: '/admin.webmanifest', headers: [{ key: 'Content-Type', value: 'application/manifest+json' }] },
    ]
  },
}

export default nextConfig
