import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CalendarPlus, ChevronLeft } from 'lucide-react'
import { adminSettings, requireAdmin } from '@/lib/admin'
import { formatDate, formatPrice } from '@/lib/format'
import { Empty, PageHeader, Panel, Stat } from '@/components/admin/layout-bits'
import { ClientForm } from '@/components/admin/simple-forms'
import { StatusBadge } from '@/components/admin/ui'
import type { Appointment, Client } from '@/lib/types'

export default async function ClientPage({ params }: PageProps<'/admin/clientes/[id]'>) {
  const { id } = await params
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const [{ data: client }, { data: history }] = await Promise.all([
    supabase.from('clients').select('*').eq('id', id).maybeSingle<Client>(),
    supabase.from('appointments').select('*').eq('client_id', id).neq('status', 'expired').order('starts_at', { ascending: false }),
  ])
  if (!client) notFound()
  const list = (history ?? []) as Appointment[]
  const done = list.filter((a) => a.status === 'completed')
  const spent = done.reduce((n, a) => n + a.total_cents, 0)
  const noShows = list.filter((a) => a.status === 'no_show').length

  return (
    <>
      <Link href="/admin/clientes" className="mb-4 inline-flex items-center gap-1 text-sm text-brume hover:text-laque">
        <ChevronLeft className="size-4" /> Toutes les clientes
      </Link>
      <PageHeader
        title={`${client.first_name} ${client.last_name}`}
        description={`Cliente depuis le ${formatDate(client.created_at, s.timezone, 'long', s.locale)}`}
        actions={
          <Link href={`/admin/agenda/nouveau?cliente=${client.id}`} className="btn-laque px-5 py-2.5 text-sm">
            <CalendarPlus className="size-4" /> Nouveau rendez-vous
          </Link>
        }
      />
      <div className="mb-6 grid grid-cols-3 gap-3">
        <Stat label="Visites" value={done.length} />
        <Stat label="Total dépensé" value={formatPrice(spent, s.currency, s.locale)} />
        <Stat label="Absences" value={noShows} />
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Panel title="Coordonnées et notes">
          <ClientForm client={client} />
        </Panel>
        <Panel title="Historique">
          {list.length === 0 ? (
            <Empty>Aucun rendez-vous.</Empty>
          ) : (
            <ul className="-my-3 divide-y divide-nude">
              {list.map((a) => (
                <li key={a.id}>
                  <Link href={`/admin/agenda/${a.id}`} className="flex items-center justify-between gap-4 py-3 hover:text-laque">
                    <span>
                      <span className="block text-sm font-semibold">{formatDate(a.starts_at, s.timezone, 'full', s.locale)}</span>
                      <span className="text-sm text-brume">{a.service_name}</span>
                    </span>
                    <StatusBadge status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  )
}
