import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getProduct } from '@/app/help/_lib/data.ts'
import { index, MAX_QUERY, search } from '@/app/help/_lib/help.ts'
import { helpDescription, helpJsonLd, helpPath, helpRobots, helpTitle, HELP_NOTE, jsonLdText, videoPath, videoSlugs } from '@/app/help/_lib/seo.ts'
import { HelpPlayer } from '@/components/help/HelpPlayer'
import { YOUTUBE_CHANNEL } from '@/app/help/_lib/youtube.ts'
import { HELP_PATH, SITE_URL, V3D_NAME } from '@/site'

/**
 * A brand's help page, reached from the QR code on the box or in the manual: every support video of one product,
 * and a search that plays the exact part that answers a question. The search runs in the browser; without
 * JavaScript the form sends ?q= and the same search runs here.
 */
type Props = { params: Promise<{ brand: string; product: string }>; searchParams: Promise<{ q?: string | string[]; part?: string | string[] }> }
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v ?? '').slice(0, MAX_QUERY)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand, product } = await params
  const p = await getProduct(brand, product).catch(() => null)
  if (!p) return { title: 'Help videos', robots: { index: false, follow: false } }
  return {
    title: { absolute: helpTitle(p) },
    description: helpDescription(p),
    alternates: { canonical: helpPath(p) },
    // in search only when published, not a test brand, and every video has its voice and a still: see seo.ts
    robots: helpRobots(p),
  }
}

export default async function HelpPage({ params, searchParams }: Props) {
  const [{ brand, product }, sp] = await Promise.all([params, searchParams])
  const p = await getProduct(brand, product)
  if (!p || !p.videos.length) notFound()
  const q = one(sp.q).trim()
  const hits = q ? search(index(p), q) : []
  const ld = helpJsonLd(p, SITE_URL)
  const slugs = videoSlugs(p.videos)
  const pages = Object.fromEntries(p.videos.map((v, i) => [v.id, videoPath(p, slugs[i])]))
  return (
    // the page spans the screen so the player can be as large as the screen allows; text keeps a readable width
    // .rl-paper: the website's paper look (globals.css), the same as every company page
    <main id="main" className="rl-paper mx-auto w-full max-w-[1760px] px-3 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-3xl">
        <Link href={HELP_PATH} aria-label={`${V3D_NAME} help library`} className="mb-2 inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/3dlor/3dlor-horizontal.svg" alt={V3D_NAME} width={505} height={148} className="-ml-[0.45rem] h-10 w-auto" />
        </Link>
        <p className="font-medium text-muted"><Link href={`/help/${p.brand_slug}`} className="rl-link hover:text-foreground">← All {p.brand_name} products</Link></p>
        <h1 className="mt-1 text-[2rem] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-5xl">{p.product_name} help videos</h1>
        <p className="mt-2 text-sm text-muted">{HELP_NOTE}</p>
      </div>
      <HelpPlayer product={p} initialQuery={q} initialHits={hits} initialPart={one(sp.part)} counts={process.env.HELP_COUNTS === '1'} pages={pages} />
      <footer className="mx-auto mt-16 max-w-3xl border-t border-line pt-6 text-sm text-muted">
        Help videos made with <a href="/3dlor" className="rl-link text-accent">3Dlor</a> by Radlor. <a href={YOUTUBE_CHANNEL} target="_blank" rel="noopener" className="rl-link text-accent">3Dlor on YouTube ↗</a>
      </footer>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(ld) }} />}
    </main>
  )
}
