import { configured } from '@/app/help/_lib/data.ts'
import { getWatch, notFound, streamFile } from '../watch.ts'

/**
 * /help/<brand>/<product>/<video>/video.mp4: the MP4 of a published help video, the contentUrl of its VideoObject.
 * A stable URL on radlor.com (Google asks for one), never blocked by robots.txt; the bytes come from the private bucket
 * only after an anon read has shown the product is published. Unpublished: gone from the CDN within about an hour.
 */
export async function GET(req: Request, ctx: RouteContext<'/help/[brand]/[product]/[video]/video.mp4'>) {
  if (!configured()) return new Response('Not open', { status: 503 })
  const { brand, product, video } = await ctx.params
  const w = await getWatch(brand, product, video)
  if (!w?.v.video_path) return notFound()
  return streamFile(req, w.v.video_path, 'video/mp4', 'public, max-age=3600, s-maxage=86400')
}
