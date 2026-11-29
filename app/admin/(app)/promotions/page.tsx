import { adminSettings, requireAdmin } from '@/lib/admin'
import { formatPrice, toLocalDate } from '@/lib/format'
import { Empty, PageHeader, Panel } from '@/components/admin/layout-bits'
import { DeletePromo, PromoForm } from '@/components/admin/simple-forms'
import type { PromoCode } from '@/lib/types'

export default async function PromosPage() {
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const { data } = await supabase.from('promo_codes').select('*').order('created_at', { ascending: false })
  const promos = (data ?? []) as PromoCode[]
  const value = (p: PromoCode) => (p.discount_type === 'percent' ? `${p.discount_value} %` : formatPrice(p.discount_value, s.currency, s.locale))

  return (
    <>
      <PageHeader title="Codes promo" description="La cliente saisit le code au moment de réserver ; la remise est calculée et vérifiée automatiquement." />
      <div className="space-y-6">
        <Panel title="Créer un code">
          <PromoForm />
        </Panel>
        {promos.length === 0 ? (
          <Empty>Aucun code pour l’instant.</Empty>
        ) : (
          promos.map((p) => (
            <Panel
              key={p.id}
              title={`${p.code}, ${value(p)}`}
              description={`${p.used_count} utilisation${p.used_count > 1 ? 's' : ''}${p.max_uses ? ` sur ${p.max_uses}` : ''}${p.active ? '' : ', désactivé'}`}
              actions={<DeletePromo id={p.id} />}
            >
              <details>
                <summary className="cursor-pointer text-sm text-brume hover:text-laque">Modifier</summary>
                <div className="mt-4">
                  <PromoForm
                    promo={p}
                    tzDates={{
                      start: p.starts_at ? toLocalDate(p.starts_at, s.timezone) : '',
                      end: p.ends_at ? toLocalDate(p.ends_at, s.timezone) : '',
                    }}
                  />
                </div>
              </details>
            </Panel>
          ))
        )}
      </div>
    </>
  )
}
