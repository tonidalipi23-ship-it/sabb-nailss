'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bell } from 'lucide-react'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { getBrowserClient } from '@/lib/supabase/browser'

/** Met à jour le tableau de bord en direct et signale chaque nouvelle réservation. */
export function LiveRefresh() {
  const router = useRouter()
  const [toast, setToast] = useState<string | null>(null)

  useEffect(() => {
    const sb = getBrowserClient()
    const channel = sb
      .channel('rdv-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'appointments' }, (payload: RealtimePostgresChangesPayload<{ source?: string }>) => {
        router.refresh()
        if (payload.eventType === 'INSERT' && 'source' in payload.new && payload.new.source === 'online') {
          setToast('Nouvelle réservation en ligne')
        }
      })
      .subscribe()
    return () => {
      sb.removeChannel(channel)
    }
  }, [router])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(t)
  }, [toast])

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          className="fixed right-4 bottom-4 z-50 flex items-center gap-3 rounded-2xl bg-laque px-5 py-4 text-lait shadow-2xl"
          role="status"
        >
          <Bell className="size-5" /> {toast}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
