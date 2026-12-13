/**
 * Search for the 3Dlor help pages (/help/<brand>/<product>): which pages Google may index, their title and description
 * in the owner's own search words, the JSON-LD, and the sitemap rows. Pure: no I/O and no '@/' imports, so the page,
 * the sitemap and the tests all use the same code.
 *
 * ⚠️ THE INDEX RULE (`indexable`). A help page is in Google only when ALL of these are true:
 *   1. `published = true` on its v3d_help_products row. (RLS already hides drafts from the anon key, but
 *      `HELP_SHOW_DRAFTS=1` in development reads drafts, so the flag is checked here too.)
 *   2. Neither its brand slug nor its product slug is a reserved test word (`RESERVED`): demo, test, sample, example,
 *      draft, preview, placeholder, alone or as the first word (`demo`, `demo-kitchen`, `test-washer`).
 *      So a page under brand `demo` is never indexed, published or not.
 *   3. Every video has a voice file (a film without its voice is not finished).
 *   4. Every video has at least one still picture (Google needs a thumbnail for each VideoObject).
 * Every other help page keeps `noindex` and stays out of the sitemap. A placeholder voice can not reach production:
 * scripts/help-upload.mjs refuses a folder whose help.json says `placeholder_voice`.
 *
 * ⚠️ No Google Indexing API: Google allows it only for job postings and livestreams. The sitemap is the way in.
 */
import type { Product, Video } from './help.ts'
import { youtubeUrl } from './youtube.ts'

/** Shown on every help page and said in every description and VideoObject (founder rule for 3Dlor samples). */
export const HELP_NOTE = 'Our own sample. Not the maker’s official instructions.'

/** A slug that is, or starts with, one of these words is a test page: never indexed. */
export const RESERVED = ['demo', 'test', 'sample', 'example', 'draft', 'preview', 'placeholder'] as const
const RESERVED_RE = new RegExp(`^(${RESERVED.join('|')})(-|$)`)
export const reservedSlug = (slug: string) => RESERVED_RE.test(slug)

/** The fields the rule needs; the full page product and the sitemap's short read both have them. */
export type IndexInput = {
  brand_slug: string; product_slug: string; published?: boolean
  videos: { audio_path: string | null; parts: { still_path: string | null }[] }[]
}

export function indexable(p: IndexInput): boolean {
  return p.published === true
    && !reservedSlug(p.brand_slug) && !reservedSlug(p.product_slug)
    && p.videos.length > 0
    && p.videos.every(v => Boolean(v.audio_path) && v.parts.some(pt => Boolean(pt.still_path)))
}

/** The robots meta of a help page: index only by the rule above. */
export const helpRobots = (p: IndexInput) => (indexable(p) ? { index: true, follow: true } : { index: false, follow: false })

export const helpPath = (p: Pick<Product, 'brand_slug' | 'product_slug'>) => `/help/${p.brand_slug}/${p.product_slug}`

/** A video title as the end of "how to ...": "Clean the curtain sensors" -> "clean the curtain sensors". */
export function task(title: string): string {
  const t = title.trim().replace(/^how to\s+/i, '')
  // lower-case only an ordinary first word ("Clean"), never a name or a code ("Wi-Fi", "LED", "iPhone")
  return /^[A-Z][a-z]+(\s|$)/.test(t) ? t[0].toLowerCase() + t.slice(1) : t
}

/** The name an owner searches: the brand first unless the product name already starts with it ("Ooni Koda 16"). */
export const fullName = (p: Pick<Product, 'brand_name' | 'product_name'>) =>
  p.product_name.toLowerCase().startsWith(p.brand_name.toLowerCase()) ? p.product_name : `${p.brand_name} ${p.product_name}`

/**
 * The product page title: the overview, "<Brand Product> help: how to <task>, <task> …" within 70 characters.
 * Each question has its own video page ("How to <task> on the <Brand Product>", videoTitle), so the two never match.
 */
export function helpTitle(p: Pick<Product, 'brand_name' | 'product_name' | 'videos'>): string {
  const tasks = p.videos.map(v => task(v.title))
  if (!tasks.length) return `${fullName(p)} help videos`
  let title = `${fullName(p)} help: how to ${tasks[0]}`
  if (title.length > 70) return `${fullName(p)} help videos`
  for (const t of tasks.slice(1)) { if (`${title}, ${t}`.length > 70) break; title = `${title}, ${t}` }
  return title
}

/** First sentence stands alone (search results cut near 155 characters); the note follows. */
export function helpDescription(p: Pick<Product, 'brand_name' | 'product_name' | 'videos'>): string {
  const name = fullName(p)
  const tasks = p.videos.map(v => task(v.title))
  let list = tasks[0] ?? 'set up and use it'
  for (let i = 1; i < tasks.length; i++) {
    const next = i === tasks.length - 1 ? `${list} and ${tasks[i]}` : `${list}, ${tasks[i]}`
    if (`How to ${next} on the ${name}.`.length > 150) break
    list = next
  }
  return `How to ${list} on the ${name}. Short 3D steps you can play, pause and search. ${HELP_NOTE}`
}

/** ISO 8601 duration, whole seconds: 75.4 -> PT1M15S. */
export function isoDuration(s: number): string {
  const t = Math.max(1, Math.round(s)), m = Math.floor(t / 60), r = t % 60
  return `PT${m ? `${m}M` : ''}${r || !m ? `${r}S` : ''}`
}

// ---------- one page per video (13 Dec 2026, founder: "har video ka alag page") ----------
//
// A Google "how to ..." search should land on a page about exactly that question. So each video has its own page
// /help/<brand>/<product>/<video>: the how-to as H1 and title, the 3D player on that video, every step's words, and the
// VideoObject. The product page is the overview: its own title, an ItemList of the video pages, a link from each video.
// One VideoObject per video, on its own page only (never twice).
//
// ⚠️ NO contentUrl, on purpose: the film plays live in 3D (founder, 13 Dec: no MP4 stored or served; #53 closed). A
// canvas is no video element, so Google gives these pages no video result; YouTube carries the video results. When a
// video has a public YouTube twin (youtube.ts) the VideoObject names it in sameAs and embedUrl (YouTube's own player).

/** URL word of each video: its task in a-z0-9 and dashes; a repeat in the same product gets -2, -3. Stable while the title stays. */
export function videoSlugs(videos: { title: string }[]): string[] {
  const seen = new Map<string, number>()
  return videos.map(v => {
    const base = task(v.title).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '') || 'video'
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return n === 1 ? base : `${base}-${n}`
  })
}

export const videoPath = (p: Pick<Product, 'brand_slug' | 'product_slug'>, slug: string) => `${helpPath(p)}/${slug}`

/**
 * Is the title an instruction ("Clean the cooker") or a topic ("Pressure cooking", "If the flame goes out")? Only an
 * instruction reads well after "How to". Checked against the first word; add a verb here when a new title needs it.
 */
const VERBS = new Set(('add adjust assemble attach calibrate change charge check clean close connect cook descale drain empty fill fit fix '
  + 'flush free grind hang heat install knock light lock make mount open pair pull put read refit release remove replace reset run '
  + 'sanitize set start steam stop store swap test turn unlock update use wash wire').split(' '))
export const isInstruction = (title: string) => VERBS.has(task(title).split(/[\s:,-]/)[0].toLowerCase())

// an instruction starts with a verb, so its first letter is always safe to lower ("Grind, dose", "Flush-mount");
// a topic keeps its words, and a second colon becomes a dash ("first use – water filter and flush")
const verbFirst = (title: string) => { const t = task(title); return t[0].toLowerCase() + t.slice(1) }
const topic = (title: string) => task(title).replace(/:\s*/g, ' – ')

/** What a link to a video says: "How to clean the cooker" or, for a topic, "Pressure cooking". */
export const howTo = (title: string) => {
  if (isInstruction(title)) return `How to ${verbFirst(title)}`
  const t = topic(title)
  return t[0].toUpperCase() + t.slice(1)
}

/**
 * The question as an owner types it, the H1 and title of a video page: "How to clean and refit the sealing ring on the
 * Instant Pot Duo 6 qt"; for a topic, "Instant Pot Duo 6 qt: pressure cooking".
 */
export const videoTitle = (p: Pick<Product, 'brand_name' | 'product_name'>, v: { title: string }) =>
  isInstruction(v.title) ? `How to ${verbFirst(v.title)} on the ${fullName(p)}` : `${fullName(p)}: ${topic(v.title)}`

/** "<n> short 3D steps: <step>, <step> …" (first sentence under 155 characters), then the note. */
export function videoDescription(p: Pick<Product, 'brand_name' | 'product_name'>, v: Pick<Video, 'parts' | 'duration_s'>): string {
  const n = v.parts.length
  let steps = ''
  for (const pt of v.parts) {
    const next = steps ? `${steps}, ${pt.title.toLowerCase()}` : pt.title
    if (next.length > 110) break
    steps = next
  }
  const cut = steps.length < v.parts.map(pt => pt.title).join(', ').length
  return `${n} short 3D ${n === 1 ? 'step' : 'steps'}${steps ? `: ${steps}${cut ? ' and more' : ''}` : ''}. ${HELP_NOTE}`
}

const crumbs = (p: Product, site: string, extra: { name: string; item: string }[] = []) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { name: 'Help', item: `${site}/help` },
    { name: p.brand_name, item: `${site}/help/${p.brand_slug}` },
    { name: fullName(p), item: `${site}${helpPath(p)}` },
    ...extra,
  ].map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })),
})

/** The JSON-LD of a product page (the overview): an ItemList of its video pages and a BreadcrumbList. Null when not indexable. */
export function helpJsonLd(p: Product & { created_at?: string }, site: string): object | null {
  if (!indexable(p)) return null
  const slugs = videoSlugs(p.videos)
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ItemList', name: `${fullName(p)} help videos`,
        itemListElement: p.videos.map((v, i) => ({ '@type': 'ListItem', position: i + 1, name: videoTitle(p, v), url: `${site}${videoPath(p, slugs[i])}` })),
      },
      crumbs(p, site),
    ],
  }
}

/**
 * The JSON-LD of one video page: its VideoObject and a BreadcrumbList (Help > Brand > Product > Video). Null when the
 * product is not indexable. Google requires name, thumbnailUrl and uploadDate. Key moments: each part is a Clip, opened
 * by the page's own deep link ?part=<id> (Google: videos of 30 s or more, no two clips with the same start).
 */
export function videoJsonLd(p: Product & { created_at?: string }, v: Video, slug: string, site: string): object | null {
  if (!indexable(p)) return null
  const page = `${site}${videoPath(p, slug)}`
  const parts = [...v.parts].sort((a, b) => a.start_s - b.start_s)
  const starts = new Set<number>()
  const clips = v.duration_s >= 30
    ? parts.filter(pt => { const s = Math.floor(pt.start_s); if (starts.has(s)) return false; starts.add(s); return true })
      .map(pt => ({ '@type': 'Clip', name: pt.title, startOffset: Math.floor(pt.start_s), endOffset: Math.ceil(pt.end_s), url: `${page}?part=${pt.id}` }))
    : []
  const yt = youtubeUrl(v.model_id)
  const ytId = yt?.split('v=')[1]
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'VideoObject',
        '@id': `${page}#video`,
        name: videoTitle(p, v),
        description: `${videoTitle(p, v)}, in ${parts.length} short 3D ${parts.length === 1 ? 'step' : 'steps'}. ${HELP_NOTE}`,
        thumbnailUrl: parts.filter(pt => pt.still_path).map(pt => `${site}/api/help/still/${pt.id}`).slice(0, 3),
        ...(p.created_at ? { uploadDate: new Date(p.created_at).toISOString() } : {}),
        duration: isoDuration(v.duration_s),
        // the same film on YouTube (youtube.ts): the page and the channel point to each other
        ...(yt ? { sameAs: yt, embedUrl: `https://www.youtube.com/embed/${ytId}` } : {}),
        url: page,
        inLanguage: 'en',
        isAccessibleForFree: true,
        publisher: { '@id': `${site}/#organization` },
        ...(clips.length ? { hasPart: clips } : {}),
      },
      crumbs(p, site, [{ name: v.title, item: page }]),
    ],
  }
}

/** JSON for a <script> tag: a "<" in a product name can not close the tag. */
export const jsonLdText = (json: object) => JSON.stringify(json).replace(/</g, '\\u003c')

/** Sitemap rows: only the indexable products, with the canonical host; each product page, then its video pages. */
export type SitemapInput = Omit<IndexInput, 'videos'> & { created_at?: string; videos: (IndexInput['videos'][number] & { title?: string })[] }
export function helpSitemap(list: SitemapInput[], site: string) {
  return list.filter(p => indexable(p)).flatMap(p => {
    const row = (url: string) => ({ url, ...(p.created_at ? { lastModified: p.created_at } : {}), changeFrequency: 'monthly' as const, priority: 0.6 })
    const slugs = videoSlugs(p.videos.map(v => ({ title: v.title ?? '' })))
    return [row(`${site}${helpPath(p)}`), ...p.videos.flatMap((v, i) => (v.title ? [row(`${site}${videoPath(p, slugs[i])}`)] : []))]
  })
}
