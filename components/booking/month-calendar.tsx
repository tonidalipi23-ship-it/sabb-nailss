'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/cn'
import { addDays, capitalize, weekdayOf } from '@/lib/format'

const WEEK = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const WEEK_FULL = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche']

export function monthBounds(month: string) {
  const [y, m] = month.split('-').map(Number)
  const first = `${month}-01`
  const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10)
  return { first, last }
}

export function shiftMonth(month: string, n: number) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(Date.UTC(y, m - 1 + n, 1))
  return d.toISOString().slice(0, 7)
}

type Props = {
  month: string
  today: string
  maxDate: string
  available: Set<string> | null // null = chargement
  selected: string | null
  onSelect: (date: string) => void
  onMonthChange: (month: string) => void
  locale: string
}

export function MonthCalendar({ month, today, maxDate, available, selected, onSelect, onMonthChange, locale }: Props) {
  const { first, last } = monthBounds(month)
  const lead = (weekdayOf(first) + 6) % 7
  const days: string[] = []
  for (let d = first; d <= last; d = addDays(d, 1)) days.push(d)
  const label = capitalize(
    new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${first}T12:00:00Z`)),
  )
  const canPrev = month > today.slice(0, 7)
  const canNext = shiftMonth(month, 1) <= maxDate.slice(0, 7)

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="display-md whitespace-nowrap text-[1.25rem]" aria-live="polite">
          {label}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
            disabled={!canPrev}
            className="grid size-10 place-items-center rounded-full border border-nude transition hover:border-laque disabled:opacity-30"
            aria-label="Mois précédent"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
            disabled={!canNext}
            className="grid size-10 place-items-center rounded-full border border-nude transition hover:border-laque disabled:opacity-30"
            aria-label="Mois suivant"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 text-center text-xs text-brume" aria-hidden>
        {WEEK.map((d, i) => (
          <span key={i} className="py-2">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1" role="grid" aria-label={`Jours disponibles, ${label}`}>
        {Array.from({ length: lead }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {days.map((d) => {
          const day = Number(d.slice(8))
          const loading = available === null
          const isOpen = !!available?.has(d)
          const isSelected = selected === d
          const isToday = d === today
          return (
            <div key={d} className="flex justify-center">
              <button
                type="button"
                disabled={!isOpen}
                onClick={() => onSelect(d)}
                aria-pressed={isSelected}
                aria-label={`${WEEK_FULL[(weekdayOf(d) + 6) % 7]} ${day}${isOpen ? ', disponible' : ', complet ou fermé'}`}
                className={cn(
                  'relative grid size-11 place-items-center rounded-full text-[0.98rem] tabular-nums transition duration-200 sm:size-12',
                  isSelected && 'bg-laque font-semibold text-lait shadow-[0_8px_20px_-8px_rgb(74_14_28/0.7)]',
                  !isSelected && isOpen && 'font-semibold text-encre hover:bg-voile',
                  !isOpen && 'text-encre/25',
                  loading && 'animate-pulse',
                  isToday && !isSelected && 'ring-1 ring-nude',
                )}
              >
                {day}
                {isOpen && !isSelected && <span className="absolute bottom-1.5 size-1 rounded-full bg-cerise" aria-hidden />}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}
