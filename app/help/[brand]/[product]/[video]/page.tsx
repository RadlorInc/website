import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getProduct } from '@/app/help/_lib/data.ts'
import { clock } from '@/app/help/_lib/help.ts'
import { fullName, helpPath, helpRobots, HELP_NOTE, jsonLdText, howTo, videoDescription, videoJsonLd, videoPath, videoSlugs, videoTitle } from '@/app/help/_lib/seo.ts'
import { YOUTUBE_CHANNEL, youtubeUrl } from '@/app/help/_lib/youtube.ts'
import { HelpPlayer } from '@/components/help/HelpPlayer'
import { HELP_PATH, SITE_URL, V3D_NAME } from '@/site'

/**
 * The page of ONE help video (founder, 13 Dec 2026: "har video ka alag page"), so a Google "how to ..." search lands on
 * the page that answers exactly that question: the how-to as H1, the live 3D player on this video (from its first step),
 * every step's words in the HTML (readable without JavaScript), the YouTube twin, and the other videos of the product.
 * The product page /help/<brand>/<product> is the overview and links here. No video file: see "one page per video" in seo.ts.
 */
type Props = { params: Promise<{ brand: string; product: string; video: string }>; searchParams: Promise<{ part?: string | string[] }> }
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v ?? '').slice(0, 80)

async function find(brand: string, product: string, slug: string) {
  const p = await getProduct(brand, product).catch(() => null)
  if (!p || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length > 80) return null
  const slugs = videoSlugs(p.videos)
  const i = slugs.indexOf(slug)
  return i < 0 ? null : { p, v: p.videos[i], slugs }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand, product, video } = await params
  const w = await find(brand, product, video)
  if (!w) return { title: 'Help video', robots: { index: false, follow: false } }
  const still = w.v.parts.find(pt => pt.still_path)
  return {
    title: { absolute: videoTitle(w.p, w.v) },
    description: videoDescription(w.p, w.v),
    alternates: { canonical: videoPath(w.p, video) },
    // the same rule as the product page: published, not a test brand, every video has its voice and a still (seo.ts)
    robots: helpRobots(w.p),
    openGraph: {
      title: videoTitle(w.p, w.v), description: videoDescription(w.p, w.v), url: videoPath(w.p, video),
      ...(still ? { images: [`/api/help/still/${still.id}`] } : {}),
    },
  }
}

export default async function VideoPage({ params, searchParams }: Props) {
  const [{ brand, product, video }, sp] = await Promise.all([params, searchParams])
  const w = await find(brand, product, video)
  if (!w) notFound()
  const { p, v, slugs } = w
  const part = one(sp.part)
  const yt = youtubeUrl(v.model_id)
  const ld = videoJsonLd(p, v, video, SITE_URL)
  const others = p.videos.map((o, i) => ({ o, slug: slugs[i] })).filter(x => x.o.id !== v.id)
  return (
    <main id="main" className="rl-paper mx-auto w-full max-w-[1760px] px-3 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-3xl">
        <Link href={HELP_PATH} aria-label={`${V3D_NAME} help library`} className="mb-2 inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/3dlor/3dlor-horizontal.svg" alt={V3D_NAME} width={505} height={148} className="-ml-[0.45rem] h-10 w-auto" />
        </Link>
        <p className="font-medium text-muted"><Link href={helpPath(p)} className="rl-link hover:text-foreground">← All {fullName(p)} help videos</Link></p>
        <h1 className="mt-1 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-4xl">{videoTitle(p, v)}</h1>
        <p className="mt-2 text-sm text-muted">
          {clock(v.duration_s)} · {v.parts.length} {v.parts.length === 1 ? 'step' : 'steps'}
          {yt && <> · <a href={yt} target="_blank" rel="noopener" className="rl-link text-accent">Watch on YouTube ↗</a></>}
        </p>
        <p className="mt-1 text-sm text-muted">{HELP_NOTE}</p>
      </div>
      <HelpPlayer product={{ ...p, videos: [v] }} initialQuery="" initialHits={[]} initialPart={part} counts={process.env.HELP_COUNTS === '1'} single />
      {others.length > 0 && (
        <nav aria-label={`More ${fullName(p)} help`} className="mx-auto mt-12 max-w-3xl">
          <h2 className="text-xl font-semibold tracking-[-0.02em]">More {fullName(p)} help</h2>
          <ul className="mt-3 space-y-1">
            {others.map(({ o, slug }) => (
              <li key={o.id}>
                <Link href={videoPath(p, slug)} className="rl-link hover:text-accent">{howTo(o.title)}</Link>
                <span className="text-sm text-muted"> · {clock(o.duration_s)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4"><Link href={helpPath(p)} className="rl-link text-accent">All {fullName(p)} help videos, with search →</Link></p>
        </nav>
      )}
      <footer className="mx-auto mt-16 max-w-3xl border-t border-line pt-6 text-sm text-muted">
        Help videos made with <a href="/3dlor" className="rl-link text-accent">3Dlor</a> by Radlor. <a href={YOUTUBE_CHANNEL} target="_blank" rel="noopener" className="rl-link text-accent">3Dlor on YouTube ↗</a>
      </footer>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(ld) }} />}
    </main>
  )
}
