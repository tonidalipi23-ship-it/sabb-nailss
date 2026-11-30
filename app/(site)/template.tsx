/** Transition douce entre les pages (CSS : visible même avant le chargement du JavaScript). */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-entree">{children}</div>
}
