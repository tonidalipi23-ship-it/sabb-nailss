import Image from 'next/image'
import { cn } from '@/lib/cn'

export const FINISHES: Record<string, string> = {
  cerise: 'Rouge laque',
  noir: 'Noir brillant',
  lait: 'Blanc laiteux',
  nude: 'Nude rosé',
  french: 'French',
  'baby-boomer': 'Baby boomer',
  chrome: 'Chrome perle',
  'oeil-de-chat': 'Œil-de-chat',
  paillettes: 'Paillettes',
  marbre: 'Marbre',
}

type Props = {
  src?: string | null
  finish?: string
  alt?: string
  nail?: boolean
  className?: string
  sizes?: string
  priority?: boolean
  /** Cadrage de la photo, ex. « center 75% » pour garder les ongles visibles. */
  position?: string
}

/**
 * Affiche une photo, ou à défaut une « finition » dessinée en CSS
 * (rouge laque, chrome, french…) tant qu'aucune photo n'est importée.
 */
export function Visual({ src, finish = 'cerise', alt = '', nail, className, sizes = '50vw', priority, position }: Props) {
  const finishClass = FINISHES[finish] ? `finish-${finish}` : 'finish-cerise'
  return (
    <div
      className={cn('relative overflow-hidden', !src && `finish ${finishClass}`, nail && 'nail', className)}
      role={src ? undefined : 'img'}
      aria-label={src ? undefined : alt || FINISHES[finish]}
    >
      {src && <Image src={src} alt={alt} fill sizes={sizes} priority={priority} quality={85} className="object-cover" style={position ? { objectPosition: position } : undefined} />}
    </div>
  )
}
