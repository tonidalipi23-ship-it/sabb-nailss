import 'server-only'
import { cache } from 'react'
import { isDemo } from './env'
import { createPublicClient } from './supabase/public'
import {
  DEFAULT_SETTINGS,
  DEMO_CATEGORIES,
  DEMO_FAQS,
  DEMO_GALLERY,
  DEMO_HOURS,
  DEMO_SERVICES,
  DEMO_TESTIMONIALS,
} from './demo'
import { demoNextSlot } from './demo-availability'
import type { Category, Faq, GalleryItem, Service, Settings, Testimonial, WorkingHours } from './types'

// Toutes les lectures publiques passent ici. En cas d'erreur réseau, le site
// reste affichable (valeurs par défaut) plutôt que de tomber.

async function safe<T>(label: string, run: () => PromiseLike<{ data: T | null; error: unknown }>, fallback: T) {
  try {
    const { data, error } = await run()
    if (error) throw error
    return data ?? fallback
  } catch (e) {
    console.error(`[data] ${label}:`, e instanceof Error ? e.message : e)
    return fallback
  }
}

export const getSettings = cache(async (): Promise<Settings> => {
  if (isDemo) return DEFAULT_SETTINGS
  const row = await safe<Partial<Settings> | null>(
    'settings',
    () => createPublicClient().from('settings').select('*').eq('id', 1).maybeSingle(),
    null,
  )
  // Une valeur vide dans l'admin (adresse, téléphone…) reste vide : pas de valeur d'exemple.
  const merged = { ...DEFAULT_SETTINGS }
  for (const [k, v] of Object.entries(row ?? {})) if (v !== undefined) (merged as Record<string, unknown>)[k] = v
  return merged
})

export const getCatalog = cache(async (): Promise<{ categories: Category[]; services: Service[] }> => {
  if (isDemo) return { categories: DEMO_CATEGORIES, services: DEMO_SERVICES }
  const sb = createPublicClient()
  const [categories, services] = await Promise.all([
    safe<Category[]>('categories', () => sb.from('categories').select('*').eq('active', true).order('position'), []),
    safe<Service[]>(
      'services',
      () =>
        sb
          .from('services')
          .select('*, service_options(*)')
          .eq('active', true)
          .order('position')
          .order('position', { referencedTable: 'service_options' }),
      [],
    ),
  ])
  return {
    categories,
    services: services.map((s) => ({ ...s, service_options: (s.service_options ?? []).filter((o) => o.active) })),
  }
})

export const getGallery = cache(async (): Promise<GalleryItem[]> => {
  if (isDemo) return DEMO_GALLERY
  return safe('gallery', () => createPublicClient().from('gallery_items').select('*').order('position'), [])
})

export const getTestimonials = cache(async (): Promise<Testimonial[]> => {
  if (isDemo) return DEMO_TESTIMONIALS
  return safe('testimonials', () => createPublicClient().from('testimonials').select('*').eq('active', true).order('position'), [])
})

export const getFaqs = cache(async (): Promise<Faq[]> => {
  if (isDemo) return DEMO_FAQS
  return safe('faqs', () => createPublicClient().from('faqs').select('*').eq('active', true).order('position'), [])
})

export const getWorkingHours = cache(async (): Promise<WorkingHours[]> => {
  if (isDemo) return DEMO_HOURS
  return safe('hours', () => createPublicClient().from('working_hours').select('*').order('weekday').order('start_time'), [])
})

export const getNextSlot = cache(async (): Promise<string | null> => {
  if (isDemo) return demoNextSlot(DEFAULT_SETTINGS)
  return safe<string | null>('next slot', () => createPublicClient().rpc('next_available_slot'), null)
})
