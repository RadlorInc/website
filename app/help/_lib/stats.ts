/**
 * The founder's help-video numbers (/3dlor/stats), from v3d_help_counts: per day, per step (part), per kind.
 * Pure functions, so `npm run test:3d` checks the sums without a database.
 *
 * Words on the page:
 *   views    = a step started (play + replay)
 *   plays    = a step played for the first time on that page visit
 *   replays  = the same step played again in the same visit
 *   finished = a step played to its end
 *   skips    = a step left before half of it played
 *   finish % = finished / views
 */
export type Kind = 'play' | 'replay' | 'skip' | 'done'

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

export type Totals = { views: number; plays: number; replays: number; finished: number; skips: number; finishPct: number }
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

function totals(rows: Row[]): Totals {
  const t = { plays: 0, replays: 0, finished: 0, skips: 0 }
  for (const r of rows) {
    if (r.kind === 'play') t.plays += r.n
    else if (r.kind === 'replay') t.replays += r.n
    else if (r.kind === 'done') t.finished += r.n
    else if (r.kind === 'skip') t.skips += r.n
  }
  const views = t.plays + t.replays
  return { views, ...t, finishPct: views ? Math.round((Math.min(t.finished, views) / views) * 100) : 0 }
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

/** Numbers for the last `count` days ending `today`; products and videos with the most views first. */
export function summarize(all: Row[], today: string, count: number): Summary {
  const days = dayList(today, count)
  const first = days[0], last = days[days.length - 1]
  const rows = all.filter(r => r.day >= first && r.day <= last)
  const products: ProductStats[] = [...group(rows, r => r.productKey)].map(([key, pr]) => {
    const perDay = new Map<string, number>()
    for (const r of pr) if (r.kind === 'play' || r.kind === 'replay') perDay.set(r.day, (perDay.get(r.day) ?? 0) + r.n)
    const videos: VideoStats[] = [...group(pr, r => r.videoId)].map(([id, vr]) => ({
      id, title: vr[0].videoTitle, totals: totals(vr), mostReplayed: top(vr, 'replay'), mostSkipped: top(vr, 'skip'),
    })).sort((a, b) => b.totals.views - a.totals.views || a.title.localeCompare(b.title))
    return { key, name: pr[0].product, totals: totals(pr), daily: days.map(d => perDay.get(d) ?? 0), videos }
  }).sort((a, b) => b.totals.views - a.totals.views || a.name.localeCompare(b.name))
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
