import Link from 'next/link'
import { Search } from 'lucide-react'
import { requireAdmin } from '@/lib/admin'
import { initials } from '@/lib/format'
import { Empty, PageHeader } from '@/components/admin/layout-bits'
import type { Client } from '@/lib/types'

export default async function ClientsPage({ searchParams }: PageProps<'/admin/clientes'>) {
  const params = await searchParams
  const q = typeof params.q === 'string' ? params.q.trim().slice(0, 60) : ''
  const { supabase } = await requireAdmin()

  let query = supabase.from('clients').select('*, appointments(count)').order('last_name').limit(300)
  if (q) {
    const term = `%${q.replace(/[%_,()]/g, ' ')}%`
    query = query.or(`first_name.ilike.${term},last_name.ilike.${term},email.ilike.${term},phone.ilike.${term}`)
  }
  const { data } = await query
  const clients = (data ?? []) as (Client & { appointments: { count: number }[] })[]

  return (
    <>
      <PageHeader title="Clientes" description="Coordonnées, notes (allergies, préférences) et historique de chaque cliente." />
      <form className="relative mb-6 max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-brume" />
        <input
          name="q"
          defaultValue={q}
          placeholder="Rechercher par nom, e-mail ou téléphone"
          className="w-full rounded-full border border-nude bg-perle py-3 pr-4 pl-11 outline-none focus:border-laque"
        />
      </form>
      {clients.length === 0 ? (
        <Empty>{q ? 'Aucune cliente ne correspond à cette recherche.' : 'Les clientes apparaîtront ici dès la première réservation.'}</Empty>
      ) : (
        <ul className="divide-y divide-nude rounded-[1.5rem] border border-nude/70 bg-perle px-5">
          {clients.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/clientes/${c.id}`} className="flex items-center gap-4 py-3.5 hover:text-laque">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-voile text-sm font-semibold text-laque">
                  {initials(c.first_name, c.last_name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {c.first_name} {c.last_name}
                  </span>
                  <span className="block truncate text-sm text-brume">{[c.phone, c.email].filter(Boolean).join(', ')}</span>
                </span>
                <span className="shrink-0 text-sm text-brume">{c.appointments?.[0]?.count ?? 0} rdv</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
