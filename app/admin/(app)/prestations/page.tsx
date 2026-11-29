import Link from 'next/link'
import { Plus } from 'lucide-react'
import { adminSettings, requireAdmin } from '@/lib/admin'
import { formatDuration, formatPrice } from '@/lib/format'
import { Empty, PageHeader, Panel } from '@/components/admin/layout-bits'
import { CategoryForm, DeleteCategory } from '@/components/admin/simple-forms'
import { Visual } from '@/components/ui/visual'
import type { Category, Service } from '@/lib/types'

export default async function ServicesAdminPage() {
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const [{ data: cats }, { data: svcs }] = await Promise.all([
    supabase.from('categories').select('*').order('position'),
    supabase.from('services').select('*, service_options(id)').order('position'),
  ])
  const categories = (cats ?? []) as Category[]
  const services = (svcs ?? []) as (Service & { service_options: { id: string }[] })[]
  const groups = [
    ...categories.map((c) => ({ category: c as Category | null, items: services.filter((x) => x.category_id === c.id) })),
    { category: null, items: services.filter((x) => !x.category_id || !categories.some((c) => c.id === x.category_id)) },
  ].filter((g) => g.category || g.items.length)

  return (
    <>
      <PageHeader
        title="Prestations"
        description="Tarifs, durées, options et photos. Les changements sont visibles sur le site en moins d’une minute."
        actions={
          <Link href="/admin/prestations/nouvelle" className="btn-laque px-5 py-2.5 text-sm">
            <Plus className="size-4" /> Nouvelle prestation
          </Link>
        }
      />
      <div className="space-y-6">
        {groups.map((g) => (
          <Panel key={g.category?.id ?? 'none'} title={g.category ? g.category.name : 'Sans catégorie'} description={g.category && !g.category.active ? 'Catégorie masquée sur le site' : undefined}>
            {g.items.length === 0 ? (
              <Empty>Aucune prestation dans cette catégorie.</Empty>
            ) : (
              <ul className="-my-2 divide-y divide-nude">
                {g.items.map((x) => (
                  <li key={x.id}>
                    <Link href={`/admin/prestations/${x.id}`} className="flex items-center gap-4 py-3 hover:text-laque">
                      <Visual src={x.image_url} finish={x.finish} nail={!x.image_url} sizes="48px" className={x.image_url ? 'size-11 rounded-xl' : 'h-11 w-7'} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">
                          {x.name}
                          {!x.active && <span className="ml-2 rounded-full bg-encre/8 px-2 py-0.5 text-xs font-normal text-brume">masquée</span>}
                          {x.popular && <span className="ml-2 rounded-full bg-cerise/10 px-2 py-0.5 text-xs font-normal text-cerise">accueil</span>}
                        </span>
                        <span className="text-sm text-brume">
                          {formatDuration(x.duration_minutes)}
                          {x.service_options.length > 0 && `, ${x.service_options.length} option${x.service_options.length > 1 ? 's' : ''}`}
                        </span>
                      </span>
                      <span className="font-semibold tabular-nums">{formatPrice(x.price_cents, s.currency, s.locale)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {g.category && (
              <details className="mt-5 border-t border-nude pt-4">
                <summary className="cursor-pointer text-sm text-brume hover:text-laque">Modifier la catégorie</summary>
                <div className="mt-4 space-y-3">
                  <CategoryForm category={g.category} />
                  <DeleteCategory id={g.category.id} />
                </div>
              </details>
            )}
          </Panel>
        ))}
        <Panel title="Ajouter une catégorie">
          <CategoryForm />
        </Panel>
      </div>
    </>
  )
}
