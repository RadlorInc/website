import type { Metadata } from 'next'
import Link from 'next/link'
import { COMPANY, HELP_PATH, SAMPLES_PATH, SITE_URL, V3D_NAME, V3D_PATH } from '@/site'
import { listLibrary } from '@/app/help/_lib/data.ts'
import { clock } from '@/app/help/_lib/help.ts'
import { HELP_NOTE } from '@/app/help/_lib/seo.ts'
import { YOUTUBE_CHANNEL } from '@/app/help/_lib/youtube.ts'

/**
 * The help library: every help page that the index rule allows (app/help/_lib/seo.ts `indexable`), grouped by brand.
 * It is the one place on the site that links to the help pages, so a visitor and a crawler both find them
 * (founder, 2026-12-12). Demo and test products are never here.
 *
 * ⚠️ Rendered on every request, like app/sitemap.ts: a newly published product must show at once. With an ISR
 * `revalidate`, Vercel kept the build-time copy of the sitemap (12 Dec 2026), and this page reads the same table.
 */
export const dynamic = 'force-dynamic'

const TITLE = 'Help library'

export async function generateMetadata(): Promise<Metadata> {
  const brands = await listLibrary().catch(() => [])
  return {
    title: TITLE,
    description: `Live 3D how-to, setup and fix videos for real products, made by ${V3D_NAME}. Pick a product, then tap the step you need.`,
    alternates: { canonical: HELP_PATH },
    openGraph: { url: `${SITE_URL}${HELP_PATH}`, title: `${TITLE} · ${COMPANY}` },
    // An empty library is not a page worth a search result.
    robots: brands.length ? { index: true, follow: true } : { index: false, follow: true },
  }
}

export default async function HelpLibrary() {
  const brands = await listLibrary().catch(() => [])
  const products = brands.reduce((n, b) => n + b.cards.length, 0)
  const videos = brands.reduce((n, b) => n + b.cards.reduce((m, c) => m + c.videos, 0), 0)
  return (
    <section className="mx-auto max-w-[76rem] px-6 pt-14 pb-16 sm:pt-24">
      <Link href={V3D_PATH} aria-label={`${V3D_NAME}: what it is`} className="mb-4 inline-block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/3dlor/3dlor-horizontal.svg" alt={V3D_NAME} width={505} height={148} className="-ml-[0.55rem] h-12 w-auto" />
      </Link>
      <h1 className="font-display max-w-[15ch] text-[2.9rem] leading-[0.98] sm:text-8xl">Help library</h1>
      <p className="mt-6 max-w-[36rem] text-xl leading-relaxed text-muted">
        {products
          ? `${products} ${products === 1 ? 'product' : 'products'}, ${videos} ${videos === 1 ? 'video' : 'videos'}. Each one plays live in 3D. Pick your product, then tap the step you need.`
          : 'The first products are on their way. Each one will play live in 3D, one step at a time.'}
      </p>
      {brands.map(b => (
        <div key={b.slug} className="mt-14">
          <h2 className="text-2xl font-semibold tracking-[-0.02em]">{b.name}</h2>
          <ul className="wall !mt-6">
            {b.cards.map(c => (
              <li key={c.slug}>
                <Link href={`/help/${b.slug}/${c.slug}`}>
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
        </div>
      ))}
      <p className="mt-10 text-sm text-muted">{HELP_NOTE} The brand names only say which product a video is for.</p>
      <p className="mt-3 text-sm"><a href={YOUTUBE_CHANNEL} target="_blank" rel="noopener" className="rl-link text-accent">3Dlor on YouTube ↗</a></p>
      <p className="mt-10 text-lg">
        Want this for your product? <Link href={V3D_PATH} className="rl-link text-accent">See {V3D_NAME}</Link>
        {' '}or <Link href={SAMPLES_PATH} className="rl-link text-accent">the samples</Link>.
      </p>
    </section>
  )
}
