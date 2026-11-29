import { requireAdmin } from '@/lib/admin'
import { PageHeader, Panel } from '@/components/admin/layout-bits'
import { ServiceForm } from '@/components/admin/simple-forms'
import type { Category } from '@/lib/types'

export default async function NewServicePage() {
  const { supabase } = await requireAdmin()
  const { data } = await supabase.from('categories').select('*').order('position')
  return (
    <>
      <PageHeader title="Nouvelle prestation" />
      <Panel>
        <ServiceForm categories={(data ?? []) as Category[]} />
      </Panel>
    </>
  )
}
