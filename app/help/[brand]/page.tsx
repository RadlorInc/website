import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getBrand } from '@/app/help/_lib/data.ts'
import { YOUTUBE_CHANNEL } from '@/app/help/_lib/youtube.ts'
import { clock } from '@/app/help/_lib/help.ts'

/**
 * A brand's help hub: every published product of the brand as a card (the website's sample wall), each card opens that
 * product's help page. One link for the brand to share, like a channel page with all its videos.
 */
type Props = { params: Promise<{ brand: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand } = await params
  const b = await getBrand(brand).catch(() => null)
  return {
    title: b ? { absolute: `${b.name} help videos` } : 'Help videos',
    description: b ? `Short how-to and setup videos for every ${b.name} product. Pick a product, then tap the step you need.` : undefined,
    alternates: { canonical: `/help/${brand}` },
    robots: { index: false, follow: false },   // a brand decides later whether its help pages are in search results
  }
}

export default async function BrandHelp({ params }: Props) {
  const { brand } = await params
  const b = await getBrand(brand)
  if (!b || !b.cards.length) notFound()
  const n = b.cards.reduce((s, c) => s + c.videos, 0)
  return (
    <main id="main" className="rl-paper mx-auto w-full max-w-[76rem] px-4 py-6 sm:px-6 sm:py-10">
      <p className="font-medium text-muted">{b.name}</p>
      <h1 className="mt-1 text-[2rem] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-5xl">Help videos</h1>
      <p className="mt-3 max-w-[40rem] text-lg text-muted">
        {b.cards.length} {b.cards.length === 1 ? 'product' : 'products'}, {n} {n === 1 ? 'video' : 'videos'}. Pick your product, then tap the step you need.
      </p>
      <ul className="wall">
        {b.cards.map(c => (
          <li key={c.slug}>
            <Link href={`/help/${brand}/${c.slug}`}>
              {c.stillPart
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={`/api/help/still/${c.stillPart}`} alt="" loading="lazy" />
                : <span aria-hidden="true" className="col-span-2 mb-3 grid aspect-[16/10] place-items-center bg-[#e8e4dc] text-3xl">▶</span>}
              <strong>{c.name}</strong>
              <span>{c.videos} {c.videos === 1 ? 'video' : 'videos'} · {clock(c.seconds)}</span>
              <em>{c.first}</em>
            </Link>
          </li>
        ))}
      </ul>
      <footer className="mt-16 border-t border-line pt-6 text-sm text-muted">
        Help videos made with <a href="/3dlor" className="rl-link text-accent">3Dlor</a> by Radlor. <a href={YOUTUBE_CHANNEL} target="_blank" rel="noopener" className="rl-link text-accent">3Dlor on YouTube ↗</a>
      </footer>
    </main>
  )
}
