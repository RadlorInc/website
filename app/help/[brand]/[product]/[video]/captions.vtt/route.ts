import { configured } from '@/app/help/_lib/data.ts'
import { getWatch, notFound, vtt } from '../watch.ts'

/** /help/<brand>/<product>/<video>/captions.vtt: the captions of the video, from the same steps the 3D player shows. */
export async function GET(_req: Request, ctx: RouteContext<'/help/[brand]/[product]/[video]/captions.vtt'>) {
  if (!configured()) return new Response('Not open', { status: 503 })
  const { brand, product, video } = await ctx.params
  const w = await getWatch(brand, product, video)
  if (!w?.v.video_path) return notFound()
  return new Response(vtt(w.v.script.steps), { headers: { 'Content-Type': 'text/vtt; charset=utf-8', 'Cache-Control': 'public, max-age=300, s-maxage=3600' } })
}
