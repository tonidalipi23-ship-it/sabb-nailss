import 'server-only'
import { redirect } from 'next/navigation'
import { createSessionClient } from './supabase/server'
import { DEFAULT_SETTINGS } from './demo'
import type { Settings } from './types'

export type AdminClient = Awaited<ReturnType<typeof createSessionClient>>

/** Vérifie que l'utilisatrice connectée est bien administratrice. */
export async function requireAdmin() {
  const supabase = await createSessionClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/admin/login')
  const { data } = await supabase.from('admins').select('user_id').eq('user_id', user.id).maybeSingle()
  if (!data) redirect('/admin/login?acces=refuse')
  return { supabase, user }
}

export async function adminSettings(supabase: AdminClient): Promise<Settings> {
  const { data } = await supabase.from('settings').select('*').eq('id', 1).maybeSingle()
  return { ...DEFAULT_SETTINGS, ...(data ?? {}) }
}

export type ActionResult = { ok: boolean; message?: string } | null

export const ok = (message = 'Enregistré.'): ActionResult => ({ ok: true, message })
export const fail = (message: string): ActionResult => ({ ok: false, message })

// Lecture typée des champs de formulaire
export const str = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim()
export const optStr = (fd: FormData, k: string) => str(fd, k) || null
export const int = (fd: FormData, k: string, fallback = 0) => {
  const n = Number.parseInt(str(fd, k), 10)
  return Number.isFinite(n) ? n : fallback
}
export const bool = (fd: FormData, k: string) => fd.get(k) === 'on' || fd.get(k) === 'true'
/** "45.50" ou "45,50" → 4550 centimes */
export const cents = (fd: FormData, k: string) => {
  const n = Number.parseFloat(str(fd, k).replace(',', '.'))
  return Number.isFinite(n) ? Math.round(n * 100) : 0
}

export function slugify(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
}

export function dbError(e: { message?: string; code?: string } | null) {
  if (!e) return 'Une erreur est survenue.'
  if (e.message?.includes('appointments_no_overlap') || e.code === '23P01') return 'Ce créneau chevauche un autre rendez-vous.'
  if (e.code === '23505') return 'Cette valeur existe déjà (doublon).'
  if (e.code === '23514') return 'Une valeur ne respecte pas les règles (vérifiez les champs).'
  if (e.code === '42501') return 'Action non autorisée.'
  return e.message ?? 'Une erreur est survenue.'
}
