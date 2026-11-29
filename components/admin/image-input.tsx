'use client'

import { useRef, useState } from 'react'
import { ImagePlus, LoaderCircle, X } from 'lucide-react'
import { getBrowserClient } from '@/lib/supabase/browser'

/** Réduit la photo (1800 px max, WebP) avant l'envoi : rapide même en 4G. */
async function compress(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file
  const bitmap = await createImageBitmap(file).catch(() => null)
  if (!bitmap) return file
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? file), 'image/webp', 0.86))
}

export function ImageInput({
  name,
  defaultValue,
  folder,
  label = 'Photo',
  aspect = 'aspect-[4/5]',
}: {
  name: string
  defaultValue?: string | null
  folder: string
  label?: string
  aspect?: string
}) {
  const [url, setUrl] = useState(defaultValue ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  async function onFile(file: File | undefined) {
    if (!file) return
    setLoading(true)
    setError(null)
    try {
      const blob = await compress(file)
      const ext = blob.type === 'image/webp' ? 'webp' : file.name.split('.').pop() || 'jpg'
      const path = `${folder}/${crypto.randomUUID()}.${ext}`
      const sb = getBrowserClient()
      const { error: upErr } = await sb.storage.from('media').upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
      if (upErr) throw upErr
      setUrl(sb.storage.from('media').getPublicUrl(path).data.publicUrl)
    } catch (e) {
      setError(e instanceof Error ? `Envoi impossible : ${e.message}` : 'Envoi impossible.')
    } finally {
      setLoading(false)
      if (input.current) input.current.value = ''
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      <input type="hidden" name={name} value={url} />
      <div className={`relative w-full max-w-[14rem] overflow-hidden rounded-2xl border border-dashed border-nude bg-white ${aspect}`}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-sm text-brume hover:text-laque"
          >
            <ImagePlus className="size-6" />
            Ajouter une photo
          </button>
        )}
        {loading && (
          <div className="absolute inset-0 grid place-items-center bg-white/70">
            <LoaderCircle className="size-6 animate-spin text-laque" />
          </div>
        )}
        {url && !loading && (
          <div className="absolute inset-x-2 bottom-2 flex gap-2">
            <button type="button" onClick={() => input.current?.click()} className="flex-1 rounded-full bg-white/90 px-3 py-1.5 text-xs font-semibold">
              Remplacer
            </button>
            <button type="button" onClick={() => setUrl('')} className="grid size-7 place-items-center rounded-full bg-white/90" aria-label="Retirer la photo">
              <X className="size-4" />
            </button>
          </div>
        )}
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      {error && <p className="mt-2 text-sm text-alerte">{error}</p>}
    </div>
  )
}
