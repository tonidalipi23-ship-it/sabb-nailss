import type { MetadataRoute } from 'next'
import { env } from '@/lib/env'

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/prestations', '/reserver', '/galerie', '/a-propos', '/faq', '/contact', '/conditions'].map((path) => ({
    url: `${env.siteUrl}${path}`,
    changeFrequency: path === '' || path === '/prestations' ? 'weekly' : 'monthly',
    priority: path === '' ? 1 : path === '/reserver' || path === '/prestations' ? 0.9 : 0.6,
  }))
}
