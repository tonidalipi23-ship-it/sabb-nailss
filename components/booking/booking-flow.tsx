'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft, CircleAlert, Clock, LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { capitalize, formatDate, formatDuration, toLocalDate, toLocalTime } from '@/lib/format'
import { shortPrice } from '@/lib/rules'
import { Price } from '@/components/site/price'
import { Sparkle } from '@/components/site/sparkle'
import type { Category, Service } from '@/lib/types'
import { InspirationPicker } from './inspiration-picker'
import { uploadInspirations } from '@/lib/inspiration'
import { Visual } from '@/components/ui/visual'

export type BookingConfig = {
  currency: string
  locale: string
  timezone: string
  maxAdvanceDays: number
  cancellationHours: number
  autoConfirm: boolean
  deposit: { enabled: boolean; type: 'percent' | 'fixed'; value: number }
  paymentMethods: string | null
  reminder?: string | null
  latePolicy?: string | null
}

type Props = { categories: Category[]; services: Service[]; initialSlug?: string; config: BookingConfig }

type Contact = { firstName: string; lastName: string; email: string; phone: string; notes: string }
type AppliedPromo = { code: string; discount: number; total: number; deposit: number }

const STEPS = ['Prestation', 'Date et heure', 'Coordonnées', 'Confirmation']
const STORAGE_KEY = 'sabb-nailss:coordonnees'
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const ease = [0.22, 1, 0.36, 1] as const

// Sous le titre « Poses complètes », « Pose complète XS-S-M » devient « XS-S-M ».
const shortName = (name: string) => name.replace(/^(pose complète|remplissage)\s+/i, '')

export function BookingFlow({ categories, services, initialSlug, config }: Props) {
  const router = useRouter()
  const tz = config.timezone
  const money = (c: number) => shortPrice(c, config.currency, config.locale)

  // --- Étape 1 : prestation ------------------------------------------------
  const initial = services.find((s) => s.slug === initialSlug)
  // Prestation choisie depuis les tarifs : on montre d'abord ses suppléments (nail art…) s'il y en a.
  const [step, setStep] = useState(initial && !(initial.service_options ?? []).length ? 1 : 0)
  const [serviceId, setServiceId] = useState<string | null>(initial?.id ?? null)
  const [optionIds, setOptionIds] = useState<string[]>([])
  const service = services.find((s) => s.id === serviceId) ?? null
  const options = service?.service_options ?? []
  const chosenOptions = options.filter((o) => optionIds.includes(o.id))
  const duration = (service?.duration_minutes ?? 0) + chosenOptions.reduce((n, o) => n + o.duration_minutes, 0)
  const subtotal = (service?.price_cents ?? 0) + chosenOptions.reduce((n, o) => n + o.price_cents, 0)

  // --- Étape 2 : date et heure ------------------------------------------------
  type BoardSlot = { starts_at: string; available: boolean }
  const [board, setBoard] = useState<BoardSlot[] | null>(null)
  const [slot, setSlot] = useState<string | null>(null)
  const [slotError, setSlotError] = useState<string | null>(null)
  const optionKey = optionIds.slice().sort().join(',')

  // --- Étape 3 : coordonnées -------------------------------------------------
  const [contact, setContact] = useState<Contact>({ firstName: '', lastName: '', email: '', phone: '', notes: '' })
  const [terms, setTerms] = useState(false)
  const [touched, setTouched] = useState(false)
  const [promoInput, setPromoInput] = useState('')
  const [promo, setPromo] = useState<AppliedPromo | null>(null)
  const [promoState, setPromoState] = useState<{ loading: boolean; error: string | null }>({ loading: false, error: null })

  // --- Envoi -------------------------------------------------------------------
  const [submitting, setSubmitting] = useState(false)
  const [inspiration, setInspiration] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [demoDone, setDemoDone] = useState(false)

  // Une erreur d'envoi est toujours amenée à l'écran (sinon cachée sous la barre mobile).
  useEffect(() => {
    if (submitError) document.getElementById('erreur-envoi')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [submitError])

  const total = promo ? promo.total : subtotal
  const deposit = promo
    ? promo.deposit
    : (() => {
        if (!config.deposit.enabled || total <= 0) return 0
        const d = config.deposit.type === 'percent' ? Math.round((total * config.deposit.value) / 100) : Math.min(config.deposit.value, total)
        return d < 50 ? 0 : d
      })()

  // Coordonnées mémorisées sur l'appareil pour les prochaines réservations.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) setContact((c) => ({ ...c, ...JSON.parse(saved), notes: '' }))
    } catch {}
  }, [])

  // Toute modification de la prestation invalide le créneau et le code promo.
  useEffect(() => {
    setSlot(null)
    setBoard(null)
    setPromo(null)
  }, [serviceId, optionKey])

  // Horaires posés par l'atelier : libres ou déjà pris (grisés).
  const loadBoard = useCallback(async () => {
    if (!serviceId) return
    const res = await fetch(`/api/availability?service=${serviceId}&options=${optionKey}&board=1`, { cache: 'no-store' }).catch(() => null)
    const body = await res?.json().catch(() => null)
    if (!res?.ok) {
      setBoard([])
      return setSlotError(body?.error ?? 'Les horaires ne se chargent pas. Vérifiez votre connexion.')
    }
    setSlotError(null)
    setBoard(body.board as BoardSlot[])
    setSlot((cur) => (cur && (body.board as BoardSlot[]).some((b) => b.starts_at === cur && b.available) ? cur : null))
  }, [serviceId, optionKey])

  useEffect(() => {
    if (step === 1) loadBoard()
  }, [step, loadBoard])

  // Horaires rafraîchis quand la cliente revient sur l'onglet.
  useEffect(() => {
    const onFocus = () => step === 1 && loadBoard()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [step, loadBoard])

  const byDay = useMemo(() => {
    const g = new Map<string, BoardSlot[]>()
    for (const b of board ?? []) {
      const d = toLocalDate(b.starts_at, tz)
      if (!g.has(d)) g.set(d, [])
      g.get(d)!.push(b)
    }
    return [...g]
  }, [board, tz])

  // --- Validation ---------------------------------------------------------------
  const contactErrors = {
    firstName: !contact.firstName.trim() && 'Indiquez votre prénom.',
    lastName: !contact.lastName.trim() && 'Indiquez votre nom.',
    email: !EMAIL.test(contact.email.trim()) && 'Adresse e-mail invalide.',
    phone: contact.phone.replace(/\D/g, '').length < 8 && 'Numéro de téléphone incomplet.',
    terms: !terms && 'Merci d’accepter les conditions de réservation.',
  }
  const contactValid = !Object.values(contactErrors).some(Boolean)
  const canContinue = [!!service, !!slot, true, true][step]

  function next() {
    if (step === 2 && !contactValid) return setTouched(true)
    if (step === 2) {
      try {
        const { notes: _n, ...keep } = contact
        localStorage.setItem(STORAGE_KEY, JSON.stringify(keep))
      } catch {}
    }
    if (step < 3) {
      setStep(step + 1)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else submit()
  }

  async function applyPromo() {
    if (!serviceId || !promoInput.trim()) return
    setPromoState({ loading: true, error: null })
    const res = await fetch('/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ serviceId, optionIds, promoCode: promoInput.trim() }),
    }).catch(() => null)
    const body = await res?.json().catch(() => null)
    if (!res?.ok || body?.promoMessage) {
      setPromo(null)
      return setPromoState({ loading: false, error: body?.promoMessage ?? body?.error ?? 'Code non vérifiable pour le moment.' })
    }
    const q = body.quote
    setPromo({ code: q.promo_code, discount: q.discount_cents, total: q.total_cents, deposit: q.deposit_cents })
    setPromoState({ loading: false, error: null })
  }

  async function submit() {
    if (!service || !slot) return
    setSubmitting(true)
    setSubmitError(null)
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceId: service.id,
        optionIds,
        startsAt: slot,
        firstName: contact.firstName.trim(),
        lastName: contact.lastName.trim(),
        email: contact.email.trim(),
        phone: contact.phone.trim(),
        notes: contact.notes.trim() || undefined,
        promoCode: promo?.code ?? undefined,
        acceptTerms: terms,
      }),
    }).catch(() => null)
    const body = await res?.json().catch(() => null)

    // Rendez-vous enregistré : on envoie ensuite les photos d'inspiration.
    if (res?.ok && body?.token && body.token !== 'demo' && inspiration.length > 0) {
      setUploading(true)
      await uploadInspirations(body.token, inspiration)
    }

    if (res?.ok && body?.paymentUrl) {
      window.location.href = body.paymentUrl
      return
    }
    if (res?.ok && body?.token === 'demo') {
      setSubmitting(false)
      setDemoDone(true)
      return
    }
    if (res?.ok && body?.token) {
      router.push(`/reservation/${body.token}?nouveau=1`)
      return
    }
    setSubmitting(false)
    if (body?.code === 'SLOT_UNAVAILABLE') {
      setSlot(null)
      setStep(1)
      setSlotError(body.error)
      loadBoard()
      return
    }
    if (body?.code?.startsWith?.('PROMO')) {
      setPromo(null)
      setStep(2)
      setPromoState({ loading: false, error: body.error })
      return
    }
    setSubmitError(body?.error ?? 'La connexion a été interrompue. Vérifiez votre réseau et réessayez.')
  }

  // Prestations rangées par type (Poses, Remplissage…), dans l'ordre de l'admin.
  const groups = [
    ...categories.map((c) => ({ id: c.id, name: c.name, items: services.filter((s) => s.category_id === c.id) })),
    { id: 'autres', name: 'Autres', items: services.filter((s) => !categories.some((c) => c.id === s.category_id)) },
  ].filter((g) => g.items.length > 0)
  const field = (k: keyof Contact) => ({
    value: contact[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setContact((c) => ({ ...c, [k]: e.target.value })),
  })
  const err = (k: keyof typeof contactErrors) =>
    touched && contactErrors[k] ? (
      <p className="mt-1.5 text-sm text-alerte" role="alert">
        {contactErrors[k]}
      </p>
    ) : null

  if (demoDone) {
    return (
      <div className="mx-auto max-w-xl rounded-[2rem] bg-perle p-8 text-center ring-1 ring-nude md:p-12">
        <span className="mx-auto grid size-16 place-items-center rounded-full bg-laque text-or">
          <Check className="size-7" />
        </span>
        <h2 className="display-md mt-6">Réservation simulée</h2>
        <p className="mt-3 text-encre/75">
          En mode aperçu, rien n’est enregistré. Une fois Supabase connecté, la cliente arrive ici sur sa page de confirmation et reçoit
          l’e-mail récapitulatif.
        </p>
        <Link href="/" className="btn-laque mt-8">
          Retour à l’accueil
        </Link>
      </div>
    )
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
      <div className="min-w-0 pb-36 lg:pb-0">
        {/* Étapes */}
        <ol className="mb-10 grid grid-cols-4 gap-2.5" aria-label="Étapes de réservation">
          {STEPS.map((label, i) => {
            const done = i < step
            return (
              <li key={label}>
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => setStep(i)}
                  className="group w-full text-left disabled:cursor-default"
                  aria-current={i === step ? 'step' : undefined}
                >
                  <span className="block h-[3px] overflow-hidden rounded-full bg-nude">
                    <span
                      className="block h-full origin-left rounded-full bg-laque transition-transform duration-700 ease-[var(--ease-gel)]"
                      style={{ transform: `scaleX(${i <= step ? 1 : 0})` }}
                    />
                  </span>
                  <span className={cn('mt-2.5 hidden items-baseline gap-1.5 text-[0.82rem] sm:flex', i === step ? 'font-medium text-laque' : 'text-brume', done && 'group-hover:text-laque')}>
                    <span className="font-display italic text-[0.95rem]">{i + 1}</span> {label}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <p className="-mt-6 mb-8 text-[0.92rem] text-brume sm:hidden">
          Étape {step + 1} sur 4 : <span className="font-medium text-laque">{STEPS[step]}</span>
        </p>

        <AnimatePresence mode="wait" initial={false}>
          <motion.section
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.35, ease }}
          >
            {step === 0 && (
              <div>
                <h2 className="display-md mb-7 text-laque">Quelle prestation ?</h2>
                <div className="space-y-10" role="radiogroup" aria-label="Prestations">
                  {groups.map((g) => (
                  <div key={g.id}>
                  {groups.length > 1 && (
                    <h3 className="legende mb-4 flex items-center gap-4 text-[1.15rem] text-brume">
                      {g.name}
                      <span aria-hidden className="h-px flex-1 bg-nude" />
                    </h3>
                  )}
                  <div className="space-y-3">
                  {g.items.map((s) => {
                    const selected = s.id === serviceId
                    return (
                      <div
                        key={s.id}
                        className={cn(
                          'rounded-[1.5rem] border bg-perle transition duration-500 ease-[var(--ease-gel)]',
                          selected
                            ? 'border-laque shadow-[var(--shadow-flottant)]'
                            : 'border-nude/70 hover:-translate-y-0.5 hover:border-or/50 hover:shadow-[0_18px_40px_-28px_rgb(42_30_25/0.45)]',
                        )}
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`${s.name}, ${money(s.price_cents)}, ${formatDuration(s.duration_minutes)}`}
                          onClick={() => {
                            if (!selected) {
                              setServiceId(s.id)
                              setOptionIds([])
                            }
                          }}
                          className="flex w-full items-center gap-4 p-4 text-left sm:p-5"
                        >
                          <Visual
                            src={s.image_url}
                            finish={s.finish}
                            nail={!s.image_url}
                            sizes="64px"
                            className={s.image_url ? 'size-16 shrink-0 rounded-[1rem]' : 'h-12 w-8 shrink-0'}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-[1.08rem] font-medium leading-snug text-encre">{groups.length > 1 ? shortName(s.name) : s.name}</span>
                            <span className="mt-1 flex items-center gap-1.5 text-[0.9rem] text-brume">
                              <Clock className="size-3.5" aria-hidden /> {formatDuration(s.duration_minutes)}
                            </span>
                          </span>
                          <Price
                            value={money(s.price_cents)}
                            className="shrink-0 font-display text-[1.45rem] leading-none font-semibold text-laque tabular-nums [font-variation-settings:'opsz'_18]"
                          />
                          <span
                            className={cn(
                              'grid size-6 shrink-0 place-items-center rounded-full border transition duration-300',
                              selected ? 'scale-110 border-laque bg-laque text-or' : 'border-nude',
                            )}
                            aria-hidden
                          >
                            {selected && <Check className="size-3.5" strokeWidth={2.5} />}
                          </span>
                        </button>
                        <AnimatePresence initial={false}>
                          {selected && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.35, ease }}
                              className="overflow-hidden"
                            >
                              <div className="border-t border-nude px-4 pt-4 pb-5 sm:px-5">
                                {s.description && <p className="text-[0.95rem] text-encre/80">{s.description}</p>}
                                {options.length > 0 && (
                                  <fieldset className="mt-4">
                                    <legend className="legende mb-2.5 text-[1.02rem] text-brume">Envie d’un supplément ?</legend>
                                    <div className="space-y-2">
                                      {options.map((o) => {
                                        const on = optionIds.includes(o.id)
                                        return (
                                          <label
                                            key={o.id}
                                            className={cn(
                                              'flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition',
                                              on ? 'border-laque bg-lait' : 'border-nude hover:border-or/60',
                                            )}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={on}
                                              onChange={() => setOptionIds((ids) => (on ? ids.filter((x) => x !== o.id) : [...ids, o.id]))}
                                              className="size-4 accent-laque"
                                            />
                                            <span className="flex-1 text-[0.95rem]">{o.name}</span>
                                            <span className="text-[0.9rem] text-brume tabular-nums">
                                              {o.price_cents > 0 && `+ ${money(o.price_cents)}`}
                                              {o.duration_minutes > 0 && ` · ${o.duration_minutes} min`}
                                            </span>
                                          </label>
                                        )
                                      })}
                                    </div>
                                  </fieldset>
                                )}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    )
                  })}
                  </div>
                  </div>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && service && (
              <div>
                <h2 className="display-md mb-2 text-laque">Quand venez-vous ?</h2>
                <p className="mb-9 text-[0.98rem] text-brume">
                  {service.name}, {formatDuration(duration)}. Touchez un horaire libre.
                </p>
                {slotError && (
                  <p className="mb-6 flex gap-2 rounded-2xl bg-alerte/10 px-4 py-3 text-sm text-alerte" role="alert">
                    <CircleAlert className="mt-0.5 size-4 shrink-0" /> {slotError}
                  </p>
                )}
                <div aria-live="polite">
                  {board === null && (
                    <div className="space-y-6">
                      {Array.from({ length: 2 }, (_, i) => (
                        <div key={i}>
                          <span className="mb-4 block h-9 w-60 animate-pulse rounded-lg bg-voile" />
                          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                            {Array.from({ length: 4 }, (_, j) => (
                              <span key={j} className="h-14 animate-pulse rounded-2xl bg-voile" />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {board?.length === 0 && !slotError && (
                    <div className="rounded-[1.75rem] bg-voile px-6 py-12 text-center">
                      <Sparkle className="mx-auto size-5 text-or" />
                      <p className="mt-4 font-display text-[1.6rem] leading-tight text-laque">Aucun horaire libre pour l’instant</p>
                      <p className="mx-auto mt-2 max-w-[34ch] text-encre/75">De nouveaux horaires sont ajoutés régulièrement. Revenez bientôt.</p>
                    </div>
                  )}
                  <div className="space-y-10">
                    {byDay.map(([d, list], di) => (
                      <motion.section
                        key={d}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, ease, delay: di * 0.07 }}
                      >
                        <h3
                          className="mb-4 font-display text-[1.75rem] leading-[1.05] text-laque md:text-[2.1rem]"
                          style={{ fontVariationSettings: "'opsz' 36", fontWeight: 500 }}
                        >
                          {capitalize(formatDate(`${d}T12:00:00Z`, 'UTC', 'day', config.locale))}
                        </h3>
                        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                          {list.map((b) => {
                            const chosen = slot === b.starts_at
                            return (
                              <button
                                key={b.starts_at}
                                type="button"
                                disabled={!b.available}
                                onClick={() => setSlot(b.starts_at)}
                                aria-pressed={chosen}
                                aria-label={`${toLocalTime(b.starts_at, tz)}${b.available ? '' : ', déjà pris'}`}
                                className={cn(
                                  'relative flex h-[3.75rem] flex-col items-center justify-center rounded-2xl border text-[1.1rem] font-medium tabular-nums transition duration-300 ease-[var(--ease-gel)] active:scale-[0.96]',
                                  !b.available && 'cursor-not-allowed border-transparent bg-nude/35 text-brume/60',
                                  b.available &&
                                    (chosen
                                      ? 'border-laque bg-laque text-lait shadow-[0_14px_30px_-14px_rgb(42_30_25/0.75)]'
                                      : 'border-nude bg-perle hover:-translate-y-0.5 hover:border-laque'),
                                )}
                              >
                                <span className={cn(!b.available && 'line-through decoration-brume/40')}>{toLocalTime(b.starts_at, tz)}</span>
                                {!b.available && <span className="text-[0.7rem] font-normal no-underline">Pris</span>}
                                {chosen && <Sparkle className="absolute top-1.5 right-2 size-2.5 text-or" />}
                              </button>
                            )
                          })}
                        </div>
                      </motion.section>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="max-w-2xl">
                <h2 className="display-md mb-7 text-laque">Vos coordonnées</h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="block">
                      <span className="field-label">Prénom</span>
                      <input {...field('firstName')} autoComplete="given-name" className="field" aria-invalid={touched && !!contactErrors.firstName} />
                    </label>
                    {err('firstName')}
                  </div>
                  <div>
                    <label className="block">
                      <span className="field-label">Nom</span>
                      <input {...field('lastName')} autoComplete="family-name" className="field" aria-invalid={touched && !!contactErrors.lastName} />
                    </label>
                    {err('lastName')}
                  </div>
                  <div>
                    <label className="block">
                      <span className="field-label">Téléphone</span>
                      <input {...field('phone')} type="tel" inputMode="tel" autoComplete="tel" placeholder="+41 79 123 45 67" className="field" aria-invalid={touched && !!contactErrors.phone} />
                    </label>
                    {err('phone')}
                  </div>
                  <div>
                    <label className="block">
                      <span className="field-label">E-mail</span>
                      <input {...field('email')} type="email" inputMode="email" autoComplete="email" className="field" aria-invalid={touched && !!contactErrors.email} />
                    </label>
                    {err('email')}
                  </div>
                </div>
                <div className="mt-8 rounded-[1.5rem] border border-nude bg-perle p-5 sm:p-6">
                  <p className="field-label">
                    Votre inspiration <span className="font-normal text-brume">(3 photos max)</span>
                  </p>
                  <p className="mb-3 text-sm text-brume">La pose que vous voulez : forme, couleurs, déco.</p>
                  <InspirationPicker files={inspiration} onChange={setInspiration} />
                </div>

                <label className="mt-6 block">
                  <span className="field-label">
                    Précisions <span className="font-normal text-brume">(facultatif)</span>
                  </span>
                  <textarea
                    {...field('notes')}
                    rows={3}
                    maxLength={1500}
                    placeholder="Forme, longueur, idée de déco…"
                    className="field resize-y"
                  />
                </label>

                <label className="mt-6 flex cursor-pointer gap-3 rounded-2xl border border-nude bg-perle p-4 transition hover:border-or/60">
                  <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1 size-4 shrink-0 accent-laque" />
                  <span className="text-[0.95rem]">
                    J’accepte les{' '}
                    <Link href="/conditions" target="_blank" className="link-underline text-laque">
                      conditions
                    </Link>{' '}
                    : {config.latePolicy ? `${config.latePolicy.replace(/\.\s*$/, '')}, ` : ''}annulation au moins {config.cancellationHours} h avant.
                  </span>
                </label>
                {err('terms')}
              </div>
            )}

            {step === 3 && service && slot && (
              <div className="max-w-2xl">
                <h2 className="display-md mb-7 text-laque">Vérifiez et confirmez</h2>
                <div className="overflow-hidden rounded-[1.75rem] bg-perle ring-1 ring-nude">
                  <div className="relative flex items-center gap-4 bg-laque-deep p-6 text-lait sm:p-7">
                    <Sparkle className="absolute top-5 right-6 size-3.5 text-or" />
                    <Visual src={service.image_url} finish={service.finish} nail={!service.image_url} sizes="64px" className={service.image_url ? 'size-14 rounded-xl' : 'h-14 w-9'} />
                    <div>
                      <p className="legende text-[1.05rem] text-lait/70">{capitalize(formatDate(slot, tz, 'day', config.locale))}</p>
                      <p className="display-md chiffres mt-1 text-[1.9rem]">
                        {toLocalTime(slot, tz)} <span className="text-lait/60">→ {toLocalTime(new Date(new Date(slot).getTime() + duration * 60000), tz)}</span>
                      </p>
                    </div>
                  </div>
                  <dl className="divide-y divide-nude px-6 text-[0.97rem]">
                    <Row label="Prestation" value={service.name} />
                    {chosenOptions.length > 0 && <Row label="Options" value={chosenOptions.map((o) => o.name).join(', ')} />}
                    <Row label="Durée" value={formatDuration(duration)} />
                    <Row label="Cliente" value={`${contact.firstName} ${contact.lastName}`} />
                    <Row label="Contact" value={`${contact.phone}, ${contact.email}`} />
                    {inspiration.length > 0 && <Row label="Inspiration" value={`${inspiration.length} photo${inspiration.length > 1 ? 's' : ''}`} />}
                    {contact.notes.trim() && <Row label="Précisions" value={contact.notes} />}
                  </dl>
                  <dl className="space-y-2 border-t border-nude bg-voile/50 px-6 py-5">
                    {promo && (
                      <>
                        <Line label="Sous-total" value={money(subtotal)} />
                        <Line label={`Code ${promo.code}`} value={`− ${money(promo.discount)}`} />
                      </>
                    )}
                    <Line label="Total" value={money(total)} strong />
                    {deposit > 0 && (
                      <>
                        <Line label="Acompte à régler maintenant" value={money(deposit)} />
                        <Line label="Reste à régler sur place" value={money(total - deposit)} />
                      </>
                    )}
                  </dl>
                </div>
                <p className="mt-5 text-sm text-brume">
                  {deposit > 0
                    ? 'Vous allez être redirigée vers une page de paiement sécurisée (Stripe). Le créneau vous est réservé pendant 30 minutes.'
                    : `Rien à payer maintenant.${config.paymentMethods ? ` ${config.paymentMethods.replace(/\.?$/, '.')}` : ''}`}{' '}
                  {config.autoConfirm ? 'Confirmation immédiate.' : 'Votre demande sera validée très vite.'}
                </p>
                {config.reminder && inspiration.length === 0 && (
                  <p className="mt-4 flex gap-3 rounded-2xl bg-voile px-4 py-3.5 text-[0.95rem] text-laque">
                    <Sparkle className="mt-1.5 size-3 shrink-0 text-or" /> {config.reminder}
                  </p>
                )}
                {submitError && (
                  <p id="erreur-envoi" className="mt-5 flex gap-2 rounded-2xl bg-alerte/10 px-4 py-3 text-sm text-alerte" role="alert">
                    <CircleAlert className="mt-0.5 size-4 shrink-0" /> {submitError}
                  </p>
                )}
              </div>
            )}
          </motion.section>
        </AnimatePresence>
      </div>

      {/* Récapitulatif : barre fixe sur mobile, colonne collante sur ordinateur */}
      <aside className="fixed inset-x-0 bottom-0 z-30 border-t border-nude bg-lait/95 px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] shadow-[0_-18px_40px_-30px_rgb(42_30_25/0.5)] backdrop-blur-xl lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
        <div className="lg:sticky lg:top-28 lg:overflow-hidden lg:rounded-[1.75rem] lg:bg-perle lg:p-6 lg:ring-1 lg:ring-nude">
          <div className="hidden lg:block">
            <p className="legende text-[1.05rem] text-brume">Votre rendez-vous</p>
            {service ? (
              <>
                {service.image_url && (
                  <Visual src={service.image_url} finish={service.finish} sizes="320px" className="mt-4 aspect-[16/9] w-full rounded-[1.1rem]" />
                )}
                <p className="mt-4 text-[1.2rem] font-medium leading-snug text-laque">{service.name}</p>
                {chosenOptions.length > 0 && <p className="mt-1 text-sm text-encre/75">+ {chosenOptions.map((o) => o.name).join(', ')}</p>}
                <p className="mt-1 text-sm text-brume">{formatDuration(duration)}</p>
                <AnimatePresence initial={false}>
                  {slot && (
                    <motion.p
                      key={slot}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.35, ease }}
                      className="mt-4 rounded-xl bg-voile px-3.5 py-2.5 font-medium text-laque"
                    >
                      {capitalize(formatDate(slot, tz, 'full', config.locale))}
                    </motion.p>
                  )}
                </AnimatePresence>
                <div className="mt-5 flex items-baseline justify-between border-t border-nude pt-4">
                  <span className="text-brume">Total</span>
                  <Price value={money(total)} className="font-display text-[1.9rem] leading-none font-semibold text-laque tabular-nums [font-variation-settings:'opsz'_18]" />
                </div>
                {deposit > 0 && <p className="mt-1 text-right text-sm text-brume">dont {money(deposit)} d’acompte en ligne</p>}
              </>
            ) : (
              <p className="mt-3 text-encre/70">Choisissez une prestation pour commencer.</p>
            )}
          </div>

          <div className="flex items-center gap-3 lg:mt-6 lg:block">
            {step > 0 && (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="grid size-12 shrink-0 place-items-center rounded-full border border-nude lg:hidden"
                aria-label="Étape précédente"
              >
                <ChevronLeft className="size-5" />
              </button>
            )}
            <div className="min-w-0 flex-1 lg:hidden">
              {service ? (
                <>
                  <p className="truncate text-[0.92rem] font-medium">{slot ? capitalize(formatDate(slot, tz, 'full', config.locale)) : service.name}</p>
                  <p className="text-sm text-brume tabular-nums">
                    {money(total)} · {formatDuration(duration)}
                  </p>
                </>
              ) : (
                <p className="text-sm text-brume">Choisissez une prestation</p>
              )}
            </div>
            <button
              type="button"
              onClick={next}
              disabled={!canContinue || submitting}
              className="btn-laque shrink-0 px-6 py-3.5 disabled:shadow-none lg:w-full lg:py-4"
            >
              {submitting && <LoaderCircle className="size-4 animate-spin" />}
              {uploading ? 'Envoi des photos…' : step === 3 ? (deposit > 0 ? 'Payer l’acompte' : 'Confirmer') : 'Continuer'}
            </button>
            {step > 0 && (
              <button type="button" onClick={() => setStep(step - 1)} className="mt-3 hidden w-full text-sm text-brume hover:text-laque lg:block">
                Revenir à l’étape précédente
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3.5">
      <dt className="text-sm text-brume">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  )
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn('flex items-baseline justify-between gap-4', strong ? 'text-lg font-medium text-laque' : 'text-sm text-encre/80')}>
      <dt>{label}</dt>
      <dd className="tabular-nums">
        {strong ? <Price value={value} className="font-display text-[1.7rem] leading-none font-semibold [font-variation-settings:'opsz'_18]" /> : value}
      </dd>
    </div>
  )
}
