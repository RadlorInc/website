import { getProduct, storage } from '@/app/help/_lib/data.ts'
import { timeline } from '@/app/help/_lib/help.ts'
import { videoSlugs } from '@/app/help/_lib/seo.ts'

/** The product and the one video a watch page URL names (by its slug), or null. Reads as anon: only published rows. */
export async function getWatch(brand: string, product: string, slug: string) {
  const p = await getProduct(brand, product).catch(() => null)
  if (!p || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return null
  const slugs = videoSlugs(p.videos)
  const i = slugs.indexOf(slug)
  return i < 0 ? null : { p, v: p.videos[i], i, slugs }
}

/** Stream a bucket file (Range passes through, so seeking works) with a fixed type. */
export async function streamFile(req: Request, path: string, type: string, cache: string) {
  const range = req.headers.get('range')
  const obj = await storage(path, range && /^bytes=\d*-\d*$/.test(range) ? { headers: { Range: range } } : {})
  if (obj.status === 416) return new Response(null, { status: 416, headers: { 'Content-Range': obj.headers.get('content-range') ?? '' } })
  if (!obj.ok || !obj.body) return obj.status === 404 || obj.status === 400 ? notFound() : new Response('Retry', { status: 502 })
  if ((obj.headers.get('content-type') ?? '').split(';')[0].trim() !== type) return notFound()   // a file of the wrong kind is never served
  const h = new Headers({ 'Content-Type': type, 'Cache-Control': cache, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff' })
  for (const k of ['content-length', 'content-range', 'etag', 'last-modified']) { const v = obj.headers.get(k); if (v) h.set(k, v) }
  return new Response(obj.body, { status: obj.status === 206 ? 206 : 200, headers: h })
}
export const notFound = () => new Response('Not found', { status: 404, headers: { 'Cache-Control': 'public, max-age=60' } })

/** WebVTT captions of a video: one cue per step with a caption, timed like the 3D player. */
const ts = (s: number) => {
  const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, sec = Math.floor(ms / 1000) % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`
}
export function vtt(steps: Parameters<typeof timeline>[0]): string {
  const cues = timeline(steps).filter(s => s.caption && (s.caption.title || s.caption.body))
    .map(s => `${ts(s.t0)} --> ${ts(s.t0 + s.dur)}\n${[s.caption!.title, s.caption!.body].filter(Boolean).join('\n').replace(/-->/g, '→')}`)
  return `WEBVTT\n\n${cues.join('\n\n')}\n`
}

