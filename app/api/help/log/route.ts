/**
 * POST /api/help/log {kind, model}: a problem a help page player ran into (the 3D film did not load, the phone took the
 * 3D away, frames too slow even at the lowest tier, the voice did not start). It goes to the server log only (Vercel
 * logs), as one line with a fixed word and a model id: no database, no cookie, no ID. Always 204.
 */
const KINDS = new Set(['film-load', 'context-lost', 'too-slow', 'audio'])
const ok = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  if (Number(req.headers.get('content-length') ?? 0) > 200) return ok()
  let body: { kind?: unknown; model?: unknown }
  try { body = JSON.parse((await req.text()).slice(0, 200)) } catch { return ok() }
  const kind = String(body?.kind ?? ''), model = String(body?.model ?? '')
  if (!KINDS.has(kind) || !/^[a-z0-9]{1,40}$/.test(model)) return ok()
  const ua = (req.headers.get('user-agent') ?? '').match(/iPhone|iPad|Android|Windows|Macintosh|Linux/)?.[0] ?? 'other'
  console.warn(`[help-player] ${kind} model=${model} device=${ua}`)
  return ok()
}
