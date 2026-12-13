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
import type { Product } from './help.ts'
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

/**
 * The JSON-LD of a help page: one VideoObject per video, and a BreadcrumbList. Null when the page is not indexable.
 *
 * ⚠️ NO contentUrl AND NO embedUrl, on purpose. The film plays live in 3D in the browser: there is no video file to
 * name (contentUrl must be the file's bytes), and Google says embedUrl must be a separate player URL, not the watch
 * page itself. Google requires only name, thumbnailUrl and uploadDate. No maker logo and no `brand` node either.
 * Key moments: each part is a Clip, opened by the page's own deep link ?part=<id> (Google: videos of 30 s or more,
 * no two clips with the same start).
 */
export function helpJsonLd(p: Product & { created_at?: string }, site: string): object | null {
  if (!indexable(p)) return null
  const page = `${site}${helpPath(p)}`
  const uploadDate = p.created_at ? new Date(p.created_at).toISOString() : undefined
  const videos = p.videos.map((v, i) => {
    const parts = [...v.parts].sort((a, b) => a.start_s - b.start_s)
    const starts = new Set<number>()
    const clips = v.duration_s >= 30
      ? parts.filter(pt => { const s = Math.floor(pt.start_s); if (starts.has(s)) return false; starts.add(s); return true })
        .map(pt => ({
          '@type': 'Clip', name: pt.title,
          startOffset: Math.floor(pt.start_s), endOffset: Math.ceil(pt.end_s),
          url: `${page}?part=${pt.id}`,
        }))
      : []
    const first = parts[0]
    return {
      '@type': 'VideoObject',
      '@id': `${page}#video-${v.id}`,
      name: `${fullName(p)}: how to ${task(v.title)}`,
      description: `How to ${task(v.title)} on the ${fullName(p)}, in ${parts.length} short 3D ${parts.length === 1 ? 'step' : 'steps'}. ${HELP_NOTE}`,
      thumbnailUrl: parts.filter(pt => pt.still_path).map(pt => `${site}/api/help/still/${pt.id}`).slice(0, 3),
      ...(uploadDate ? { uploadDate } : {}),
      duration: isoDuration(v.duration_s),
      // the same film on YouTube (app/help/_lib/youtube.ts): the page and the channel point to each other
      ...(youtubeUrl(v.model_id) ? { sameAs: youtubeUrl(v.model_id) } : {}),
      // the first video is what the page plays; any other one opens with its first part
      url: i === 0 || !first ? page : `${page}?part=${first.id}`,
      inLanguage: 'en',
      isAccessibleForFree: true,
      publisher: { '@id': `${site}/#organization` },
      ...(clips.length ? { hasPart: clips } : {}),
    }
  })
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ...videos,
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Radlor', item: site },
          { '@type': 'ListItem', position: 2, name: `${p.brand_name} help videos`, item: `${site}/help/${p.brand_slug}` },
          { '@type': 'ListItem', position: 3, name: p.product_name, item: page },
        ],
      },
    ],
  }
}

/** JSON for a <script> tag: a "<" in a product name can not close the tag. */
export const jsonLdText = (json: object) => JSON.stringify(json).replace(/</g, '\\u003c')

/** Sitemap rows: only the indexable pages, with the canonical host. */
export function helpSitemap(list: (IndexInput & { created_at?: string })[], site: string) {
  return list.filter(indexable).map(p => ({
    url: `${site}${helpPath(p)}`,
    ...(p.created_at ? { lastModified: p.created_at } : {}),
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))
}
