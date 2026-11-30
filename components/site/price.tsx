/**
 * Prix « à la suisse » (30.–). Le tiret du Bodoni est un filet presque invisible :
 * on le compose dans la police de texte pour qu'il reste lisible.
 */
export function Price({ value, className = '' }: { value: string; className?: string }) {
  const m = value.match(/^(.*\d)\.[-–]$/)
  if (!m) return <span className={className}>{value}</span>
  return (
    <span className={`whitespace-nowrap ${className}`}>
      {m[1]}.<span className="font-sans text-[0.72em] font-medium">–</span>
    </span>
  )
}
