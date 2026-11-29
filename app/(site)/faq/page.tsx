import type { Metadata } from 'next'
import Link from 'next/link'
import { PageIntro, CtaBand } from '@/components/site/blocks'
import { FaqList } from '@/components/site/faq-list'
import { getFaqs } from '@/lib/data'

export const revalidate = 60
export const metadata: Metadata = { title: 'Questions fréquentes' }

export default async function FaqPage() {
  const faqs = await getFaqs()
  return (
    <>
      <PageIntro title="Questions fréquentes">
        Une question qui n&apos;est pas ici ?{' '}
        <Link href="/contact" className="link-underline text-laque">
          Écrivez à l&apos;atelier
        </Link>
        .
      </PageIntro>
      <div className="mx-auto max-w-4xl px-5 pb-20 md:px-8 md:pb-28">
        <FaqList items={faqs} />
      </div>
      <CtaBand title="Tout est clair ?" text="Choisissez votre prestation et votre créneau en quelques secondes." />
    </>
  )
}
