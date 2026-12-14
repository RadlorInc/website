/**
 * The founder's help-video numbers (/3dlor/stats), from v3d_help_counts: per day, per step (part), per kind.
 * Pure functions, so `npm run test:3d` checks the sums without a database.
 *
 * Words on the page (what the player counts: components/help/counter.ts):
 *   video views      = start: the first press of play on a video, once per page load
 *   videos finished  = end: the whole video played to its end, once per page load
 *   video finish %   = videos finished / video views
 *   step plays       = play: a step that really played (2 s of playback), first time on that page load
 *   step replays     = replay: the same step played again on the same page load
 *   steps finished   = done: a counted step played through its end
 *   step finish %    = steps finished / (step plays + step replays)
 *   skips            = a counted step left before its half
 * Rows from before 14 Dec 2026 have no start / end, and their play rows counted a step the moment it began.
 */
export type Kind = 'start' | 'end' | 'play' | 'replay' | 'skip' | 'done'

/** One count row as PostgREST returns it, with the step, video and product embedded. */
export type RawCount = {
  day: string; kind: Kind; n: number
  part: {
    id: string; position: number; title: string
    video: {
      id: string; position: number; title: string
      product: { id: string; brand_slug: string; product_slug: string; brand_name: string; product_name: string } | null
    } | null
  } | null
}

export type Row = {
  day: string; kind: Kind; n: number
  partId: string; step: number; stepTitle: string
  videoId: string; videoTitle: string; videoPos: number
  productKey: string; product: string; brand: string
}

export type Totals = {
  videoViews: number; videoEnds: number; videoFinishPct: number
  stepPlays: number; stepReplays: number; stepsFinished: number; stepFinishPct: number; skips: number
}
export type StepTop = { step: number; title: string; n: number } | null
export type VideoStats = { id: string; title: string; totals: Totals; mostReplayed: StepTop; mostSkipped: StepTop }
export type ProductStats = { key: string; name: string; totals: Totals; daily: number[]; videos: VideoStats[] }
export type Summary = { days: string[]; totals: Totals; products: ProductStats[] }

/** The embed select for v3d_help_counts. */
export const SELECT =
  'day,kind,n,part:v3d_help_parts(id,position,title,video:v3d_help_videos(id,position,title,' +
  'product:v3d_help_products(id,brand_slug,product_slug,brand_name,product_name)))'

/** Demo and test products are left out: they are our own samples, not a brand's page. */
export const HIDDEN_BRANDS = new Set(['demo', 'test'])

export function flatten(raw: RawCount[]): Row[] {
  const out: Row[] = []
  for (const r of raw) {
    const p = r.part, v = p?.video, pr = v?.product
    if (!p || !v || !pr || HIDDEN_BRANDS.has(pr.brand_slug)) continue
    const brandFirst = pr.product_name.toLowerCase().startsWith(pr.brand_name.toLowerCase())
    out.push({
      day: r.day, kind: r.kind, n: Number(r.n) || 0,
      partId: p.id, step: p.position + 1, stepTitle: p.title,
      videoId: v.id, videoTitle: v.title, videoPos: v.position,
      productKey: `${pr.brand_slug}/${pr.product_slug}`,
      product: brandFirst ? pr.product_name : `${pr.brand_name} ${pr.product_name}`, brand: pr.brand_name,
    })
  }
  return out
}

/** The `count` days that end with `today` (YYYY-MM-DD, UTC), oldest first. */
export function dayList(today: string, count: number): string[] {
  const end = Date.parse(`${today}T00:00:00Z`)
  return Array.from({ length: count }, (_, i) => new Date(end - (count - 1 - i) * 86_400_000).toISOString().slice(0, 10))
}

const pct = (a: number, b: number) => (b ? Math.round((Math.min(a, b) / b) * 100) : 0)

function totals(rows: Row[]): Totals {
  const n: Record<Kind, number> = { start: 0, end: 0, play: 0, replay: 0, skip: 0, done: 0 }
  for (const r of rows) if (r.kind in n) n[r.kind] += r.n
  return {
    videoViews: n.start, videoEnds: n.end, videoFinishPct: pct(n.end, n.start),
    stepPlays: n.play, stepReplays: n.replay, stepsFinished: n.done, stepFinishPct: pct(n.done, n.play + n.replay), skips: n.skip,
  }
}

function top(rows: Row[], kind: Kind): StepTop {
  const by = new Map<string, { step: number; title: string; n: number }>()
  for (const r of rows) {
    if (r.kind !== kind) continue
    const s = by.get(r.partId) ?? { step: r.step, title: r.stepTitle, n: 0 }
    s.n += r.n
    by.set(r.partId, s)
  }
  let best: StepTop = null
  for (const s of by.values()) if (s.n > 0 && (!best || s.n > best.n || (s.n === best.n && s.step < best.step))) best = s
  return best
}

const group = <K>(rows: Row[], key: (r: Row) => K) => {
  const m = new Map<K, Row[]>()
  for (const r of rows) { const k = key(r); const a = m.get(k); if (a) a.push(r); else m.set(k, [r]) }
  return m
}

/** Numbers for the last `count` days ending `today`; products and videos with the most video views first. */
export function summarize(all: Row[], today: string, count: number): Summary {
  const days = dayList(today, count)
  const first = days[0], last = days[days.length - 1]
  const rows = all.filter(r => r.day >= first && r.day <= last)
  const products: ProductStats[] = [...group(rows, r => r.productKey)].map(([key, pr]) => {
    const perDay = new Map<string, number>()
    for (const r of pr) if (r.kind === 'start') perDay.set(r.day, (perDay.get(r.day) ?? 0) + r.n)
    const videos: VideoStats[] = [...group(pr, r => r.videoId)].map(([id, vr]) => ({
      id, title: vr[0].videoTitle, totals: totals(vr), mostReplayed: top(vr, 'replay'), mostSkipped: top(vr, 'skip'),
    })).sort((a, b) => b.totals.videoViews - a.totals.videoViews || b.totals.stepPlays - a.totals.stepPlays || a.title.localeCompare(b.title))
    return { key, name: pr[0].product, totals: totals(pr), daily: days.map(d => perDay.get(d) ?? 0), videos }
  }).sort((a, b) => b.totals.videoViews - a.totals.videoViews || b.totals.stepPlays - a.totals.stepPlays || a.name.localeCompare(b.name))
  return { days, totals: totals(rows), products }
}

const cell = (v: string | number) => {
  const s = String(v)
  // quote when needed; a leading = + - @ is neutralised so a spreadsheet never runs it as a formula
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

/** One line per day, step and kind: the raw numbers behind the page. */
export function toCsv(rows: Row[]): string {
  const head = ['day', 'product', 'video', 'step', 'step_title', 'kind', 'count']
  const body = [...rows]
    .sort((a, b) => a.day.localeCompare(b.day) || a.product.localeCompare(b.product) || a.videoPos - b.videoPos || a.step - b.step || a.kind.localeCompare(b.kind))
    .map(r => [r.day, r.product, r.videoTitle, r.step, r.stepTitle, r.kind, r.n].map(cell).join(','))
  return [head.join(','), ...body].join('\n') + '\n'
}
