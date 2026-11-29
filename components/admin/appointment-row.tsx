import Link from 'next/link'
import { ChevronRight, Phone } from 'lucide-react'
import { formatPrice, telHref, toLocalTime } from '@/lib/format'
import type { Appointment, Client } from '@/lib/types'
import { StatusBadge } from './ui'

export type AppointmentWithClient = Appointment & { clients: Pick<Client, 'first_name' | 'last_name' | 'phone'> | null }

export function AppointmentRow({ a, tz, currency, locale }: { a: AppointmentWithClient; tz: string; currency: string; locale: string }) {
  const name = a.clients ? `${a.clients.first_name} ${a.clients.last_name}` : 'Cliente'
  const muted = ['cancelled', 'expired', 'no_show'].includes(a.status)
  return (
    <li className="group relative flex items-center gap-4 py-3.5">
      <div className={`w-14 shrink-0 tabular-nums ${muted ? 'text-encre/40' : ''}`}>
        <p className="font-semibold">{toLocalTime(a.starts_at, tz)}</p>
        <p className="text-xs text-brume">{toLocalTime(a.ends_at, tz)}</p>
      </div>
      <div className="min-w-0 flex-1">
        <Link href={`/admin/agenda/${a.id}`} className="after:absolute after:inset-0">
          <span className={`block truncate font-semibold ${muted ? 'text-encre/45' : ''}`}>{name}</span>
        </Link>
        <p className="truncate text-sm text-brume">
          {a.service_name}
          {a.options.length > 0 && ` + ${a.options.length} option${a.options.length > 1 ? 's' : ''}`}
        </p>
      </div>
      <div className="hidden text-right sm:block">
        <StatusBadge status={a.status} />
        <p className="mt-1 text-sm tabular-nums text-brume">{formatPrice(a.total_cents, currency, locale)}</p>
      </div>
      <div className="sm:hidden">
        <StatusBadge status={a.status} />
      </div>
      {a.clients?.phone && (
        <a
          href={telHref(a.clients.phone)}
          className="relative z-10 grid size-9 shrink-0 place-items-center rounded-full border border-nude text-laque hover:border-laque"
          aria-label={`Appeler ${name}`}
        >
          <Phone className="size-4" />
        </a>
      )}
      <ChevronRight className="hidden size-4 shrink-0 text-brume sm:block" />
    </li>
  )
}
