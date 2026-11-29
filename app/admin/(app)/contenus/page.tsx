import Link from 'next/link'
import { adminSettings, requireAdmin } from '@/lib/admin'
import { cn } from '@/lib/cn'
import { Empty, PageHeader, Panel } from '@/components/admin/layout-bits'
import { DeleteFaq, DeleteGalleryItem, DeleteTestimonial, FaqForm, GalleryItemForm, HomeContentForm, TestimonialForm } from '@/components/admin/simple-forms'
import { Visual } from '@/components/ui/visual'
import type { Faq, GalleryItem, Testimonial } from '@/lib/types'

const TABS = [
  { id: 'accueil', label: 'Accueil et atelier' },
  { id: 'galerie', label: 'Galerie' },
  { id: 'avis', label: 'Avis clientes' },
  { id: 'faq', label: 'FAQ' },
]

export default async function ContentPage({ searchParams }: PageProps<'/admin/contenus'>) {
  const params = await searchParams
  const tab = TABS.some((t) => t.id === params.onglet) ? (params.onglet as string) : 'accueil'
  const { supabase } = await requireAdmin()

  return (
    <>
      <PageHeader title="Contenus du site" description="Textes, photos, avis et questions fréquentes, sans toucher au code." />
      <nav className="scroll-x -mx-4 mb-6 flex gap-2 px-4 sm:mx-0 sm:px-0" aria-label="Rubriques">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/admin/contenus?onglet=${t.id}`}
            className={cn('shrink-0 rounded-full border px-4 py-2 text-sm', tab === t.id ? 'border-laque bg-laque text-lait' : 'border-nude bg-perle hover:border-laque')}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      {tab === 'accueil' && <Home supabase={supabase} />}
      {tab === 'galerie' && <Gallery supabase={supabase} />}
      {tab === 'avis' && <Reviews supabase={supabase} />}
      {tab === 'faq' && <Faqs supabase={supabase} />}
    </>
  )
}

type Sb = Awaited<ReturnType<typeof requireAdmin>>['supabase']

async function Home({ supabase }: { supabase: Sb }) {
  const s = await adminSettings(supabase)
  return (
    <Panel>
      <HomeContentForm s={s} />
    </Panel>
  )
}

async function Gallery({ supabase }: { supabase: Sb }) {
  const { data } = await supabase.from('gallery_items').select('*').order('position')
  const items = (data ?? []) as GalleryItem[]
  const placeholders = items.filter((i) => !i.image_url).length
  return (
    <div className="space-y-6">
      {placeholders > 0 && (
        <p className="rounded-2xl bg-alerte/10 px-4 py-3 text-sm text-alerte">
          {placeholders} emplacement{placeholders > 1 ? 's' : ''} sans photo : ajoutez vos réalisations ou retirez-les.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Panel title="Ajouter une réalisation">
          <GalleryItemForm />
        </Panel>
        {items.map((item) => (
          <Panel key={item.id} actions={<DeleteGalleryItem id={item.id} />}>
            {!item.image_url && <Visual finish={item.finish} className="mb-3 aspect-[4/3] rounded-2xl" />}
            <GalleryItemForm item={item} />
          </Panel>
        ))}
      </div>
    </div>
  )
}

async function Reviews({ supabase }: { supabase: Sb }) {
  const { data } = await supabase.from('testimonials').select('*').order('position')
  const items = (data ?? []) as Testimonial[]
  return (
    <div className="space-y-6">
      <p className="text-sm text-brume">Publiez de vrais avis reçus (Instagram, Google, message), avec l’accord de la cliente. La section « avis » est masquée tant qu’aucun avis n’est publié.</p>
      <Panel title="Ajouter un avis">
        <TestimonialForm />
      </Panel>
      {items.length === 0 ? (
        <Empty>Aucun avis.</Empty>
      ) : (
        items.map((t) => (
          <Panel key={t.id} actions={<DeleteTestimonial id={t.id} />}>
            <TestimonialForm t={t} />
          </Panel>
        ))
      )}
    </div>
  )
}

async function Faqs({ supabase }: { supabase: Sb }) {
  const { data } = await supabase.from('faqs').select('*').order('position')
  const items = (data ?? []) as Faq[]
  return (
    <div className="space-y-6">
      <Panel title="Ajouter une question">
        <FaqForm />
      </Panel>
      {items.map((f) => (
        <Panel key={f.id} actions={<DeleteFaq id={f.id} />}>
          <FaqForm f={f} />
        </Panel>
      ))}
    </div>
  )
}
