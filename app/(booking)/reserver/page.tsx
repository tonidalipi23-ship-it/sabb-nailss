import type { Metadata } from 'next'
import { BookingFlow } from '@/components/booking/booking-flow'
import { getCatalog, getSettings } from '@/lib/data'
import { houseRules } from '@/lib/rules'
import { isStripeConfigured } from '@/lib/server-env'
import { hasServiceKey } from '@/lib/supabase/service'

export const revalidate = 60
export const metadata: Metadata = { title: 'Prendre rendez-vous' }

export default async function ReserverPage({ searchParams }: PageProps<'/reserver'>) {
  const [s, { categories, services }, params] = await Promise.all([getSettings(), getCatalog(), searchParams])
  const slug = typeof params.prestation === 'string' ? params.prestation : undefined

  return (
    <>
      <h1 className="display-lg mb-8 text-laque md:mb-10">Prendre rendez-vous</h1>
      {services.length === 0 ? (
        <p className="text-brume">Aucune prestation n’est réservable pour le moment. Revenez un peu plus tard.</p>
      ) : (
        <BookingFlow
          categories={categories}
          services={services}
          initialSlug={slug}
          config={{
            currency: s.currency,
            locale: s.locale,
            timezone: s.timezone,
            maxAdvanceDays: s.max_advance_days,
            cancellationHours: s.cancellation_deadline_hours,
            autoConfirm: s.auto_confirm,
            paymentMethods: s.payment_methods,
            reminder: houseRules(s).reminder,
            latePolicy: s.late_policy,
            deposit: { enabled: s.deposit_enabled && isStripeConfigured && hasServiceKey, type: s.deposit_type, value: s.deposit_value },
          }}
        />
      )}
    </>
  )
}
