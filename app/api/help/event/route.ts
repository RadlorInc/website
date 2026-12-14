import { anon, configured, UUID } from '@/app/help/_lib/data.ts'

/**
 * POST /api/help/event {part, kind}: one count for one part of a published help video (play, replay, skip, done), or
 * for a whole video (start = a video view, end = played to its end; stored on its first / last part).
 * No cookie, no ID and no IP is stored: the count is per part and per day (table v3d_help_counts).
 * The part must be published (an anon read, so RLS answers); only then is the service key used, for the one function
 * that adds 1. Always 204, so the page learns nothing from the answer.
 */
const KINDS = new Set(['start', 'end', 'play', 'replay', 'skip', 'done'])
const ok = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  // off until the founder and the lawyer approve the privacy text: /privacy and the Terms say "no analytics"
  if (!configured() || process.env.HELP_COUNTS !== '1') return ok()
  if (Number(req.headers.get('content-length') ?? 0) > 200) return ok()
  let body: { part?: unknown; kind?: unknown }
  try { body = JSON.parse((await req.text()).slice(0, 200)) } catch { return ok() }
  const part = String(body?.part ?? ''), kind = String(body?.kind ?? '')
  if (!UUID.test(part) || !KINDS.has(kind)) return ok()
  try {
    const seen = await anon<unknown[]>(`v3d_help_parts?select=id&id=eq.${part}&limit=1`)
    if (!seen.length) return ok()
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY!
    // ponytail: no rate limit, so a script can inflate the counts; they are a guide for the founder, not billing
    await fetch(`${process.env.SUPABASE_URL}/rest/v1/rpc/v3d_help_count`, {
      method: 'POST', cache: 'no-store',
      headers: { apikey: key, ...(key.startsWith('eyJ') ? { Authorization: `Bearer ${key}` } : {}), 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_part: part, p_kind: kind }),
    })
  } catch { /* a lost count is fine */ }
  return ok()
}
