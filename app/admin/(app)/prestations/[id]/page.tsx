import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { requireAdmin } from '@/lib/admin'
import { PageHeader, Panel } from '@/components/admin/layout-bits'
import { DeleteOption, DeleteService, OptionForm, ServiceForm } from '@/components/admin/simple-forms'
import type { Category, Service, ServiceOption } from '@/lib/types'

export default async function ServiceAdminPage({ params, searchParams }: PageProps<'/admin/prestations/[id]'>) {
  const [{ id }, query] = await Promise.all([params, searchParams])
  const { supabase } = await requireAdmin()
  const [{ data: svc }, { data: cats }, { data: opts }] = await Promise.all([
    supabase.from('services').select('*').eq('id', id).maybeSingle<Service>(),
    supabase.from('categories').select('*').order('position'),
    supabase.from('service_options').select('*').eq('service_id', id).order('position'),
  ])
  if (!svc) notFound()
  const options = (opts ?? []) as ServiceOption[]

  return (
    <>
      <Link href="/admin/prestations" className="mb-4 inline-flex items-center gap-1 text-sm text-brume hover:text-laque">
        <ChevronLeft className="size-4" /> Prestations
      </Link>
      <PageHeader title={svc.name} />
      {query.cree === '1' && <p className="mb-6 rounded-2xl bg-succes/10 px-4 py-3 text-sm text-succes">Prestation créée. Ajoutez des options si besoin.</p>}
      <div className="space-y-6">
        <Panel title="Informations">
          <ServiceForm service={svc} categories={(cats ?? []) as Category[]} />
        </Panel>
        <Panel title="Options" description="Suppléments que la cliente peut cocher : french, chrome, dépose… Leur durée s’ajoute au créneau.">
          <div className="space-y-4">
            {options.map((o) => (
              <div key={o.id} className="rounded-2xl border border-nude bg-white p-4">
                <OptionForm serviceId={svc.id} option={o} />
                <div className="mt-2 flex justify-end">
                  <DeleteOption id={o.id} />
                </div>
              </div>
            ))}
            <div className="rounded-2xl border border-dashed border-nude p-4">
              <OptionForm serviceId={svc.id} />
            </div>
          </div>
        </Panel>
        <Panel title="Zone sensible" description="Supprimer retire la prestation du site. Les rendez-vous passés sont conservés. Pour la masquer temporairement, désactivez plutôt « Réservable en ligne ».">
          <DeleteService id={svc.id} />
        </Panel>
      </div>
    </>
  )
}
