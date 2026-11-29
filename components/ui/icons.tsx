export function InstagramIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

/** Petit ongle amande utilisé comme pastille de finition. */
export function NailMark({ className = 'h-5 w-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 160" className={className} aria-hidden>
      <path d="M50 0C79 6 100 40 100 82V134C100 149 89 160 74 160H26C11 160 0 149 0 134V82C0 40 21 6 50 0Z" fill="currentColor" />
    </svg>
  )
}

export function Stars({ rating, className = 'size-3.5' }: { rating: number; className?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${rating} sur 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} viewBox="0 0 20 20" className={className} fill={i < rating ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.2" aria-hidden>
          <path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.7L10 14.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z" />
        </svg>
      ))}
    </span>
  )
}
