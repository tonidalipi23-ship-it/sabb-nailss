import { adminSettings, requireAdmin } from '@/lib/admin'
import { todayIn } from '@/lib/admin-dates'
import { PageHeader, Panel } from '@/components/admin/layout-bits'
import { NewAppointment } from '@/components/admin/appointment-forms'

export default async function NewAppointmentPage({ searchParams }: PageProps<'/admin/agenda/nouveau'>) {
  const params = await searchParams
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const [{ data: clients }, { data: services }] = await Promise.all([
    supabase.from('clients').select('id, first_name, last_name, phone, email').order('last_name').limit(2000),
    supabase.from('services').select('id, name, duration_minutes, price_cents').eq('active', true).order('position'),
  ])
  const date = typeof params.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : todayIn(s.timezone)
  return (
    <>
      <PageHeader title="Nouveau rendez-vous" description="Pour une réservation prise par téléphone, sur Instagram ou en direct." />
      <Panel className="max-w-3xl">
        <NewAppointment
          clients={clients ?? []}
          services={services ?? []}
          defaultDate={date}
          defaultClient={typeof params.cliente === 'string' ? params.cliente : undefined}
          tz={s.timezone}
          currency={s.currency}
        />
      </Panel>
    </>
  )
}
