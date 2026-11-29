'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { bool, cents, dbError, fail, int, ok, optStr, requireAdmin, slugify, str, type ActionResult } from '@/lib/admin'

const refresh = () => {
  revalidatePath('/', 'layout')
}

// --- Catégories -------------------------------------------------------------

export async function saveCategory(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  const name = str(fd, 'name')
  if (!name) return fail('Le nom est obligatoire.')
  const row = { name, description: optStr(fd, 'description'), position: int(fd, 'position'), active: bool(fd, 'active') }
  const { error } = id
    ? await supabase.from('categories').update(row).eq('id', id)
    : await supabase.from('categories').insert({ ...row, slug: `${slugify(name)}-${Date.now().toString(36).slice(-4)}`, active: true })
  if (error) return fail(dbError(error))
  refresh()
  return ok(id ? 'Catégorie mise à jour.' : 'Catégorie ajoutée.')
}

export async function deleteCategory(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('categories').delete().eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  refresh()
  return ok('Catégorie supprimée. Ses prestations restent, sans catégorie.')
}

// --- Prestations --------------------------------------------------------------

export async function saveService(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  const name = str(fd, 'name')
  const duration = int(fd, 'duration_minutes')
  if (!name) return fail('Le nom est obligatoire.')
  if (duration < 5) return fail('La durée doit être d’au moins 5 minutes.')
  const row = {
    name,
    category_id: str(fd, 'category_id') || null,
    description: optStr(fd, 'description'),
    price_cents: cents(fd, 'price'),
    duration_minutes: duration,
    image_url: optStr(fd, 'image_url'),
    finish: str(fd, 'finish') || 'cerise',
    popular: bool(fd, 'popular'),
    active: bool(fd, 'active'),
    position: int(fd, 'position'),
  }
  if (id) {
    const { error } = await supabase.from('services').update(row).eq('id', id)
    if (error) return fail(dbError(error))
    refresh()
    return ok('Prestation enregistrée.')
  }
  const { data, error } = await supabase
    .from('services')
    .insert({ ...row, slug: `${slugify(name)}-${Date.now().toString(36).slice(-4)}` })
    .select('id')
    .single()
  if (error || !data) return fail(dbError(error))
  refresh()
  redirect(`/admin/prestations/${data.id}?cree=1`)
}

export async function deleteService(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  // Les rendez-vous passés gardent le nom de la prestation (copié à la réservation).
  const { error } = await supabase.from('services').delete().eq('id', id)
  if (error) return fail(dbError(error))
  refresh()
  redirect('/admin/prestations')
}

// --- Options --------------------------------------------------------------------

export async function saveOption(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  const name = str(fd, 'name')
  if (!name) return fail('Le nom de l’option est obligatoire.')
  const row = {
    name,
    price_cents: cents(fd, 'price'),
    duration_minutes: int(fd, 'duration_minutes'),
    position: int(fd, 'position'),
    active: id ? bool(fd, 'active') : true,
  }
  const { error } = id
    ? await supabase.from('service_options').update(row).eq('id', id)
    : await supabase.from('service_options').insert({ ...row, service_id: str(fd, 'service_id') })
  if (error) return fail(dbError(error))
  refresh()
  return ok(id ? 'Option mise à jour.' : 'Option ajoutée.')
}

export async function deleteOption(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('service_options').delete().eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  refresh()
  return ok('Option supprimée.')
}
