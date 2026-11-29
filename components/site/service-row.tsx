import Link from 'next/link'
import { Clock } from 'lucide-react'
import { formatDuration, formatPrice } from '@/lib/format'
import type { Service } from '@/lib/types'
import { Visual } from '@/components/ui/visual'

export function ServiceRow({
  service: s,
  currency,
  locale,
  showOptions = false,
  compact = false,
}: {
  service: Service
  currency: string
  locale: string
  showOptions?: boolean
  compact?: boolean
}) {
  const options = s.service_options ?? []
  return (
    <article className="group grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 py-6 sm:grid-cols-[auto_1fr_auto] sm:gap-x-6">
      <Visual
        src={s.image_url}
        finish={s.finish}
        nail={!s.image_url}
        alt={s.name}
        sizes="80px"
        className={s.image_url ? 'size-16 rounded-2xl sm:size-20' : 'h-14 w-9 sm:h-16 sm:w-10'}
      />
      <div className="min-w-0">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="display-md text-[1.3rem] sm:text-[1.45rem]">{s.name}</h3>
          <p className="shrink-0 text-[1.05rem] font-semibold tabular-nums sm:hidden">
            {formatPrice(s.price_cents, currency, locale)}
          </p>
        </div>
        <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-brume">
          <Clock className="size-3.5" aria-hidden /> {formatDuration(s.duration_minutes)}
        </p>
        {s.description && (
          <p className={`mt-2 max-w-[62ch] text-[0.97rem] text-encre/80 ${compact ? 'line-clamp-2' : ''}`}>{s.description}</p>
        )}
        {showOptions && options.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {options.map((o) => (
              <li key={o.id} className="rounded-full border border-nude px-3 py-1 text-[0.82rem] text-encre/80">
                {o.name}
                {o.price_cents > 0 && <span className="text-brume"> + {formatPrice(o.price_cents, currency, locale)}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="col-start-2 flex items-center justify-between gap-4 sm:col-start-3 sm:flex-col sm:items-end sm:justify-start">
        <p className="hidden text-[1.15rem] font-semibold tabular-nums sm:block">{formatPrice(s.price_cents, currency, locale)}</p>
        <Link
          href={`/reserver?prestation=${s.slug}`}
          className="btn-ghost px-5 py-2 text-sm text-laque group-hover:border-laque group-hover:bg-laque group-hover:text-lait"
          aria-label={`Réserver : ${s.name}`}
        >
          Réserver
        </Link>
      </div>
    </article>
  )
}
