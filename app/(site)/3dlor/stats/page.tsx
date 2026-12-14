import type { Metadata } from 'next'
import Link from 'next/link'
import { headers } from 'next/headers'
import { notFound } from 'next/navigation'
import { configured } from '@/app/api/3dlor/_lib/server'
import { isOwner, readCounts } from '@/app/api/3dlor/_lib/stats'
import { summarize, type StepTop, type Totals } from '@/app/help/_lib/stats'

export const metadata: Metadata = {
  title: 'Help video numbers',
  robots: { index: false, follow: false, nocache: true },
}
export const dynamic = 'force-dynamic'

/**
 * The founder's help-video numbers (founder, 14 Dec 2026: per video and per step, to show investors and brands).
 * Only a 3Dlor sign-in with an owner email sees it (`isOwner`); everyone else gets the site's 404. Not in PAGES,
 * the sitemap or llms.txt on purpose. Numbers come from v3d_help_counts (no cookie, no ID, no IP), read on the server.
 */
const WINDOWS = [7, 30] as const
const nf = new Intl.NumberFormat('en-US')

function Trend({ values, days }: { values: number[]; days: string[] }) {
  const max = Math.max(1, ...values), w = 4, gap = 1, h = 28
  return (
    <svg width={values.length * (w + gap)} height={h} role="img" aria-label={`Video views per day, ${days[0]} to ${days[days.length - 1]}, highest ${max}`}>
      {values.map((v, i) => (
        <rect key={days[i]} x={i * (w + gap)} y={h - Math.max(v ? 2 : 1, (v / max) * h)} width={w} height={Math.max(v ? 2 : 1, (v / max) * h)}
          className={v ? 'fill-[var(--color-accent)]' : 'fill-current opacity-15'}><title>{`${days[i]}: ${v}`}</title></rect>
      ))}
    </svg>
  )
}

const step = (s: StepTop) => (s ? `Step ${s.step}: ${s.title} (${s.n})` : '–')
const cells = (t: Totals) =>
  [t.videoViews, t.videoEnds, `${t.videoFinishPct}%`, t.stepPlays, t.stepsFinished, `${t.stepFinishPct}%`, t.skips, t.stepReplays]
const HEAD = ['Video views', 'Videos finished', 'Video finish %', 'Step plays', 'Steps finished', 'Step finish %', 'Skips', 'Step replays']

export default async function Stats({ searchParams }: PageProps<'/3dlor/stats'>) {
  const h = await headers()
  if (!configured() || !isOwner(h.get('cookie'))) notFound()
  const sp = await searchParams
  const d = sp.d === '7' ? 7 : 30
  const today = new Date().toISOString().slice(0, 10)
  const rows = await readCounts(30, today)
  const byWindow = WINDOWS.map(n => ({ n, s: summarize(rows, today, n) }))
  const s = byWindow.find(x => x.n === d)!.s

  return (
    <section className="mx-auto max-w-6xl px-6 py-12">
      <h1 className="font-display text-4xl leading-tight">Help video numbers</h1>
      <p className="mt-3 text-muted">
        3Dlor help pages, days in UTC, up to {today}. A video view is the first press of play on a video, once per page
        visit; pause, Explore in 3D and the timeline add none. Video finish % = videos played to their end / video views.
        A step play is a step that really played for 2 seconds; a timeline drag through a step is not one. Step finish % =
        steps played to their end / step plays and replays. A skip is a played step left before its half. Counts from
        before 14 Dec 2026 have no video views, and their step plays counted a step the moment it began. Demo pages are
        not counted here.
      </p>

      <table className="mt-8 w-full text-left text-sm">
        <thead><tr className="border-b border-current/20"><th className="py-2 pr-4">Last</th>{HEAD.map(x => <th key={x} className="py-2 pr-4 text-right">{x}</th>)}</tr></thead>
        <tbody>
          {byWindow.map(({ n, s: w }) => (
            <tr key={n} className="border-b border-current/10">
              <td className="py-2 pr-4 font-medium">{n} days</td>
              {cells(w.totals).map((c, i) => <td key={i} className="py-2 pr-4 text-right tabular-nums text-lg">{typeof c === 'number' ? nf.format(c) : c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-10 flex flex-wrap items-center gap-4">
        <h2 className="font-display text-2xl">Per product and video</h2>
        <nav className="flex gap-2 text-sm" aria-label="Days">
          {WINDOWS.map(n => (
            <Link key={n} href={`/3dlor/stats?d=${n}`} aria-current={n === d ? 'page' : undefined}
              className={`rounded border px-3 py-1 ${n === d ? 'border-[var(--color-accent)] font-semibold' : 'border-current/20'}`}>{n} days</Link>
          ))}
        </nav>
        <a href={`/3dlor/stats/csv?d=${d}`} className="rl-link text-accent text-sm" download>Export CSV ({d} days)</a>
      </div>

      {s.products.length === 0 && <p className="mt-6 text-muted">No counts in the last {d} days.</p>}
      {s.products.map(p => (
        <div key={p.key} className="mt-8 overflow-x-auto">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h3 className="text-lg font-semibold"><Link className="rl-link" href={`/help/${p.key}`}>{p.name}</Link></h3>
            <div className="text-xs text-muted flex items-end gap-2">video views per day <Trend values={p.daily} days={s.days} /></div>
          </div>
          <table className="mt-2 w-full min-w-[72rem] text-left text-sm">
            <thead>
              <tr className="border-b border-current/20">
                <th className="py-1 pr-3">Video</th>{HEAD.map(x => <th key={x} className="py-1 pr-3 text-right">{x}</th>)}
                <th className="py-1 pr-3">Most replayed step</th><th className="py-1">Most skipped step</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-current/10 font-semibold">
                <td className="py-1 pr-3">All videos</td>{cells(p.totals).map((c, i) => <td key={i} className="py-1 pr-3 text-right tabular-nums">{c}</td>)}
                <td /><td />
              </tr>
              {p.videos.map(v => (
                <tr key={v.id} className="border-b border-current/10">
                  <td className="py-1 pr-3">{v.title}</td>
                  {cells(v.totals).map((c, i) => <td key={i} className="py-1 pr-3 text-right tabular-nums">{c}</td>)}
                  <td className="py-1 pr-3">{step(v.mostReplayed)}</td><td className="py-1">{step(v.mostSkipped)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  )
}
