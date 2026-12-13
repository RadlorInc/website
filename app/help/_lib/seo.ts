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

/** "<Brand Product>: how to <task>" (the words an owner types), with a second task when it fits in 65 characters. */
export function helpTitle(p: Pick<Product, 'brand_name' | 'product_name' | 'videos'>): string {
  const tasks = p.videos.map(v => task(v.title))
  if (!tasks.length) return `${fullName(p)} help videos`
  const one = `${fullName(p)}: how to ${tasks[0]}`
  const two = tasks.length > 1 ? `${one} and ${tasks[1]}` : one
  return two.length <= 65 ? two : one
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

// ---------- watch pages: one video each, with its MP4 (13 Dec 2026) ----------
//
// ⚠️ WHY A PAGE PER VIDEO. Google indexes a video only on a "watch page", whose main purpose is ONE video, shown in a
// <video>/<iframe>/<embed>/<object> element that loads with the page, not after a click; and "Google indexes only one
// video per page". A product page with several videos of equal weight is named as NOT a watch page, and a canvas is no
// video element (developers.google.com/search/docs/appearance/video, support.google.com/webmasters/answer/9495631).
// So a video with a rendered MP4 (video_path) gets /help/<brand>/<product>/<video>: the MP4 in a <video> on top, the
// VideoObject with contentUrl (the file's own bytes, preferred by Google over embedUrl), Clips at ?t=<s>. The product
// page stays the 3D hub and lists those pages; it keeps a VideoObject only for a video that has no MP4 yet.

type Titled = { title: string }
/** URL word of each video: its task in a-z0-9 and dashes; a repeat in the same product gets -2, -3. */
export function videoSlugs(videos: Titled[]): string[] {
  const seen = new Map<string, number>()
  return videos.map(v => {
    const base = task(v.title).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '') || 'video'
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return n === 1 ? base : `${base}-${n}`
  })
}

/** A video has a watch page when its product is indexable and its MP4 is uploaded. */
export const watchable = (p: IndexInput, v: { video_path?: string | null }) => indexable(p) && Boolean(v.video_path)
export const watchPath = (p: Pick<Product, 'brand_slug' | 'product_slug'>, slug: string) => `${helpPath(p)}/${slug}`

/** "<Product>: how to <task>", the title of a watch page and the name of its VideoObject. */
export const watchTitle = (p: Pick<Product, 'brand_name' | 'product_name'>, v: Titled) => `${fullName(p)}: how to ${task(v.title)}`
export function watchDescription(p: Pick<Product, 'brand_name' | 'product_name'>, v: Video): string {
  const name = fullName(p)
  const n = v.parts.length
  return `How to ${task(v.title)} on the ${name}, in ${n} short ${n === 1 ? 'step' : 'steps'} (${clockText(v.duration_s)}). ${HELP_NOTE}`
}
const clockText = (s: number) => { const t = Math.round(s); return t >= 60 ? `${Math.floor(t / 60)} min ${t % 60} s` : `${t} s` }

/** One VideoObject. `at` is the page the video plays on; clips link to it with ?t= (watch page) or ?part= (3D page). */
function videoNode(p: Product & { created_at?: string }, v: Video, site: string, at: string, watch: boolean) {
  const parts = [...v.parts].sort((a, b) => a.start_s - b.start_s)
  const starts = new Set<number>()
  const clips = v.duration_s >= 30
    ? parts.filter(pt => { const s = Math.floor(pt.start_s); if (starts.has(s)) return false; starts.add(s); return true })
      .map(pt => ({
        '@type': 'Clip', name: pt.title,
        startOffset: Math.floor(pt.start_s), endOffset: Math.ceil(pt.end_s),
        url: watch ? `${at}?t=${Math.floor(pt.start_s)}` : `${at}?part=${pt.id}`,
      }))
    : []
  return {
    '@type': 'VideoObject',
    '@id': `${at}#video`,
    name: watchTitle(p, v),
    description: `How to ${task(v.title)} on the ${fullName(p)}, in ${parts.length} short 3D ${parts.length === 1 ? 'step' : 'steps'}. ${HELP_NOTE}`,
    thumbnailUrl: parts.filter(pt => pt.still_path).map(pt => `${site}/api/help/still/${pt.id}`).slice(0, 3),
    ...(p.created_at ? { uploadDate: new Date(p.created_at).toISOString() } : {}),
    duration: isoDuration(v.duration_s),
    ...(watch ? { contentUrl: `${at}/video.mp4`, encodingFormat: 'video/mp4' } : {}),
    ...(watch && v.video_width && v.video_height ? { width: v.video_width, height: v.video_height } : {}),
    url: at,
    inLanguage: 'en',
    isAccessibleForFree: true,
    publisher: { '@id': `${site}/#organization` },
    creator: { '@id': `${site}/#organization` },
    ...(clips.length ? { hasPart: clips } : {}),
  }
}

const crumbs = (p: Product, site: string, extra: { name: string; item: string }[] = []) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [
    { name: 'Radlor', item: site },
    { name: `${p.brand_name} help videos`, item: `${site}/help/${p.brand_slug}` },
    { name: p.product_name, item: `${site}${helpPath(p)}` },
    ...extra,
  ].map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })),
})

/**
 * The JSON-LD of a product page (the 3D hub): a BreadcrumbList; an ItemList of its watch pages; and a VideoObject
 * (no contentUrl: the film is drawn live) only for a video that has no MP4 yet. Null when the page is not indexable.
 */
export function helpJsonLd(p: Product & { created_at?: string }, site: string): object | null {
  if (!indexable(p)) return null
  const page = `${site}${helpPath(p)}`
  const slugs = videoSlugs(p.videos)
  const watch = p.videos.map((v, i) => ({ v, slug: slugs[i] })).filter(x => watchable(p, x.v))
  const live = p.videos.map((v, i) => ({ v, i })).filter(x => !watchable(p, x.v))
    .map(({ v, i }) => {
      const first = [...v.parts].sort((a, b) => a.start_s - b.start_s)[0]
      const node = videoNode(p, v, site, page, false)
      // the first video is what the page plays; any other one opens with its first part
      return { ...node, '@id': `${page}#video-${v.id}`, url: i === 0 || !first ? page : `${page}?part=${first.id}` }
    })
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...live,
      ...(watch.length ? [{
        '@type': 'ItemList', name: `${p.product_name} help videos`,
        itemListElement: watch.map(({ v, slug }, i) => ({ '@type': 'ListItem', position: i + 1, name: watchTitle(p, v), url: `${site}${watchPath(p, slug)}` })),
      }] : []),
      crumbs(p, site),
    ],
  }
}

/** The JSON-LD of a watch page: its one VideoObject with contentUrl, and a BreadcrumbList. Null when not watchable. */
export function watchJsonLd(p: Product & { created_at?: string }, v: Video, slug: string, site: string): object | null {
  if (!watchable(p, v)) return null
  const at = `${site}${watchPath(p, slug)}`
  return { '@context': 'https://schema.org', '@graph': [videoNode(p, v, site, at, true), crumbs(p, site, [{ name: task(v.title), item: at }])] }
}

/** JSON for a <script> tag: a "<" in a product name can not close the tag. */
export const jsonLdText = (json: object) => JSON.stringify(json).replace(/</g, '\\u003c')

/** Sitemap rows: only the indexable pages, with the canonical host; each product page, then its watch pages. */
type SitemapVideo = IndexInput['videos'][number] & { title?: string; video_path?: string | null }
export type SitemapInput = Omit<IndexInput, 'videos'> & { created_at?: string; videos: SitemapVideo[] }
export function helpSitemap(list: SitemapInput[], site: string) {
  return list.filter(p => indexable(p)).flatMap(p => {
    const row = (url: string, priority: number) => ({
      url, ...(p.created_at ? { lastModified: p.created_at } : {}), changeFrequency: 'monthly' as const, priority,
    })
    const slugs = videoSlugs(p.videos.map(v => ({ title: v.title ?? '' })))
    return [
      row(`${site}${helpPath(p)}`, 0.6),
      ...p.videos.flatMap((v, i) => (v.title && watchable(p, v) ? [row(`${site}${watchPath(p, slugs[i])}`, 0.6)] : [])),
    ]
  })
}
