'use client'

import { useEffect, useMemo, useRef } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { MAX_INSPIRATIONS } from '@/lib/inspiration'

/** Trois cases : la cliente ajoute jusqu'à 3 photos de la pose qu'elle veut. */
export function InspirationPicker({ files, onChange, max = MAX_INSPIRATIONS }: { files: File[]; onChange: (files: File[]) => void; max?: number }) {
  const input = useRef<HTMLInputElement>(null)
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files])
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls])

  return (
    <div>
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: max }).map((_, i) => {
          if (urls[i]) {
            return (
              <div key={urls[i]} className="relative aspect-square overflow-hidden rounded-2xl bg-voile">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urls[i]} alt={`Inspiration ${i + 1}`} className="size-full object-cover" />
                <button
                  type="button"
                  onClick={() => onChange(files.filter((_, j) => j !== i))}
                  aria-label={`Retirer la photo ${i + 1}`}
                  className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-encre/75 text-lait"
                >
                  <X className="size-4" />
                </button>
              </div>
            )
          }
          if (i === files.length) {
            return (
              <button
                key="ajouter"
                type="button"
                onClick={() => input.current?.click()}
                className="grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-laque/40 bg-perle text-laque transition hover:border-laque hover:bg-voile"
              >
                <span className="flex flex-col items-center gap-1.5 text-sm font-semibold">
                  <ImagePlus className="size-7" aria-hidden /> Ajouter
                </span>
              </button>
            )
          }
          return <div key={`vide-${i}`} aria-hidden className="aspect-square rounded-2xl border border-dashed border-nude" />
        })}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const picked = [...(e.target.files ?? [])].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name))
          onChange([...files, ...picked].slice(0, max))
          e.target.value = ''
        }}
      />
    </div>
  )
}
