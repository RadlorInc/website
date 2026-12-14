import { configured } from '@/app/api/3dlor/_lib/server'
import { isOwner, readCounts } from '@/app/api/3dlor/_lib/stats'
import { toCsv } from '@/app/help/_lib/stats'

/** GET /3dlor/stats/csv?d=7|30|90: the raw counts behind /3dlor/stats. Owner sign-in only; 404 for everyone else. */
export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  if (!configured() || !isOwner(req.headers.get('cookie'))) return new Response('Not found', { status: 404 })
  const q = new URL(req.url).searchParams.get('d')
  const days = q === '7' ? 7 : q === '90' ? 90 : 30
  const today = new Date().toISOString().slice(0, 10)
  return new Response(toCsv(await readCounts(days, today)), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="3dlor-help-numbers-${today}-${days}d.csv"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
