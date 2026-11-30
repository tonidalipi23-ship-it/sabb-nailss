import { NextResponse, type NextRequest } from 'next/server'
import { isDemo } from '@/lib/env'
import { DEFAULT_SETTINGS, DEMO_SERVICES } from '@/lib/demo'
import { demoDays, demoSlots } from '@/lib/demo-availability'
import { createDataClient } from '@/lib/supabase/service'
import { bookingErrorCode, bookingErrorMessage } from '@/lib/booking-errors'

const DATE = /^\d{4}-\d{2}-\d{2}$/
const noStore = { 'Cache-Control': 'no-store' }

/**
 * GET /api/availability?service=…&options=a,b&board=1                        → { board: [{ starts_at, available }] }
 * GET /api/availability?service=…&options=a,b&from=YYYY-MM-DD&to=YYYY-MM-DD → { days }
 * GET /api/availability?service=…&options=a,b&date=YYYY-MM-DD              → { slots }
 * Calculé en direct depuis la base à chaque appel : jamais de cache.
 */
export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams
  const serviceId = q.get('service') ?? ''
  const optionIds = (q.get('options') ?? '').split(',').filter(Boolean).slice(0, 20)
  const date = q.get('date')
  const from = q.get('from')
  const to = q.get('to')
  const board = q.get('board') === '1'

  if (!serviceId || (!board && (date ? !DATE.test(date) : !(from && to && DATE.test(from) && DATE.test(to))))) {
    return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400, headers: noStore })
  }

  if (isDemo) {
    const svc = DEMO_SERVICES.find((s) => s.id === serviceId)
    if (!svc) return NextResponse.json({ error: bookingErrorMessage('SERVICE_NOT_FOUND') }, { status: 404 })
    const duration =
      svc.duration_minutes +
      (svc.service_options ?? []).filter((o) => optionIds.includes(o.id)).reduce((n, o) => n + o.duration_minutes, 0)
    if (board) {
      const out: { starts_at: string; available: boolean }[] = []
      for (let i = 1; i <= 3; i++) {
        for (const [j, t] of ['10:30', '12:40', '14:15', '16:00'].entries()) {
          const d = new Date(Date.now() + i * 86400_000).toISOString().slice(0, 10)
          out.push({ starts_at: new Date(`${d}T${t}:00+01:00`).toISOString(), available: (i + j) % 3 !== 0 })
        }
      }
      return NextResponse.json({ board: out }, { headers: noStore })
    }
    return NextResponse.json(
      date ? { slots: demoSlots(date, duration, DEFAULT_SETTINGS) } : { days: demoDays(from!, to!, duration, DEFAULT_SETTINGS) },
      { headers: noStore },
    )
  }

  try {
    const sb = createDataClient()
    const { data: quote, error } = await sb
      .rpc('compute_quote', { p_service_id: serviceId, p_option_ids: optionIds })
      .single<{ duration_minutes: number }>()
    if (error || !quote) {
      if (error && bookingErrorCode(error.message) !== 'SERVICE_NOT_FOUND') throw error
      return NextResponse.json({ error: bookingErrorMessage('SERVICE_NOT_FOUND') }, { status: 404, headers: noStore })
    }

    if (board) {
      const { data, error: e } = await sb.rpc('get_slot_board', { p_duration: quote.duration_minutes })
      if (e) throw e
      const rows = (data ?? []) as { starts_at: string; available: boolean }[]
      return NextResponse.json(
        { board: rows.map((r) => ({ starts_at: new Date(r.starts_at).toISOString(), available: r.available })) },
        { headers: noStore },
      )
    }

    if (date) {
      const { data, error: e } = await sb.rpc('get_available_slots', { p_date: date, p_duration: quote.duration_minutes })
      if (e) throw e
      return NextResponse.json({ slots: (data as string[]).map((s) => new Date(s).toISOString()) }, { headers: noStore })
    }

    const { data, error: e } = await sb.rpc('get_available_days', { p_from: from, p_to: to, p_duration: quote.duration_minutes })
    if (e) throw e
    return NextResponse.json({ days: data as string[] }, { headers: noStore })
  } catch (e) {
    console.error('[availability]', e instanceof Error ? e.message : e)
    return NextResponse.json({ error: 'Les disponibilités sont momentanément indisponibles.' }, { status: 503, headers: noStore })
  }
}
