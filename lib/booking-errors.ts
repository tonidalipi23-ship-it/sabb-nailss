export const BOOKING_ERRORS: Record<string, string> = {
  SLOT_UNAVAILABLE: 'Ce créneau vient d’être pris. Choisissez un autre horaire.',
  PROMO_INVALID: 'Ce code promo n’existe pas ou n’est plus actif.',
  PROMO_NOT_STARTED: 'Ce code promo n’est pas encore valable.',
  PROMO_EXPIRED: 'Ce code promo a expiré.',
  PROMO_EXHAUSTED: 'Ce code promo a atteint sa limite d’utilisation.',
  PROMO_MIN_AMOUNT: 'Ce code promo s’applique à partir d’un montant plus élevé.',
  INVALID_CLIENT: 'Vérifiez vos coordonnées : prénom, nom, e-mail et téléphone sont nécessaires.',
  SERVICE_NOT_FOUND: 'Cette prestation n’est plus disponible. Choisissez-en une autre.',
  PAYMENT_FAILED: 'Le paiement de l’acompte n’a pas pu être préparé. Réessayez dans un instant.',
  NOT_CONFIGURED: 'La réservation en ligne n’est pas encore activée. Contactez l’atelier.',
}

export const DEFAULT_BOOKING_ERROR = 'La réservation n’a pas pu être enregistrée. Réessayez dans un instant.'

/** Extrait le code métier (ex. SLOT_UNAVAILABLE) d'une erreur Postgres. */
export function bookingErrorCode(message: string | undefined) {
  const code = Object.keys(BOOKING_ERRORS).find((k) => message?.includes(k))
  if (code) return code
  if (message?.includes('appointments_no_overlap')) return 'SLOT_UNAVAILABLE'
  return null
}

export function bookingErrorMessage(code: string | null | undefined) {
  return (code && BOOKING_ERRORS[code]) || DEFAULT_BOOKING_ERROR
}
