'use client'
import { getBrowserClient } from '@/lib/supabase/browser'

export const MAX_INSPIRATIONS = 3

/** Réduit la photo (1600 px, JPEG) pour un envoi rapide depuis le téléphone. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('compression'))), 'image/jpeg', 0.82),
    )
  } catch {
    return file
  }
}

/** Envoie les photos dans le dossier du rendez-vous. Renvoie le nombre de photos envoyées. */
export async function uploadInspirations(token: string, files: File[]) {
  const bucket = getBrowserClient().storage.from('inspirations')
  let sent = 0
  for (const [i, file] of files.slice(0, MAX_INSPIRATIONS).entries()) {
    const blob = await shrink(file)
    const type = blob.type || file.type || 'image/jpeg'
    const ext = type === 'image/jpeg' ? 'jpg' : type.split('/')[1] || 'jpg'
    const { error } = await bucket.upload(`${token}/${Date.now()}-${i + 1}.${ext}`, blob, { contentType: type, upsert: false })
    if (error) console.error('[inspiration]', error.message)
    else sent++
  }
  return sent
}
