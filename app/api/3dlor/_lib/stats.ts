import { dbJson, sessionFrom } from './server.ts'
import { dayList, flatten, SELECT, type RawCount, type Row } from '../../../help/_lib/stats.ts'

/**
 * Server-only reads for the founder's help-video numbers (/3dlor/stats and its CSV).
 *
 * Who can see them: a 3Dlor sign-in (the signed `v3d_session` cookie) whose email is in OWNERS. Everyone else,
 * signed in or not, gets a 404, so the page does not show that it exists. v3d_help_counts has no grant for anon or
 * authenticated: the read uses the service key here, on the server, and the key never reaches the browser.
 */
const OWNERS = new Set(
  (process.env.HELP_STATS_EMAILS ?? 'admin@radlor.com').split(',').map(s => s.trim().toLowerCase()).filter(Boolean),
)

export function isOwner(cookieHeader: string | null): boolean {
  const s = sessionFrom(cookieHeader)
  return Boolean(s && OWNERS.has(s.email.toLowerCase()))
}

export const MAX_DAYS = 90
const PAGE = 1000   // PostgREST's default row cap

/** Every count of the last `days` days (UTC), in pages of 1000 rows. */
export async function readCounts(days = MAX_DAYS, today = new Date().toISOString().slice(0, 10)): Promise<Row[]> {
  const from = dayList(today, days)[0]
  const out: RawCount[] = []
  for (let offset = 0; ; offset += PAGE) {
    const page = await dbJson<RawCount[]>(
      `v3d_help_counts?select=${SELECT}&day=gte.${from}&order=day.asc,part_id.asc,kind.asc&limit=${PAGE}&offset=${offset}`)
    out.push(...page)
    if (page.length < PAGE) break
  }
  return flatten(out)
}
