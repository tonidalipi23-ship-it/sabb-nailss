'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronLeft, CircleAlert, Clock, LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { addDays, capitalize, formatDate, formatDuration, formatPrice, toLocalDate, toLocalTime } from '@/lib/format'
import type { Category, Service } from '@/lib/types'
import { Visual } from '@/components/ui/visual'
import { MonthCalendar, monthBounds, shiftMonth } from './month-calendar'

export type BookingConfig = {
  currency: string
  locale: string
  timezone: string
  maxAdvanceDays: number
  cancellationHours: number
  autoConfirm: boolean
  deposit: { enabled: boolean; type: 'percent' | 'fixed'; value: number }
  paymentMethods: string | null
}

type Props = { categories: Category[]; services: Service[]; initialSlug?: string; config: BookingConfig }

type Contact = { firstName: string; lastName: string; email: string; phone: string; notes: string }
type AppliedPromo = { code: string; discount: number; total: number; deposit: number }

const STEPS = ['Prestation', 'Date et heure', 'Coordonnées', 'Confirmation']
const STORAGE_KEY = 'sabb-nailss:coordonnees'
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
const ease = [0.22, 1, 0.36, 1] as const

export function BookingFlow({ categories, services, initialSlug, config }: Props) {
  const router = useRouter()
  const tz = config.timezone
  const money = (c: number) => formatPrice(c, config.currency, config.locale)

  // --- Étape 1 : prestation ------------------------------------------------
  const initial = services.find((s) => s.slug === initialSlug)
  const [step, setStep] = useState(initial ? 1 : 0)
  const [serviceId, setServiceId] = useState<string | null>(initial?.id ?? null)
  const [optionIds, setOptionIds] = useState<string[]>([])
  const [category, setCategory] = useState<string>('all')
  const service = services.find((s) => s.id === serviceId) ?? null
  const options = service?.service_options ?? []
  const chosenOptions = options.filter((o) => optionIds.includes(o.id))
  const duration = (service?.duration_minutes ?? 0) + chosenOptions.reduce((n, o) => n + o.duration_minutes, 0)
  const subtotal = (service?.price_cents ?? 0) + chosenOptions.reduce((n, o) => n + o.price_cents, 0)

  // --- Étape 2 : date et heure ------------------------------------------------
  const today = useMemo(() => toLocalDate(new Date(), tz), [tz])
  const maxDate = addDays(today, config.maxAdvanceDays)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [days, setDays] = useState<Set<string> | null>(null)
  const [date, setDate] = useState<string | null>(null)
  const [slots, setSlots] = useState<string[] | null>(null)
  const [slot, setSlot] = useState<string | null>(null)
  const [slotError, setSlotError] = useState<string | null>(null)
  const autoAdvance = useRef(0)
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
    setDate(null)
    setSlot(null)
    setSlots(null)
    setPromo(null)
    autoAdvance.current = 0
  }, [serviceId, optionKey])

  const loadDays = useCallback(async () => {
    if (!serviceId) return
    setDays(null)
    const { first, last } = monthBounds(month)
    const from = first < today ? today : first
    const to = last > maxDate ? maxDate : last
    if (from > to) return setDays(new Set())
    const res = await fetch(`/api/availability?service=${serviceId}&options=${optionKey}&from=${from}&to=${to}`, { cache: 'no-store' }).catch(() => null)
    const body = await res?.json().catch(() => null)
    if (!res?.ok) {
      setDays(new Set())
      setSlotError(body?.error ?? 'Les disponibilités ne se chargent pas. Vérifiez votre connexion.')
      return
    }
    const set = new Set<string>(body.days)
    setDays(set)
    setSlotError(null)
    // Premier affichage : on saute au premier jour libre (jusqu'à 2 mois plus loin).
    if (set.size === 0 && autoAdvance.current < 2 && shiftMonth(month, 1) <= maxDate.slice(0, 7)) {
      autoAdvance.current++
      setMonth(shiftMonth(month, 1))
    } else if (autoAdvance.current >= 0 && set.size > 0) {
      autoAdvance.current = 99
      setDate((d) => d ?? [...set].sort()[0])
    }
  }, [serviceId, optionKey, month, today, maxDate])

  const loadSlots = useCallback(async () => {
    if (!serviceId || !date) return
    const res = await fetch(`/api/availability?service=${serviceId}&options=${optionKey}&date=${date}`, { cache: 'no-store' }).catch(() => null)
    const body = await res?.json().catch(() => null)
    if (!res?.ok) return setSlotError(body?.error ?? 'Les horaires ne se chargent pas.')
    setSlots(body.slots)
    setSlot((s) => (s && body.slots.includes(s) ? s : null))
  }, [serviceId, optionKey, date])

  useEffect(() => {
    if (step === 1) loadDays()
  }, [step, loadDays])

  useEffect(() => {
    setSlots(null)
    loadSlots()
  }, [loadSlots])

  // Disponibilités rafraîchies quand la cliente revient sur l'onglet.
  useEffect(() => {
    const onFocus = () => step === 1 && loadSlots()
    window.addEventListener('focus', onFocus)
    return () => window.removeEventListener('focus', onFocus)
  }, [step, loadSlots])

  const grouped = useMemo(() => {
    const g: Record<string, string[]> = { Matin: [], 'Après-midi': [], 'Fin de journée': [] }
    for (const s of slots ?? []) {
      const h = Number(toLocalTime(s, tz).slice(0, 2))
      g[h < 12 ? 'Matin' : h < 17 ? 'Après-midi' : 'Fin de journée'].push(s)
    }
    return Object.entries(g).filter(([, list]) => list.length)
  }, [slots, tz])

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
      loadSlots()
      loadDays()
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

  const visible = category === 'all' ? services : services.filter((s) => s.category_id === category)
  const usedCategories = categories.filter((c) => services.some((s) => s.category_id === c.id))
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
      <div className="mx-auto max-w-xl rounded-[2rem] bg-perle p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-laque text-lait">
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
        <ol className="mb-10 grid grid-cols-4 gap-2" aria-label="Étapes de réservation">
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
                  <span className={cn('block h-1 rounded-full transition-colors duration-500', i <= step ? 'bg-laque' : 'bg-nude')} />
                  <span className={cn('mt-2 hidden text-xs sm:block', i === step ? 'font-semibold text-laque' : 'text-brume', done && 'group-hover:text-laque')}>
                    {i + 1}. {label}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <p className="-mt-6 mb-8 text-sm text-brume sm:hidden">
          Étape {step + 1} sur 4 : <span className="font-semibold text-laque">{STEPS[step]}</span>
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
                <h2 className="display-md mb-5">Quelle prestation ?</h2>
                {usedCategories.length > 1 && (
                  <div className="scroll-x -mx-5 mb-6 flex gap-2 px-5" role="tablist" aria-label="Catégories">
                    {[{ id: 'all', name: 'Toutes' }, ...usedCategories].map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        role="tab"
                        aria-selected={category === c.id}
                        onClick={() => setCategory(c.id)}
                        className={cn(
                          'shrink-0 rounded-full border px-4 py-2 text-sm transition',
                          category === c.id ? 'border-laque bg-laque text-lait' : 'border-nude bg-perle hover:border-laque',
                        )}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
                <div className="space-y-3" role="radiogroup" aria-label="Prestations">
                  {visible.map((s) => {
                    const selected = s.id === serviceId
                    return (
                      <div
                        key={s.id}
                        className={cn(
                          'rounded-[1.5rem] border bg-perle transition duration-300',
                          selected ? 'border-laque shadow-[0_14px_36px_-18px_rgb(74_14_28/0.5)]' : 'border-transparent hover:border-nude',
                        )}
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={selected}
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
                            className={s.image_url ? 'size-14 shrink-0 rounded-xl' : 'h-12 w-8 shrink-0'}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block text-[1.05rem] font-semibold leading-snug">{s.name}</span>
                            <span className="mt-0.5 flex items-center gap-1.5 text-sm text-brume">
                              <Clock className="size-3.5" aria-hidden /> {formatDuration(s.duration_minutes)}
                            </span>
                          </span>
                          <span className="shrink-0 font-semibold tabular-nums">{money(s.price_cents)}</span>
                          <span
                            className={cn(
                              'grid size-6 shrink-0 place-items-center rounded-full border transition',
                              selected ? 'border-laque bg-laque text-lait' : 'border-nude',
                            )}
                            aria-hidden
                          >
                            {selected && <Check className="size-3.5" />}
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
                                    <legend className="mb-2 text-sm font-semibold">Options</legend>
                                    <div className="space-y-2">
                                      {options.map((o) => {
                                        const on = optionIds.includes(o.id)
                                        return (
                                          <label
                                            key={o.id}
                                            className={cn(
                                              'flex cursor-pointer items-center gap-3 rounded-2xl border px-4 py-3 transition',
                                              on ? 'border-laque bg-lait' : 'border-nude hover:border-laque/50',
                                            )}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={on}
                                              onChange={() => setOptionIds((ids) => (on ? ids.filter((x) => x !== o.id) : [...ids, o.id]))}
                                              className="size-4 accent-[#4a0e1c]"
                                            />
                                            <span className="flex-1 text-[0.95rem]">{o.name}</span>
                                            <span className="text-sm text-brume tabular-nums">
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
            )}

            {step === 1 && service && (
              <div>
                <h2 className="display-md mb-1">Quand venez-vous ?</h2>
                <p className="mb-7 text-sm text-brume">
                  {service.name}, {formatDuration(duration)}. Seuls les horaires réellement libres sont proposés.
                </p>
                {slotError && (
                  <p className="mb-6 flex gap-2 rounded-2xl bg-alerte/10 px-4 py-3 text-sm text-alerte" role="alert">
                    <CircleAlert className="mt-0.5 size-4 shrink-0" /> {slotError}
                  </p>
                )}
                <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                  <div className="rounded-[1.75rem] bg-perle p-4 sm:p-6">
                    <MonthCalendar
                      month={month}
                      today={today}
                      maxDate={maxDate}
                      available={days}
                      selected={date}
                      locale={config.locale}
                      onSelect={(d) => {
                        setDate(d)
                        setSlot(null)
                      }}
                      onMonthChange={(m) => {
                        autoAdvance.current = 99
                        setMonth(m)
                      }}
                    />
                    {days && days.size === 0 && (
                      <p className="mt-4 text-center text-sm text-brume">Plus de place ce mois-ci : regardez le mois suivant.</p>
                    )}
                  </div>
                  <div aria-live="polite">
                    {!date && <p className="pt-2 text-brume">Choisissez un jour pour voir les horaires.</p>}
                    {date && (
                      <>
                        <p className="mb-4 font-semibold">{capitalize(formatDate(`${date}T12:00:00Z`, 'UTC', 'day', config.locale))}</p>
                        {slots === null && (
                          <div className="grid grid-cols-3 gap-2">
                            {Array.from({ length: 6 }, (_, i) => (
                              <span key={i} className="h-12 animate-pulse rounded-2xl bg-voile" />
                            ))}
                          </div>
                        )}
                        {slots?.length === 0 && <p className="text-brume">Ce jour vient d’être complet. Choisissez une autre date.</p>}
                        <div className="space-y-5">
                          {grouped.map(([label, list]) => (
                            <div key={label}>
                              <p className="mb-2 text-sm text-brume">{label}</p>
                              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-3 xl:grid-cols-4">
                                {list.map((s) => (
                                  <button
                                    key={s}
                                    type="button"
                                    onClick={() => setSlot(s)}
                                    aria-pressed={slot === s}
                                    className={cn(
                                      'h-12 rounded-2xl border text-[0.98rem] font-semibold tabular-nums transition duration-200',
                                      slot === s ? 'border-laque bg-laque text-lait' : 'border-nude bg-perle hover:border-laque',
                                    )}
                                  >
                                    {toLocalTime(s, tz)}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="max-w-2xl">
                <h2 className="display-md mb-6">Vos coordonnées</h2>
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
                <label className="mt-5 block">
                  <span className="field-label">
                    Précisions <span className="font-normal text-brume">(facultatif)</span>
                  </span>
                  <textarea
                    {...field('notes')}
                    rows={3}
                    maxLength={1500}
                    placeholder="Forme et longueur souhaitées, inspiration, ongle cassé, allergie…"
                    className="field resize-y"
                  />
                </label>

                <div className="mt-6">
                  <span className="field-label">Code promo</span>
                  <div className="flex gap-2">
                    <input
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), applyPromo())}
                      autoCapitalize="characters"
                      className="field uppercase"
                      aria-describedby="promo-status"
                    />
                    <button type="button" onClick={applyPromo} disabled={!promoInput.trim() || promoState.loading} className="btn-ghost shrink-0 px-5 text-laque">
                      {promoState.loading ? <LoaderCircle className="size-4 animate-spin" /> : 'Appliquer'}
                    </button>
                  </div>
                  <p id="promo-status" className="mt-1.5 text-sm" aria-live="polite">
                    {promoState.error && <span className="text-alerte">{promoState.error}</span>}
                    {promo && (
                      <span className="text-succes">
                        Code {promo.code} appliqué : − {money(promo.discount)}
                      </span>
                    )}
                  </p>
                </div>

                <label className="mt-6 flex cursor-pointer gap-3 rounded-2xl bg-perle p-4">
                  <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="mt-1 size-4 shrink-0 accent-[#4a0e1c]" />
                  <span className="text-[0.95rem]">
                    J’accepte les{' '}
                    <Link href="/conditions" target="_blank" className="link-underline text-laque">
                      conditions de réservation
                    </Link>{' '}
                    : annulation gratuite jusqu’à {config.cancellationHours} h avant, règles en cas de retard.
                  </span>
                </label>
                {err('terms')}
              </div>
            )}

            {step === 3 && service && slot && (
              <div className="max-w-2xl">
                <h2 className="display-md mb-6">Vérifiez et confirmez</h2>
                <div className="overflow-hidden rounded-[1.75rem] bg-perle">
                  <div className="flex items-center gap-4 bg-laque p-6 text-lait">
                    <Visual src={service.image_url} finish={service.finish} nail={!service.image_url} sizes="64px" className={service.image_url ? 'size-14 rounded-xl' : 'h-14 w-9'} />
                    <div>
                      <p className="text-sm text-lait/70">{capitalize(formatDate(slot, tz, 'day', config.locale))}</p>
                      <p className="display-md text-[1.6rem]">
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
                    {contact.notes.trim() && <Row label="Précisions" value={contact.notes} />}
                  </dl>
                  <dl className="space-y-2 border-t border-nude bg-lait/60 px-6 py-5">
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
                    : `Rien à payer maintenant.${config.paymentMethods ? ` Paiement : ${config.paymentMethods}.` : ''}`}{' '}
                  {config.autoConfirm ? 'Confirmation immédiate par e-mail.' : 'Votre demande sera validée par l’atelier, vous recevrez un e-mail.'}
                </p>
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
      <aside className="fixed inset-x-0 bottom-0 z-30 border-t border-nude bg-lait/95 px-4 pt-3 pb-[max(0.9rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <div className="lg:sticky lg:top-28 lg:rounded-[1.75rem] lg:bg-perle lg:p-6">
          <div className="hidden lg:block">
            <p className="text-sm text-brume">Votre rendez-vous</p>
            {service ? (
              <>
                <p className="mt-2 text-lg font-semibold leading-snug">{service.name}</p>
                {chosenOptions.length > 0 && <p className="mt-1 text-sm text-encre/75">+ {chosenOptions.map((o) => o.name).join(', ')}</p>}
                <p className="mt-1 text-sm text-brume">{formatDuration(duration)}</p>
                {slot && <p className="mt-4 font-semibold">{capitalize(formatDate(slot, tz, 'full', config.locale))}</p>}
                <div className="mt-5 flex items-baseline justify-between border-t border-nude pt-4">
                  <span className="text-brume">Total</span>
                  <span className="text-xl font-semibold tabular-nums">{money(total)}</span>
                </div>
                {deposit > 0 && <p className="mt-1 text-right text-sm text-brume">dont {money(deposit)} d’acompte en ligne</p>}
              </>
            ) : (
              <p className="mt-2 text-encre/70">Choisissez une prestation pour commencer.</p>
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
                  <p className="truncate text-sm font-semibold">{slot ? capitalize(formatDate(slot, tz, 'full', config.locale)) : service.name}</p>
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
              className="btn-laque shrink-0 px-6 py-3.5 lg:w-full lg:py-4"
            >
              {submitting && <LoaderCircle className="size-4 animate-spin" />}
              {step === 3 ? (deposit > 0 ? 'Payer l’acompte' : 'Confirmer') : 'Continuer'}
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
    <div className={cn('flex justify-between gap-4', strong ? 'text-lg font-semibold' : 'text-sm text-encre/80')}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  )
}
