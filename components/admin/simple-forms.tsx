'use client'

import { useState } from 'react'
import { ActionForm, ConfirmSubmit, Field, Submit, Toggle, inputCls } from './ui'
import { ImageInput } from './image-input'
import { FINISHES } from '@/components/ui/visual'
import { saveClient, markMessage, savePromo, deletePromo, saveGalleryItem, deleteGalleryItem, saveTestimonial, deleteTestimonial, saveFaq, deleteFaq, saveHomeContent } from '@/app/admin/_actions/content'
import { saveCategory, deleteCategory, saveService, deleteService, saveOption, deleteOption } from '@/app/admin/_actions/catalog'
import { addWorkingHours, deleteWorkingHours, addTimeOff, deleteTimeOff, saveBookingRules } from '@/app/admin/_actions/availability'
import { saveSettings, changePassword } from '@/app/admin/_actions/settings'
import type { ActionResult } from '@/lib/admin'
import type { Category, Client, Faq, GalleryItem, PromoCode, Service, ServiceOption, Settings, Testimonial } from '@/lib/types'

type Action = (prev: ActionResult, fd: FormData) => Promise<ActionResult>
const euros = (c: number) => (c / 100).toString()

export function DeleteButton({ action, id, label = 'Supprimer', confirm = 'Confirmer la suppression' }: { action: Action; id: string; label?: string; confirm?: string }) {
  return (
    <ActionForm action={action}>
      <input type="hidden" name="id" value={id} />
      <ConfirmSubmit confirm={confirm}>{label}</ConfirmSubmit>
    </ActionForm>
  )
}

function FinishSelect({ defaultValue }: { defaultValue?: string }) {
  return (
    <Field label="Visuel de remplacement" hint="Affiché tant qu’aucune photo n’est ajoutée.">
      <select name="finish" defaultValue={defaultValue ?? 'cerise'} className={inputCls}>
        {Object.entries(FINISHES).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </Field>
  )
}

// --- Clientes ------------------------------------------------------------------------------

export function ClientForm({ client }: { client: Client }) {
  return (
    <ActionForm action={saveClient} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="id" value={client.id} />
      <Field label="Prénom">
        <input name="first_name" defaultValue={client.first_name} required className={inputCls} />
      </Field>
      <Field label="Nom">
        <input name="last_name" defaultValue={client.last_name} required className={inputCls} />
      </Field>
      <Field label="Téléphone">
        <input name="phone" type="tel" defaultValue={client.phone ?? ''} className={inputCls} />
      </Field>
      <Field label="E-mail">
        <input name="email" type="email" defaultValue={client.email ?? ''} className={inputCls} />
      </Field>
      <Field label="Notes privées" hint="Allergies, forme préférée, teintes, remarques…" className="sm:col-span-2">
        <textarea name="notes" defaultValue={client.notes ?? ''} rows={4} className={inputCls} />
      </Field>
      <div className="sm:col-span-2">
        <Submit>Enregistrer</Submit>
      </div>
    </ActionForm>
  )
}

// --- Catalogue -------------------------------------------------------------------------------

export function CategoryForm({ category }: { category?: Category }) {
  return (
    <ActionForm action={saveCategory} className="grid gap-3 sm:grid-cols-[1fr_1.5fr_5rem_auto] sm:items-end" resetOnSuccess={!category}>
      {category && <input type="hidden" name="id" value={category.id} />}
      <Field label="Nom">
        <input name="name" defaultValue={category?.name} required className={inputCls} />
      </Field>
      <Field label="Description">
        <input name="description" defaultValue={category?.description ?? ''} className={inputCls} />
      </Field>
      <Field label="Ordre">
        <input name="position" type="number" defaultValue={category?.position ?? 0} className={inputCls} />
      </Field>
      <div className="flex items-center gap-3 pb-0.5">
        {category && (
          <label className="flex items-center gap-1.5 text-sm">
            <input type="checkbox" name="active" defaultChecked={category.active} className="accent-[#4a0e1c]" /> Visible
          </label>
        )}
        <Submit variant={category ? 'ghost' : 'primary'}>{category ? 'Enregistrer' : 'Ajouter'}</Submit>
      </div>
    </ActionForm>
  )
}

export function DeleteCategory({ id }: { id: string }) {
  return <DeleteButton action={deleteCategory} id={id} label="Supprimer la catégorie" />
}

export function ServiceForm({ service, categories }: { service?: Service; categories: Category[] }) {
  return (
    <ActionForm action={saveService} className="grid gap-5 md:grid-cols-[14rem_1fr]">
      {service && <input type="hidden" name="id" value={service.id} />}
      <div className="space-y-4">
        <ImageInput name="image_url" defaultValue={service?.image_url} folder="prestations" label="Photo illustrative" />
        <FinishSelect defaultValue={service?.finish} />
      </div>
      <div className="grid content-start gap-4 sm:grid-cols-2">
        <Field label="Nom de la prestation" className="sm:col-span-2">
          <input name="name" defaultValue={service?.name} required className={inputCls} />
        </Field>
        <Field label="Catégorie">
          <select name="category_id" defaultValue={service?.category_id ?? ''} className={inputCls}>
            <option value="">Sans catégorie</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Ordre d’affichage">
          <input name="position" type="number" defaultValue={service?.position ?? 0} className={inputCls} />
        </Field>
        <Field label="Prix" hint="Ex. : 85 ou 72.50">
          <input name="price" inputMode="decimal" defaultValue={service ? euros(service.price_cents) : ''} required className={inputCls} />
        </Field>
        <Field label="Durée (minutes)" hint="Sert à calculer les créneaux disponibles.">
          <input name="duration_minutes" type="number" min={5} step={5} defaultValue={service?.duration_minutes ?? 60} required className={inputCls} />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <textarea name="description" defaultValue={service?.description ?? ''} rows={4} className={inputCls} />
        </Field>
        <div className="space-y-3 sm:col-span-2">
          <Toggle name="active" defaultChecked={service?.active ?? true} label="Réservable en ligne" hint="Désactivez pour la masquer sans la supprimer." />
          <Toggle name="popular" defaultChecked={service?.popular ?? false} label="Mettre en avant sur l’accueil" />
        </div>
        <div className="sm:col-span-2">
          <Submit>{service ? 'Enregistrer' : 'Créer la prestation'}</Submit>
        </div>
      </div>
    </ActionForm>
  )
}

export function DeleteService({ id }: { id: string }) {
  return <DeleteButton action={deleteService} id={id} label="Supprimer la prestation" />
}

export function OptionForm({ serviceId, option }: { serviceId: string; option?: ServiceOption }) {
  return (
    <ActionForm action={saveOption} className="grid gap-3 sm:grid-cols-[1.6fr_1fr_1fr_4.5rem_auto] sm:items-end" resetOnSuccess={!option}>
      <input type="hidden" name="service_id" value={serviceId} />
      {option && <input type="hidden" name="id" value={option.id} />}
      <Field label="Option">
        <input name="name" defaultValue={option?.name} required placeholder="Ex. : French" className={inputCls} />
      </Field>
      <Field label="Supplément">
        <input name="price" inputMode="decimal" defaultValue={option ? euros(option.price_cents) : ''} className={inputCls} />
      </Field>
      <Field label="Minutes en plus">
        <input name="duration_minutes" type="number" min={0} step={5} defaultValue={option?.duration_minutes ?? 0} className={inputCls} />
      </Field>
      <Field label="Ordre">
        <input name="position" type="number" defaultValue={option?.position ?? 0} className={inputCls} />
      </Field>
      <div className="flex items-center gap-3 pb-0.5">
        {option && (
          <label className="flex items-center gap-1.5 text-sm">
            <input type="checkbox" name="active" defaultChecked={option.active} className="accent-[#4a0e1c]" /> Active
          </label>
        )}
        <Submit variant={option ? 'ghost' : 'primary'}>{option ? 'OK' : 'Ajouter'}</Submit>
      </div>
    </ActionForm>
  )
}

export function DeleteOption({ id }: { id: string }) {
  return <DeleteButton action={deleteOption} id={id} />
}

// --- Disponibilités ----------------------------------------------------------------------------

const DAYS = [
  [1, 'Lun'],
  [2, 'Mar'],
  [3, 'Mer'],
  [4, 'Jeu'],
  [5, 'Ven'],
  [6, 'Sam'],
  [0, 'Dim'],
] as const

export function WorkingHoursForm() {
  return (
    <ActionForm action={addWorkingHours} className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {DAYS.map(([v, l]) => (
          <label key={v} className="cursor-pointer">
            <input type="checkbox" name="weekday" value={v} className="peer sr-only" />
            <span className="block rounded-full border border-nude bg-white px-3.5 py-1.5 text-sm peer-checked:border-laque peer-checked:bg-laque peer-checked:text-lait">
              {l}
            </span>
          </label>
        ))}
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="De">
          <input type="time" name="start_time" defaultValue="09:00" step={300} required className={inputCls} />
        </Field>
        <Field label="À">
          <input type="time" name="end_time" defaultValue="18:00" step={300} required className={inputCls} />
        </Field>
        <Submit>Ajouter la plage</Submit>
      </div>
    </ActionForm>
  )
}

export function DeleteHours({ id }: { id: string }) {
  return <DeleteButton action={deleteWorkingHours} id={id} label="Retirer" confirm="Retirer ?" />
}

export function TimeOffForm() {
  const [kind, setKind] = useState<'block' | 'closure' | 'vacation'>('block')
  return (
    <ActionForm action={addTimeOff} className="space-y-4" resetOnSuccess>
      <div className="inline-flex max-w-full flex-wrap rounded-[1.25rem] border border-nude bg-white p-1">
        {(
          [
            ['block', 'Heures'],
            ['closure', 'Journée'],
            ['vacation', 'Vacances'],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            className={`rounded-full px-4 py-1.5 text-sm ${kind === k ? 'bg-laque text-lait' : 'text-encre/75'}`}
          >
            {l}
          </button>
        ))}
      </div>
      <input type="hidden" name="kind" value={kind} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={kind === 'vacation' ? 'Du' : 'Date'}>
          <input type="date" name="start_date" required className={inputCls} />
        </Field>
        {kind === 'vacation' && (
          <Field label="Au (inclus)">
            <input type="date" name="end_date" required className={inputCls} />
          </Field>
        )}
        {kind === 'block' && (
          <>
            <Field label="De">
              <input type="time" name="start_time" step={300} required className={inputCls} />
            </Field>
            <Field label="À">
              <input type="time" name="end_time" step={300} required className={inputCls} />
            </Field>
          </>
        )}
      </div>
      <Field label="Motif (privé)">
        <input name="reason" placeholder="Ex. : formation, rendez-vous médical" className={inputCls} />
      </Field>
      <Submit>Bloquer</Submit>
    </ActionForm>
  )
}

export function DeleteTimeOff({ id }: { id: string }) {
  return <DeleteButton action={deleteTimeOff} id={id} label="Retirer" confirm="Retirer ?" />
}

export function BookingRulesForm({ s }: { s: Settings }) {
  return (
    <ActionForm action={saveBookingRules} className="grid gap-4 sm:grid-cols-2">
      <Field label="Intervalle entre les créneaux proposés (min)" hint="Ex. : 30 → 9:00, 9:30, 10:00…">
        <select name="slot_interval_minutes" defaultValue={s.slot_interval_minutes} className={inputCls}>
          {[10, 15, 20, 30, 45, 60].map((n) => (
            <option key={n} value={n}>
              {n} minutes
            </option>
          ))}
        </select>
      </Field>
      <Field label="Battement entre deux clientes (min)" hint="Temps de nettoyage et de préparation.">
        <input name="buffer_minutes" type="number" min={0} max={240} step={5} defaultValue={s.buffer_minutes} className={inputCls} />
      </Field>
      <Field label="Délai minimum avant un rendez-vous (heures)" hint="Ex. : 12 → impossible de réserver pour dans 2 h.">
        <input name="min_notice_hours" type="number" min={0} max={336} defaultValue={s.min_notice_hours} className={inputCls} />
      </Field>
      <Field label="Réservation possible jusqu’à (jours à l’avance)">
        <input name="max_advance_days" type="number" min={1} max={365} defaultValue={s.max_advance_days} className={inputCls} />
      </Field>
      <div className="sm:col-span-2">
        <Submit>Enregistrer les règles</Submit>
      </div>
    </ActionForm>
  )
}

// --- Codes promo -----------------------------------------------------------------------------

export function PromoForm({ promo, tzDates }: { promo?: PromoCode; tzDates?: { start: string; end: string } }) {
  const [type, setType] = useState(promo?.discount_type ?? 'percent')
  return (
    <ActionForm action={savePromo} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" resetOnSuccess={!promo}>
      {promo && <input type="hidden" name="id" value={promo.id} />}
      <Field label="Code">
        <input name="code" defaultValue={promo?.code} required placeholder="BIENVENUE10" className={`${inputCls} uppercase`} />
      </Field>
      <Field label="Type de remise">
        <select name="discount_type" value={type} onChange={(e) => setType(e.target.value as 'percent' | 'fixed')} className={inputCls}>
          <option value="percent">Pourcentage</option>
          <option value="fixed">Montant fixe</option>
        </select>
      </Field>
      <Field label={type === 'percent' ? 'Remise (%)' : 'Remise (montant)'}>
        <input
          name="discount_value"
          inputMode="decimal"
          defaultValue={promo ? (promo.discount_type === 'fixed' ? euros(promo.discount_value) : promo.discount_value) : ''}
          required
          className={inputCls}
        />
      </Field>
      <Field label="Montant minimum" hint="Vide = aucun">
        <input name="min_amount" inputMode="decimal" defaultValue={promo?.min_amount_cents ? euros(promo.min_amount_cents) : ''} className={inputCls} />
      </Field>
      <Field label="Utilisations max." hint="Vide = illimité">
        <input name="max_uses" type="number" min={1} defaultValue={promo?.max_uses ?? ''} className={inputCls} />
      </Field>
      <Field label="Valable du">
        <input name="starts_at" type="date" defaultValue={tzDates?.start ?? ''} className={inputCls} />
      </Field>
      <Field label="Au (inclus)">
        <input name="ends_at" type="date" defaultValue={tzDates?.end ?? ''} className={inputCls} />
      </Field>
      <Field label="Note (privée)">
        <input name="description" defaultValue={promo?.description ?? ''} className={inputCls} />
      </Field>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-4">
        {promo && <Toggle name="active" defaultChecked={promo.active} label="Code actif" />}
        <Submit>{promo ? 'Enregistrer' : 'Créer le code'}</Submit>
      </div>
    </ActionForm>
  )
}

export function DeletePromo({ id }: { id: string }) {
  return <DeleteButton action={deletePromo} id={id} />
}

// --- Contenus ------------------------------------------------------------------------------

export function HomeContentForm({ s }: { s: Settings }) {
  const fingers = ['Auriculaire', 'Annulaire', 'Majeur', 'Index', 'Pouce']
  return (
    <ActionForm action={saveHomeContent} className="space-y-8">
      <div className="grid gap-4">
        <Field label="Titre principal">
          <textarea name="hero_title" defaultValue={s.hero_title ?? ''} rows={2} className={inputCls} />
        </Field>
        <Field label="Texte d’introduction">
          <textarea name="hero_subtitle" defaultValue={s.hero_subtitle ?? ''} rows={3} className={inputCls} />
        </Field>
      </div>
      <div>
        <p className="text-sm font-medium">Les cinq ongles de l’accueil</p>
        <p className="mb-3 text-xs text-brume">Une photo par ongle (gros plan d’une pose). Sans photo, une finition dessinée s’affiche.</p>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {fingers.map((f, i) => (
            <ImageInput key={f} name={`hero_image_${i}`} defaultValue={s.hero_images?.[i]} folder="accueil" label={f} aspect="aspect-[10/16]" />
          ))}
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
        <ImageInput name="about_image_url" defaultValue={s.about_image_url} folder="atelier" label="Photo de l’atelier ou portrait" />
        <div className="grid content-start gap-4">
          <Field label="Titre de la section atelier">
            <input name="about_title" defaultValue={s.about_title ?? ''} className={inputCls} />
          </Field>
          <Field label="Présentation" hint="Laissez une ligne vide pour créer un nouveau paragraphe.">
            <textarea name="about_text" defaultValue={s.about_text ?? ''} rows={8} className={inputCls} />
          </Field>
        </div>
      </div>
      <Field label="Description pour Google" hint="Une ou deux phrases, 160 caractères environ.">
        <textarea name="seo_description" defaultValue={s.seo_description ?? ''} rows={2} maxLength={300} className={inputCls} />
      </Field>
      <Submit>Enregistrer l’accueil</Submit>
    </ActionForm>
  )
}

export function GalleryItemForm({ item }: { item?: GalleryItem }) {
  return (
    <ActionForm action={saveGalleryItem} className="space-y-3" resetOnSuccess={!item}>
      {item && <input type="hidden" name="id" value={item.id} />}
      <ImageInput name="image_url" defaultValue={item?.image_url} folder="galerie" label={item ? 'Photo' : 'Nouvelle photo'} />
      <Field label="Légende">
        <input name="caption" defaultValue={item?.caption ?? ''} className={inputCls} />
      </Field>
      <div className="grid grid-cols-[1fr_5rem] gap-3">
        <FinishSelect defaultValue={item?.finish} />
        <Field label="Ordre">
          <input name="position" type="number" defaultValue={item?.position ?? 0} className={inputCls} />
        </Field>
      </div>
      <Toggle name="featured" defaultChecked={item?.featured ?? true} label="Afficher sur l’accueil" />
      <Submit variant={item ? 'ghost' : 'primary'}>{item ? 'Enregistrer' : 'Ajouter à la galerie'}</Submit>
    </ActionForm>
  )
}

export function DeleteGalleryItem({ id }: { id: string }) {
  return <DeleteButton action={deleteGalleryItem} id={id} label="Retirer" />
}

export function TestimonialForm({ t }: { t?: Testimonial }) {
  return (
    <ActionForm action={saveTestimonial} className="grid gap-3 sm:grid-cols-2" resetOnSuccess={!t}>
      {t && <input type="hidden" name="id" value={t.id} />}
      <Field label="Prénom (et initiale)">
        <input name="author" defaultValue={t?.author} required placeholder="Sarah M." className={inputCls} />
      </Field>
      <Field label="Prestation">
        <input name="service" defaultValue={t?.service ?? ''} className={inputCls} />
      </Field>
      <Field label="Avis" className="sm:col-span-2">
        <textarea name="text" defaultValue={t?.text} required rows={3} className={inputCls} />
      </Field>
      <Field label="Note">
        <select name="rating" defaultValue={t?.rating ?? 5} className={inputCls}>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} étoile{n > 1 ? 's' : ''}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Ordre">
        <input name="position" type="number" defaultValue={t?.position ?? 0} className={inputCls} />
      </Field>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <Toggle name="active" defaultChecked={t?.active ?? true} label="Publié sur le site" />
        <Submit variant={t ? 'ghost' : 'primary'}>{t ? 'Enregistrer' : 'Ajouter l’avis'}</Submit>
      </div>
    </ActionForm>
  )
}

export function DeleteTestimonial({ id }: { id: string }) {
  return <DeleteButton action={deleteTestimonial} id={id} />
}

export function FaqForm({ f }: { f?: Faq }) {
  return (
    <ActionForm action={saveFaq} className="grid gap-3" resetOnSuccess={!f}>
      {f && <input type="hidden" name="id" value={f.id} />}
      <Field label="Question">
        <input name="question" defaultValue={f?.question} required className={inputCls} />
      </Field>
      <Field label="Réponse">
        <textarea name="answer" defaultValue={f?.answer} required rows={3} className={inputCls} />
      </Field>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Ordre" className="w-24">
          <input name="position" type="number" defaultValue={f?.position ?? 0} className={inputCls} />
        </Field>
        {f && <Toggle name="active" defaultChecked={f.active} label="Publiée" />}
        <Submit variant={f ? 'ghost' : 'primary'}>{f ? 'Enregistrer' : 'Ajouter la question'}</Submit>
      </div>
    </ActionForm>
  )
}

export function DeleteFaq({ id }: { id: string }) {
  return <DeleteButton action={deleteFaq} id={id} />
}

// --- Messages ---------------------------------------------------------------------------------

export function MessageActions({ id, read }: { id: string; read: boolean }) {
  return (
    <div className="flex gap-2">
      <ActionForm action={markMessage}>
        <input type="hidden" name="id" value={id} />
        <Submit variant="ghost" name="op" value={read ? 'unread' : 'read'}>
          {read ? 'Marquer non lu' : 'Marquer comme lu'}
        </Submit>
      </ActionForm>
      <ActionForm action={markMessage}>
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="op" value="delete" />
        <ConfirmSubmit confirm="Supprimer ?">Supprimer</ConfirmSubmit>
      </ActionForm>
    </div>
  )
}

// --- Paramètres -------------------------------------------------------------------------------

export function SettingsForm({ section, children }: { section: string; children: React.ReactNode }) {
  return (
    <ActionForm action={saveSettings} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="section" value={section} />
      {children}
      <div className="sm:col-span-2">
        <Submit>Enregistrer</Submit>
      </div>
    </ActionForm>
  )
}

export function DepositFields({ s, stripeReady }: { s: Settings; stripeReady: boolean }) {
  const [type, setType] = useState(s.deposit_type)
  return (
    <>
      <div className="sm:col-span-2">
        <Toggle
          name="deposit_enabled"
          defaultChecked={s.deposit_enabled}
          label="Demander un acompte en ligne"
          hint={stripeReady ? 'Paiement sécurisé par Stripe (carte, Apple Pay, TWINT selon votre compte).' : 'Stripe n’est pas encore configuré : l’acompte restera inactif.'}
        />
      </div>
      <Field label="Type">
        <select name="deposit_type" value={type} onChange={(e) => setType(e.target.value as 'percent' | 'fixed')} className={inputCls}>
          <option value="percent">Pourcentage du total</option>
          <option value="fixed">Montant fixe</option>
        </select>
      </Field>
      <Field label={type === 'percent' ? 'Pourcentage (%)' : `Montant (${s.currency})`}>
        <input
          name="deposit_value"
          inputMode="decimal"
          defaultValue={s.deposit_type === 'fixed' ? euros(s.deposit_value) : s.deposit_value}
          className={inputCls}
        />
      </Field>
      <div className="sm:col-span-2">
        <Toggle name="deposit_refundable" defaultChecked={s.deposit_refundable} label="Rembourser l’acompte si la cliente annule dans les délais" />
      </div>
    </>
  )
}

export function PasswordForm() {
  return (
    <ActionForm action={changePassword} className="grid gap-4 sm:grid-cols-2" resetOnSuccess>
      <Field label="Nouveau mot de passe" hint="10 caractères minimum.">
        <input name="password" type="password" autoComplete="new-password" required minLength={10} className={inputCls} />
      </Field>
      <Field label="Confirmer">
        <input name="confirm" type="password" autoComplete="new-password" required className={inputCls} />
      </Field>
      <div className="sm:col-span-2">
        <Submit>Changer le mot de passe</Submit>
      </div>
    </ActionForm>
  )
}
