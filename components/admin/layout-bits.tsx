import { cn } from '@/lib/cn'

export function PageHeader({ title, description, actions }: { title: string; description?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="display-md text-laque">{title}</h1>
        {description && <p className="mt-1.5 max-w-[60ch] text-brume">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({ title, description, children, className, actions }: { title?: string; description?: React.ReactNode; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={cn('min-w-0 rounded-[1.5rem] border border-nude/70 bg-perle p-5 sm:p-6', className)}>
      {(title || actions) && (
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            {title && <h2 className="text-[1.1rem] font-medium text-laque">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-brume">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-nude px-5 py-8 text-center text-sm text-brume">{children}</p>
}

export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="rounded-[1.25rem] border border-nude/70 bg-perle p-5">
      <p className="text-sm text-brume">{label}</p>
      <p className="mt-1 font-display text-[2rem] leading-tight font-semibold tabular-nums text-laque [font-variation-settings:'opsz'_18]">{value}</p>
      {sub && <p className="mt-1 text-xs text-brume">{sub}</p>}
    </div>
  )
}

/** Section repliée : le titre seul, le contenu s'ouvre au toucher. */
export function Collapsible({ title, description, children, id }: { title: string; description?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <details id={id} className="group scroll-mt-24 rounded-2xl border border-nude/80 bg-perle">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-4">
        <span className="min-w-0 flex-1">
          <span className="block font-medium text-laque">{title}</span>
          {description && <span className="block text-sm text-brume">{description}</span>}
        </span>
        <span aria-hidden className="grid size-8 place-items-center rounded-full bg-voile text-xl leading-none text-laque transition duration-300 group-open:rotate-45">+</span>
      </summary>
      <div className="border-t border-nude px-4 pt-4 pb-5">{children}</div>
    </details>
  )
}
