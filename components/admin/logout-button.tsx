'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { getBrowserClient } from '@/lib/supabase/browser'

export function LogoutButton() {
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={async () => {
        await getBrowserClient().auth.signOut()
        router.replace('/admin/login')
        router.refresh()
      }}
      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-nude bg-perle px-4 py-3.5 text-brume hover:border-laque hover:text-laque"
    >
      <LogOut className="size-4" /> Se déconnecter
    </button>
  )
}
