import { Mail, Phone } from 'lucide-react'
import { adminSettings, requireAdmin } from '@/lib/admin'
import { formatDate, telHref } from '@/lib/format'
import { Empty, PageHeader } from '@/components/admin/layout-bits'
import { MessageActions } from '@/components/admin/simple-forms'
import type { ContactMessage } from '@/lib/types'

export default async function MessagesPage() {
  const { supabase } = await requireAdmin()
  const s = await adminSettings(supabase)
  const { data } = await supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).limit(200)
  const messages = (data ?? []) as ContactMessage[]
  return (
    <>
      <PageHeader title="Messages" description="Envoyés depuis le formulaire de contact du site. Vous les recevez aussi par e-mail." />
      {messages.length === 0 ? (
        <Empty>Aucun message.</Empty>
      ) : (
        <ul className="space-y-4">
          {messages.map((m) => (
            <li key={m.id} className={`rounded-[1.5rem] border bg-perle p-5 ${m.read ? 'border-nude/70' : 'border-laque'}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {!m.read && <span className="mr-2 inline-block size-2 rounded-full bg-cerise" aria-label="Non lu" />}
                    {m.name}
                  </p>
                  <p className="text-sm text-brume">{formatDate(m.created_at, s.timezone, 'full', s.locale)}</p>
                </div>
                <div className="flex gap-2">
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent(`Re : votre message à ${s.brand_name}`)}`} className="inline-flex items-center gap-1.5 rounded-full border border-nude bg-white px-3 py-1.5 text-sm hover:border-laque">
                    <Mail className="size-4" /> Répondre
                  </a>
                  {m.phone && (
                    <a href={telHref(m.phone)} className="inline-flex items-center gap-1.5 rounded-full border border-nude bg-white px-3 py-1.5 text-sm hover:border-laque">
                      <Phone className="size-4" /> Appeler
                    </a>
                  )}
                </div>
              </div>
              <p className="mt-4 whitespace-pre-line">{m.message}</p>
              <p className="mt-3 text-sm text-brume">
                {m.email}
                {m.phone && `, ${m.phone}`}
              </p>
              <div className="mt-4 border-t border-nude pt-4">
                <MessageActions id={m.id} read={m.read} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
