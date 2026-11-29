'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { LoaderCircle, Send } from 'lucide-react'
import { InspirationPicker } from './inspiration-picker'
import { uploadInspirations } from '@/lib/inspiration'

/** Ajout de photos d'inspiration après la réservation (page de confirmation). */
export function InspirationUpload({ token, remaining }: { token: string; remaining: number }) {
  const router = useRouter()
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function send() {
    setBusy(true)
    setError(null)
    const sent = await uploadInspirations(token, files)
    setBusy(false)
    if (sent < files.length) setError('Une photo n’a pas pu être envoyée. Réessayez avec une autre photo.')
    setFiles([])
    router.refresh()
  }

  return (
    <div className="mt-4">
      <InspirationPicker files={files} onChange={setFiles} max={remaining} />
      {files.length > 0 && (
        <button type="button" onClick={send} disabled={busy} className="btn-laque mt-4 w-full sm:w-auto">
          {busy ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
          Envoyer {files.length > 1 ? `les ${files.length} photos` : 'la photo'}
        </button>
      )}
      {error && <p className="mt-3 text-sm text-alerte">{error}</p>}
    </div>
  )
}
