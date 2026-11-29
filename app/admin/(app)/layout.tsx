import { AdminShell } from '@/components/admin/shell'
import { LiveRefresh } from '@/components/admin/live-refresh'
import { adminSettings, requireAdmin } from '@/lib/admin'

export default async function AdminAppLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireAdmin()
  const [settings, pending] = await Promise.all([
    adminSettings(supabase),
    supabase.from('appointments').select('id', { count: 'exact', head: true }).eq('status', 'pending').gte('starts_at', new Date().toISOString()),
  ])
  return (
    <AdminShell
      brand={settings.brand_name}
      email={user.email ?? ''}
      badges={{ '/admin/agenda': pending.count ?? 0 }}
    >
      {children}
      <LiveRefresh />
    </AdminShell>
  )
}
