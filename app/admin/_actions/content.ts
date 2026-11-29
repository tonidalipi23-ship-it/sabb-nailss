'use server'

import { revalidatePath } from 'next/cache'
import { bool, cents, dbError, fail, int, ok, optStr, requireAdmin, str, type ActionResult } from '@/lib/admin'
import { zonedToUtc } from '@/lib/format'
import { adminSettings } from '@/lib/admin'

const refresh = () => revalidatePath('/', 'layout')

// --- Textes et images de l'accueil -----------------------------------------------

export async function saveHomeContent(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase
    .from('settings')
    .update({
      hero_title: optStr(fd, 'hero_title'),
      hero_subtitle: optStr(fd, 'hero_subtitle'),
      // Une photo par ongle (auriculaire → pouce) ; vide = finition dessinée.
      hero_images: [0, 1, 2, 3, 4].map((i) => str(fd, `hero_image_${i}`)),
      about_title: optStr(fd, 'about_title'),
      about_text: optStr(fd, 'about_text'),
      about_image_url: optStr(fd, 'about_image_url'),
      seo_description: optStr(fd, 'seo_description'),
    })
    .eq('id', 1)
  if (error) return fail(dbError(error))
  refresh()
  return ok('Contenus de l’accueil enregistrés.')
}

// --- Galerie -------------------------------------------------------------------------

export async function saveGalleryItem(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  const row = {
    image_url: optStr(fd, 'image_url'),
    caption: optStr(fd, 'caption'),
    finish: str(fd, 'finish') || 'cerise',
    featured: bool(fd, 'featured'),
    position: int(fd, 'position'),
  }
  if (!id && !row.image_url) return fail('Ajoutez une photo.')
  const { error } = id ? await supabase.from('gallery_items').update(row).eq('id', id) : await supabase.from('gallery_items').insert(row)
  if (error) return fail(dbError(error))
  refresh()
  return ok(id ? 'Photo mise à jour.' : 'Photo ajoutée à la galerie.')
}

export async function deleteGalleryItem(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('gallery_items').delete().eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  refresh()
  return ok('Photo retirée.')
}

// --- Avis ------------------------------------------------------------------------------

export async function saveTestimonial(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  const author = str(fd, 'author')
  const text = str(fd, 'text')
  if (!author || !text) return fail('Le prénom et le texte de l’avis sont obligatoires.')
  const row = {
    author,
    text,
    service: optStr(fd, 'service'),
    rating: Math.min(5, Math.max(1, int(fd, 'rating', 5))),
    position: int(fd, 'position'),
    active: bool(fd, 'active'),
  }
  const { error } = id ? await supabase.from('testimonials').update(row).eq('id', id) : await supabase.from('testimonials').insert(row)
  if (error) return fail(dbError(error))
  refresh()
  return ok(id ? 'Avis mis à jour.' : 'Avis ajouté.')
}

export async function deleteTestimonial(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('testimonials').delete().eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  refresh()
  return ok('Avis supprimé.')
}

// --- FAQ -------------------------------------------------------------------------------

export async function saveFaq(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  const question = str(fd, 'question')
  const answer = str(fd, 'answer')
  if (!question || !answer) return fail('La question et la réponse sont obligatoires.')
  const row = { question, answer, position: int(fd, 'position'), active: id ? bool(fd, 'active') : true }
  const { error } = id ? await supabase.from('faqs').update(row).eq('id', id) : await supabase.from('faqs').insert(row)
  if (error) return fail(dbError(error))
  refresh()
  return ok(id ? 'Question mise à jour.' : 'Question ajoutée.')
}

export async function deleteFaq(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('faqs').delete().eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  refresh()
  return ok('Question supprimée.')
}

// --- Codes promo ---------------------------------------------------------------------

export async function savePromo(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { timezone } = await adminSettings(supabase)
  const id = str(fd, 'id')
  const code = str(fd, 'code').toUpperCase().replace(/\s+/g, '')
  const type = str(fd, 'discount_type') === 'fixed' ? 'fixed' : 'percent'
  const value = type === 'fixed' ? cents(fd, 'discount_value') : int(fd, 'discount_value')
  if (!/^[A-Z0-9_-]{3,40}$/.test(code)) return fail('Le code doit contenir 3 à 40 lettres ou chiffres, sans espace.')
  if (value <= 0 || (type === 'percent' && value > 100)) return fail('Valeur de remise invalide.')
  const startsAt = str(fd, 'starts_at')
  const endsAt = str(fd, 'ends_at')
  const row = {
    code,
    description: optStr(fd, 'description'),
    discount_type: type,
    discount_value: value,
    min_amount_cents: cents(fd, 'min_amount'),
    max_uses: int(fd, 'max_uses') > 0 ? int(fd, 'max_uses') : null,
    starts_at: startsAt ? zonedToUtc(startsAt, '00:00', timezone).toISOString() : null,
    ends_at: endsAt ? zonedToUtc(endsAt, '23:59', timezone).toISOString() : null,
    active: id ? bool(fd, 'active') : true,
  }
  const { error } = id ? await supabase.from('promo_codes').update(row).eq('id', id) : await supabase.from('promo_codes').insert(row)
  if (error) return fail(dbError(error))
  revalidatePath('/admin/promotions')
  return ok(id ? 'Code mis à jour.' : `Code ${code} créé.`)
}

export async function deletePromo(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const { error } = await supabase.from('promo_codes').delete().eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  revalidatePath('/admin/promotions')
  return ok('Code supprimé.')
}

// --- Clientes & messages ---------------------------------------------------------------

export async function saveClient(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const first = str(fd, 'first_name')
  const last = str(fd, 'last_name')
  if (!first || !last) return fail('Prénom et nom obligatoires.')
  const { error } = await supabase
    .from('clients')
    .update({ first_name: first, last_name: last, email: str(fd, 'email').toLowerCase() || null, phone: optStr(fd, 'phone'), notes: optStr(fd, 'notes') })
    .eq('id', str(fd, 'id'))
  if (error) return fail(dbError(error))
  revalidatePath('/admin', 'layout')
  return ok('Fiche cliente enregistrée.')
}

export async function markMessage(_: ActionResult, fd: FormData): Promise<ActionResult> {
  const { supabase } = await requireAdmin()
  const id = str(fd, 'id')
  const { error } =
    str(fd, 'op') === 'delete'
      ? await supabase.from('contact_messages').delete().eq('id', id)
      : await supabase.from('contact_messages').update({ read: str(fd, 'op') !== 'unread' }).eq('id', id)
  if (error) return fail(dbError(error))
  revalidatePath('/admin', 'layout')
  return ok()
}
