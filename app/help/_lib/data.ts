import type { Product, Video } from './help.ts'
import { indexable } from './seo.ts'

/**
 * Server-only reads for the help pages, with plain `fetch` (no supabase-js, like /api/3dlor).
 *
 * Reads use the ANON key, so RLS decides what is visible: a product with published = false does not exist here.
 * Only file bytes (voice, still pictures, player files) use the service key, in storage(), and only after a read
 * with the anon key has shown that the file belongs to a published product.
 */
const URL_ = process.env.SUPABASE_URL
const ANON = process.env.SUPABASE_ANON_KEY
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY
export const BUCKET = 'v3d-help'
export const configured = () => Boolean(URL_ && ANON && SERVICE)
// `npm run dev` with HELP_SHOW_DRAFTS=1 in .env.local shows draft products, so the founder can check a page before
// publishing it. A production build never reads drafts, whatever the env says.
const READ = process.env.NODE_ENV !== 'production' && process.env.HELP_SHOW_DRAFTS === '1' ? SERVICE : ANON

const keyHeaders = (key: string) => ({ apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}) })

/** A REST read as anon. Pages revalidate every 60 s, so a published change shows within a minute. */
export async function anon<T>(path: string): Promise<T> {
  const res = await fetch(`${URL_}/rest/v1/${path}`, { headers: keyHeaders(READ!), next: { revalidate: 60 } })
  if (!res.ok) throw new Error(`help db ${res.status}`)
  return res.json() as Promise<T>
}

export function storage(path: string, init: RequestInit = {}) {
  return fetch(`${URL_}/storage/v1/object/${BUCKET}/${path}`, {
    ...init, cache: 'no-store', headers: { ...keyHeaders(SERVICE!), ...(init.headers ?? {}) },
  })
}

export const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export const MODEL = /^[a-z0-9]{1,40}$/

type Row = Omit<Product, 'videos'> & { v3d_help_videos: (Omit<Video, 'parts'> & { v3d_help_parts: Video['parts'] })[] }

export async function getProduct(brand: string, product: string): Promise<Product | null> {
  if (!configured() || !SLUG.test(brand) || !SLUG.test(product) || brand.length > 60 || product.length > 80) return null
  const sel = 'id,brand_slug,product_slug,brand_name,product_name,published,created_at,' +
    'v3d_help_videos(id,position,title,model_id,duration_s,audio_path,script,' +
    'v3d_help_parts(id,position,title,start_s,end_s,keywords,still_path))'
  const [row] = await anon<Row[]>(`v3d_help_products?select=${sel}&brand_slug=eq.${brand}&product_slug=eq.${product}&limit=1`)
  if (!row) return null
  const { v3d_help_videos, ...rest } = row
  return {
    ...rest,
    videos: v3d_help_videos
      .map(({ v3d_help_parts, ...v }) => ({
        ...v, duration_s: Number(v.duration_s),
        parts: v3d_help_parts.map(p => ({ ...p, start_s: Number(p.start_s), end_s: Number(p.end_s) })).sort((a, b) => a.position - b.position),
      }))
      .sort((a, b) => a.position - b.position),
  }
}

/** One product card on a brand's page (/help/<brand>). */
export type Card = { slug: string; name: string; videos: number; seconds: number; first: string; stillPart: string | null }
type BrandRow = { product_slug: string; product_name: string; brand_name: string
  v3d_help_videos: { position: number; title: string; duration_s: number; v3d_help_parts: { id: string; position: number; still_path: string | null }[] }[] }

/** Every published product of a brand, A to Z, with the still of its first step for the card. Null: no such brand. */
export async function getBrand(brand: string): Promise<{ name: string; cards: Card[] } | null> {
  if (!configured() || !SLUG.test(brand) || brand.length > 60) return null
  const sel = 'product_slug,product_name,brand_name,v3d_help_videos(position,title,duration_s,v3d_help_parts(id,position,still_path))'
  const rows = await anon<BrandRow[]>(`v3d_help_products?select=${sel}&brand_slug=eq.${brand}&order=product_name.asc&limit=200`)
  if (!rows.length) return null
  return {
    name: rows[0].brand_name,
    cards: rows.map(r => {
      const vids = [...r.v3d_help_videos].sort((a, b) => a.position - b.position)
      const parts = vids.flatMap(v => [...v.v3d_help_parts].sort((a, b) => a.position - b.position))
      return {
        slug: r.product_slug, name: r.product_name, videos: vids.length,
        seconds: vids.reduce((n, v) => n + Number(v.duration_s), 0), first: vids[0]?.title ?? '',
        stillPart: parts.find(p => p.still_path)?.id ?? null,
      }
    }).filter(c => c.videos > 0),
  }
}

/** Every published product with what the index rule needs, for the sitemap. Empty when the database is not set up. */
export type IndexRow = { brand_slug: string; product_slug: string; published: boolean; created_at: string
  videos: { title: string; position: number; audio_path: string | null; parts: { still_path: string | null }[] }[] }
export async function listPublished(): Promise<IndexRow[]> {
  if (!configured()) return []
  type V = Omit<IndexRow['videos'][number], 'parts'> & { v3d_help_parts: { still_path: string | null }[] }
  type R = Omit<IndexRow, 'videos'> & { v3d_help_videos: V[] }
  const sel = 'brand_slug,product_slug,published,created_at,v3d_help_videos(title,position,audio_path,v3d_help_parts(still_path))'
  const rows = await anon<R[]>(`v3d_help_products?select=${sel}&published=eq.true&order=brand_slug.asc,product_slug.asc&limit=1000`)
  // videos in page order: the video page slugs (seo.ts videoSlugs) number repeats in this order
  return rows.map(({ v3d_help_videos, ...r }) => ({ ...r, videos: v3d_help_videos.map(({ v3d_help_parts, ...v }) => ({ ...v, parts: v3d_help_parts })).sort((a, b) => a.position - b.position) }))
}

/** One brand on the help library page (/help): its name, its hub, and its products that pass the index rule. */
export type LibraryBrand = { slug: string; name: string; cards: Card[] }
type LibraryRow = { brand_slug: string; brand_name: string; product_slug: string; product_name: string; published: boolean
  v3d_help_videos: { position: number; title: string; duration_s: number; audio_path: string | null
    v3d_help_parts: { id: string; position: number; still_path: string | null }[] }[] }

/**
 * Every product for the help library page, grouped by brand, A to Z. Only the products that `indexable` allows are here,
 * so no demo or test product, and no product with a video that has no voice or no still. Empty when the database is not set up.
 */
export async function listLibrary(): Promise<LibraryBrand[]> {
  if (!configured()) return []
  const sel = 'brand_slug,brand_name,product_slug,product_name,published,' +
    'v3d_help_videos(position,title,duration_s,audio_path,v3d_help_parts(id,position,still_path))'
  const rows = await anon<LibraryRow[]>(`v3d_help_products?select=${sel}&published=eq.true&order=brand_name.asc,product_name.asc&limit=1000`)
  const brands = new Map<string, LibraryBrand>()
  for (const r of rows) {
    const vids = [...r.v3d_help_videos].sort((a, b) => a.position - b.position)
    const ok = indexable({ brand_slug: r.brand_slug, product_slug: r.product_slug, published: r.published,
      videos: vids.map(v => ({ audio_path: v.audio_path, parts: v.v3d_help_parts })) })
    if (!ok) continue
    const parts = vids.flatMap(v => [...v.v3d_help_parts].sort((a, b) => a.position - b.position))
    const card: Card = {
      slug: r.product_slug, name: r.product_name, videos: vids.length,
      seconds: vids.reduce((n, v) => n + Number(v.duration_s), 0), first: vids[0]?.title ?? '',
      stillPart: parts.find(p => p.still_path)?.id ?? null,
    }
    const b = brands.get(r.brand_slug) ?? { slug: r.brand_slug, name: r.brand_name, cards: [] }
    b.cards.push(card)
    brands.set(r.brand_slug, b)
  }
  return [...brands.values()]
}
