/**
 * POST /api/help/log {kind, model}: a problem a help page player ran into (the 3D film did not load, the phone took the
 * 3D away, frames too slow even at the lowest tier, the voice did not start). It goes to the server log only (Vercel
 * logs), as one line with a fixed word, a model id, the frame time and a browser error name from a fixed list: no
 * database, no cookie, no ID. Always 204.
 */
const KINDS = new Set(['film-load', 'context-lost', 'too-slow', 'audio'])
const ok = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } })

export async function POST(req: Request) {
  if (Number(req.headers.get('content-length') ?? 0) > 200) return ok()
  let body: { kind?: unknown; model?: unknown; ms?: unknown; error?: unknown }
  try { body = JSON.parse((await req.text()).slice(0, 200)) } catch { return ok() }
  const kind = String(body?.kind ?? ''), model = String(body?.model ?? '')
  if (!KINDS.has(kind) || !/^[a-z0-9]{1,40}$/.test(model)) return ok()
  const ua = (req.headers.get('user-agent') ?? '').match(/iPhone|iPad|Android|Windows|Macintosh|Linux/)?.[0] ?? 'other'
  // only a number and a browser error name from a fixed list go into the log line
  const ms = Number.isFinite(body.ms) && Number(body.ms) >= 0 && Number(body.ms) < 10000 ? ` frame_ms=${Math.round(Number(body.ms))}` : ''
  const err = ['NotAllowedError', 'NotSupportedError', 'AbortError', 'NetworkError', 'SecurityError'].includes(String(body.error)) ? ` error=${body.error}` : ''
  console.warn(`[help-player] ${kind} model=${model} device=${ua}${ms}${err}`)
  return ok()
}
