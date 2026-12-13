import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { clock } from '@/app/help/_lib/help.ts'
import { HELP_NOTE, helpPath, indexable, jsonLdText, watchable, watchDescription, watchJsonLd, watchPath, watchTitle } from '@/app/help/_lib/seo.ts'
import { HELP_PATH, SITE_URL, V3D_NAME } from '@/site'
import { getWatch } from './watch.ts'
import { SeekOnLoad } from './SeekOnLoad'

/**
 * The watch page of ONE help video: the rendered MP4 (same film, same voice) in a <video> at the top, so Google can
 * index it as a video (see "watch pages" in app/help/_lib/seo.ts). The steps below jump in the video (?t=<s>, also the
 * Clip URLs of the VideoObject); "Open in 3D" goes to the live, turnable player on the product page.
 * No MP4 yet: this page does not exist (404), the product page plays the video in 3D.
 */
type Props = { params: Promise<{ brand: string; product: string; video: string }>; searchParams: Promise<{ t?: string | string[] }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand, product, video } = await params
  const w = await getWatch(brand, product, video)
  if (!w?.v.video_path) return { title: 'Help video', robots: { index: false, follow: false } }
  const still = w.v.parts.find(pt => pt.still_path)
  return {
    title: { absolute: watchTitle(w.p, w.v) },
    description: watchDescription(w.p, w.v),
    alternates: { canonical: watchPath(w.p, video) },
    robots: watchable(w.p, w.v) ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      type: 'video.other', title: watchTitle(w.p, w.v), description: watchDescription(w.p, w.v), url: watchPath(w.p, video),
      ...(still ? { images: [`/api/help/still/${still.id}`] } : {}),
      videos: [{ url: `${watchPath(w.p, video)}/video.mp4`, type: 'video/mp4', ...(w.v.video_width && w.v.video_height ? { width: w.v.video_width, height: w.v.video_height } : {}) }],
    },
  }
}

export default async function WatchPage({ params, searchParams }: Props) {
  const [{ brand, product, video }, sp] = await Promise.all([params, searchParams])
  const w = await getWatch(brand, product, video)
  if (!w?.v.video_path) notFound()
  const { p, v, slugs } = w
  const t = Number(Array.isArray(sp.t) ? sp.t[0] : sp.t)
  const start = Number.isFinite(t) && t > 0 && t < v.duration_s ? Math.floor(t) : 0
  const path = watchPath(p, video)
  const still = v.parts.find(pt => pt.still_path)
  const first = v.parts[0]
  const ld = watchJsonLd(p, v, video, SITE_URL)
  const others = p.videos.map((o, i) => ({ o, slug: slugs[i] })).filter(x => x.o.id !== v.id)
  const w_ = v.video_width ?? 1280, h_ = v.video_height ?? 720
  return (
    <main id="main" className="rl-paper mx-auto w-full max-w-[1760px] px-3 py-5 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <Link href={HELP_PATH} aria-label={`${V3D_NAME} help library`} className="mb-2 inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/3dlor/3dlor-horizontal.svg" alt={V3D_NAME} width={505} height={148} className="-ml-[0.45rem] h-10 w-auto" />
        </Link>
        <p className="font-medium text-muted"><Link href={helpPath(p)} className="rl-link hover:text-foreground">← All {p.product_name} help videos</Link></p>
        <h1 className="mt-1 text-[1.75rem] font-semibold leading-[1.1] tracking-[-0.04em] sm:text-4xl">{watchTitle(p, v)}</h1>

        {/* the video loads with the page at its full size: Google needs to find it there, not after a click */}
        <video id="video" controls playsInline preload="metadata" width={w_} height={h_}
          poster={still ? `/api/help/still/${still.id}` : undefined}
          className="mt-4 block aspect-video h-auto w-full scroll-mt-2 border border-line bg-black">
          <source src={`${path}/video.mp4`} type="video/mp4" />
          <track kind="captions" src={`${path}/captions.vtt`} srcLang="en" label="English" />
        </video>
        <SeekOnLoad start={start} />
        <p className="mt-2 text-sm text-muted">{clock(v.duration_s)} · {v.parts.length} steps · {HELP_NOTE}</p>
        <p className="mt-3">
          <Link href={first ? `${helpPath(p)}?part=${first.id}#player` : helpPath(p)} className="rl-link font-medium text-accent">
            Open it in 3D: turn and zoom the {p.product_name} yourself →
          </Link>
        </p>

        <section aria-label="Steps" className="mt-8">
          <h2 className="text-xl font-semibold tracking-[-0.02em]">Steps</h2>
          <ol className="mt-3 divide-y divide-line border border-line bg-surface">
            {v.parts.map((pt, i) => (
              <li key={pt.id} className="p-3">
                <a href={`?t=${Math.floor(pt.start_s)}#video`} className="flex items-baseline justify-between gap-3 font-medium hover:text-accent">
                  <span><span className="tabular-nums text-muted">{i + 1}.</span> {pt.title}</span>
                  <span className="shrink-0 text-sm tabular-nums text-muted">▶ {clock(pt.start_s)}</span>
                </a>
              </li>
            ))}
          </ol>
        </section>

        {others.length > 0 && (
          <nav aria-label={`More ${p.product_name} help`} className="mt-10">
            <h2 className="text-xl font-semibold tracking-[-0.02em]">More {p.product_name} help</h2>
            <ul className="mt-3 space-y-1">
              {others.map(({ o, slug }) => (
                <li key={o.id}>
                  <Link href={o.video_path && indexable(p) ? watchPath(p, slug) : helpPath(p)} className="rl-link hover:text-accent">{o.title}</Link>
                  <span className="text-sm text-muted"> · {clock(o.duration_s)}</span>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      <footer className="mx-auto mt-16 max-w-5xl border-t border-line pt-6 text-sm text-muted">
        Help videos made with <a href="/3dlor" className="rl-link text-accent">3Dlor</a> by Radlor.
      </footer>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdText(ld) }} />}
    </main>
  )
}
