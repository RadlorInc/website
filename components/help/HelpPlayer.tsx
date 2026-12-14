'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { clock, index, partText, search, stepAt, timeline, type Hit, type Part, type Product, type TimedStep, type Video } from '@/app/help/_lib/help.ts'
import { firstTier, makeFilm, sharpness, type Film, type Tier } from './film.ts'

/**
 * The live player of a help page. A video is a 3D film drawn in the browser (no video file); the voice file (when
 * there is one) is the clock, so the picture, the captions and the words stay together. A part plays from its start
 * and stops at its end. Phones that save data, have 2 GB of memory or less, or have no 3D (WebGL) get still pictures
 * with the same voice and captions. The 3D film starts on a quality tier that suits the device and steps down while
 * frames come too slowly; below the lowest tier the page changes to still pictures.
 *
 * "Explore in 3D" pauses the film and lets the viewer turn (drag, arrow keys) and zoom (wheel, pinch, + and −) it.
 * With the HELP_COUNTS switch on, each play, replay, skip and finish of a part is counted, with no cookie and no ID
 * (/api/help/event).
 */
function weakPhone(): boolean {
  const n = navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string }; deviceMemory?: number }
  if (n.connection?.saveData || /2g/.test(n.connection?.effectiveType ?? '') || (n.deviceMemory ?? 8) <= 2) return true
  try { return !document.createElement('canvas').getContext('webgl2') } catch { return true }
}

type Kind = 'play' | 'replay' | 'skip' | 'done'
function send(part: string, kind: Kind) {
  const body = JSON.stringify({ part, kind })
  try { if (navigator.sendBeacon?.('/api/help/event', new Blob([body], { type: 'application/json' }))) return } catch { /* fall through */ }
  void fetch('/api/help/event', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {})
}

// a problem the player ran into, for the server log only (a fixed word and the model id; no cookie, no ID)
type Problem = 'film-load' | 'context-lost' | 'too-slow' | 'audio'
function report(kind: Problem, model: string, extra: { ms?: number; error?: string } = {}) {
  const body = JSON.stringify({ kind, model, ...extra })
  try { if (navigator.sendBeacon?.('/api/help/log', new Blob([body], { type: 'application/json' }))) return } catch { /* fall through */ }
  void fetch('/api/help/log', { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(() => {})
}

const ms = () => performance.now()
const VIEW0 = { az: 0, el: 0, zoom: 1 }

// counts: the HELP_COUNTS switch (off until the founder and the lawyer approve the privacy text that says so)
// single: a video page (one video in product.videos): no search, and every step's words shown open under "Steps".
// pages: video id -> its own page, for the product page's video titles.
type Props = { product: Product; initialQuery: string; initialHits: Hit[]; initialPart: string; counts: boolean; single?: boolean; pages?: Record<string, string> }

export function HelpPlayer({ product, initialQuery, initialHits, initialPart, counts, single = false, pages = {} }: Props) {
  const count = (part: string, kind: Kind) => { if (counts) send(part, kind) }
  const docs = useMemo(() => index(product), [product])
  const lines = useMemo(() => Object.fromEntries(product.videos.map(v => [v.id, timeline(v.script.steps)])), [product])
  const partOf = useMemo(() => new Map(product.videos.flatMap(v => v.parts.map(p => [p.id, { v, p }] as const))), [product])

  const [query, setQuery] = useState(initialQuery)
  const [hits, setHits] = useState(initialHits)
  const [searched, setSearched] = useState(Boolean(initialQuery))
  const [video, setVideo] = useState<Video>(() => partOf.get(initialPart)?.v ?? product.videos[0])
  const [part, setPart] = useState<Part | null>(() => partOf.get(initialPart)?.p ?? null)
  const [t, setT] = useState(() => partOf.get(initialPart)?.p.start_s ?? 0)
  const [playing, setPlaying] = useState(false)
  const [mode, setMode] = useState<'3d' | 'still' | 'idle'>('idle')
  const [loading, setLoading] = useState(false)
  const [cc, setCc] = useState(true)
  const [explore, setExplore] = useState(false)
  const [portrait, setPortrait] = useState(false)

  const wrap = useRef<HTMLDivElement>(null), audio = useRef<HTMLAudioElement>(null)
  const film = useRef<{ f: Film | null; videoId: string; tier: Tier | null }>({ f: null, videoId: '', tier: null })
  const clk = useRef({ base: 0, at: 0, running: false, audioOk: false })
  const stopAt = useRef(Infinity), dur = useRef(0)
  const raf = useRef(0)
  const sharp = useRef<ReturnType<typeof sharpness> | null>(null)
  const settle = useRef(0)
  const view = useRef({ ...VIEW0 })
  const played = useRef(new Set<string>())
  const now = useRef<{ part: Part | null; from: number }>({ part: null, from: 0 })   // the part that plays, for skip / done
  const on = useRef<{ v: Video | null; at: number }>({ v: null, at: 0 })   // the video that plays and the last frame's time

  const tl: TimedStep[] = lines[video.id]
  const step = tl[stepAt(tl, t)]

  // the film's layout (9:16 under 640 px: a phone held upright; else 16:9, also a tablet held upright, where the model
  // shows larger than in 9:16) is fixed when it loads: when the screen crosses 640 px (a phone turns), the film loads again
  // in the new layout, at the same second (the files come from the browser cache)
  const relayout = useRef(() => {})
  relayout.current = () => {
    if (!film.current.f) return
    const v = video
    dropFilm()
    requestAnimationFrame(() => void setup(v).then(m => {
      setMode(m)
      if (clk.current.running) film.current.f?.render(time()); else film.current.f?.still(time())
    }))
  }
  useEffect(() => {
    const mq = matchMedia('(min-width: 640px)')
    const set = () => setPortrait(!mq.matches)
    set()
    const turned = () => { set(); relayout.current() }
    mq.addEventListener('change', turned)
    const fit = () => film.current.f?.fit()
    addEventListener('resize', fit)
    return () => { mq.removeEventListener('change', turned); removeEventListener('resize', fit) }
  }, [])

  // ---------- the clock: the voice file when it plays, else the page's own timer ----------
  const time = () => {
    const c = clk.current, a = audio.current
    if (c.audioOk && a && !a.paused) return a.currentTime
    return c.running ? c.base + (ms() - c.at) / 1000 : c.base
  }
  const hold = (at: number) => { clk.current.base = at; clk.current.at = ms() }

  // ---------- the 3D film ----------
  function dropFilm() { film.current.f?.dispose(); film.current = { f: null, videoId: '', tier: film.current.tier } }

  async function setup(v: Video): Promise<'3d' | 'still'> {
    if (film.current.videoId === v.id && film.current.f) return '3d'
    if (mode === 'still' || weakPhone() || !wrap.current) return 'still'
    dropFilm()
    setLoading(true)
    try {
      const tier = film.current.tier ?? firstTier()
      const f = await makeFilm(wrap.current, v.model_id, tier, !matchMedia('(min-width: 640px)').matches,
        () => { report('context-lost', v.model_id); dropFilm(); setMode('still') })
      sharp.current ??= sharpness(f.blend || tier !== 'high' ? tier : 'mid')
      const q = sharp.current.get()
      f.set(q.tier, q.k)
      film.current = { f, videoId: v.id, tier: q.tier }
      sharp.current.reset()
      return '3d'
    } catch {
      report('film-load', v.model_id)
      dropFilm()
      return 'still'
    } finally { setLoading(false) }
  }

  // the sharpness control moves the pixel level (and the tier); below the lowest tier: still pictures
  function adapt(stamp: number, work: number) {
    const r = sharp.current?.tick(stamp, work)
    if (!r) return
    if (r === 'still') { report('too-slow', video.model_id, { ms: sharp.current?.frameMs() }); dropFilm(); setMode('still'); return }
    film.current.tier = r.tier
    film.current.f?.set(r.tier, r.k)
  }

  // ---------- play, pause, seek ----------
  function tick(stamp: number) {
    let at = time()
    const end = Math.min(stopAt.current, dur.current)
    if (at >= end) {
      at = Math.max(0, end - 0.05)
      // a chosen part ran to its end, or the whole video ran to its end (its last part is finished)
      if (now.current.part) { count(now.current.part.id, 'done'); now.current.part = null }
      pause(at)
    } else along(at)
    on.current.at = at
    const w0 = ms()
    film.current.f?.render(at)
    if (film.current.f && clk.current.running) adapt(stamp, ms() - w0)
    setT(at)
    if (clk.current.running) raf.current = requestAnimationFrame(tick)
  }

  // The whole video plays (no part chosen): each part the film moves into counts as played, the part it runs out of
  // counts as finished, and a part it leaves (a seek) before half of it played counts as skipped.
  function along(at: number) {
    const v = on.current.v
    if (!v || stopAt.current < Infinity) return
    const n = now.current
    if (n.part && at >= n.part.start_s && at < n.part.end_s) return
    if (n.part) {
      const ranOut = on.current.at < n.part.end_s && at >= n.part.end_s && at - on.current.at < 1
      if (ranOut) count(n.part.id, 'done')
      else if (on.current.at < n.part.start_s + (n.part.end_s - n.part.start_s) / 2) count(n.part.id, 'skip')
    }
    const p = v.parts.find(x => at >= x.start_s && at < x.end_s) ?? null
    if (p) { count(p.id, played.current.has(p.id) ? 'replay' : 'play'); played.current.add(p.id) }
    now.current = { part: p, from: at }
  }

  async function play(v = video, from = t, until = stopAt.current) {
    if (from >= Math.min(until, v.duration_s) - 0.05) { from = part && v.id === video.id ? part.start_s : 0; until = part && v.id === video.id ? part.end_s : Infinity }
    if (explore) leaveExplore()
    stopAt.current = until; dur.current = v.duration_s
    if (on.current.v?.id !== v.id) now.current = { part: null, from: 0 }
    on.current = { v, at: from }
    // the sound starts here, inside the tap, before anything waits: iPhones play sound only from a tap. While the 3D
    // film loads, the step's still picture shows; the film then joins at the voice's time.
    const a = audio.current
    clk.current.audioOk = false
    let sound: Promise<void> | null = null
    if (a && v.audio_path) {
      const src = `/api/help/audio/${v.id}`
      if (!a.src.endsWith(src)) a.src = src
      a.currentTime = from
      sound = a.play()
    }
    hold(from); clk.current.running = true
    setPlaying(true)
    if (mode === 'idle') setMode(weakPhone() ? 'still' : '3d')
    cancelAnimationFrame(raf.current); raf.current = requestAnimationFrame(tick)
    if (sound) sound.then(() => { if (clk.current.running) { hold(a!.currentTime); clk.current.audioOk = true } else a!.pause() })
      .catch((e: Error) => { if (e?.name !== 'AbortError') report('audio', v.model_id, { error: e?.name }) })   // no voice: the timer runs the video (AbortError: the page itself stopped it)
    const m = await setup(v)
    setMode(m)
    if (!clk.current.running) film.current.f?.still(time()); else film.current.f?.render(time())
    sharp.current?.reset()
  }

  // the voice stopped early (missing file, or shorter than the script): the page's timer runs on from there
  function toTimer() {
    if (!clk.current.audioOk) return
    const at = audio.current?.currentTime ?? 0
    clk.current.audioOk = false; hold(at)
  }

  function pause(at = time(), sharpen = true) {
    hold(at); clk.current.running = false
    audio.current?.pause()
    cancelAnimationFrame(raf.current)
    setPlaying(false); setT(at)
    if (sharpen) film.current.f?.still(at)   // the paused frame at full quality
  }

  function seek(at: number) {
    if (audio.current && clk.current.audioOk) audio.current.currentTime = at
    hold(at); setT(at); film.current.f?.render(at)
  }

  // a part the viewer leaves before half of it played counts as skipped
  function leavePart() {
    const n = now.current
    if (n.part && time() < n.part.start_s + (n.part.end_s - n.part.start_s) / 2) count(n.part.id, 'skip')
    now.current = { part: null, from: 0 }
  }

  function choose(v: Video, p: Part | null) {
    leavePart()
    pause(p?.start_s ?? 0, false)   // a new step plays at once: no full-quality frame in between
    setVideo(v); setPart(p); setT(p?.start_s ?? 0)
    if (p) {
      count(p.id, played.current.has(p.id) ? 'replay' : 'play')
      played.current.add(p.id)
      now.current = { part: p, from: p.start_s }
    }
    void play(v, p?.start_s ?? 0, p?.end_s ?? Infinity)
    document.getElementById('player')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }

  useEffect(() => () => { cancelAnimationFrame(raf.current); film.current.f?.dispose() }, [])

  // ---------- explore: turn and zoom the paused film ----------
  const show = () => { film.current.f?.view(view.current); film.current.f?.render(clk.current.base) }
  // closer at the start: the manual card and captions are hidden, so the model can fill the box
  function enterExplore() { pause(); setExplore(true); film.current.f?.explore(true); view.current = { az: 0, el: 0, zoom: 0.65 }; show() }
  function leaveExplore() { view.current = { ...VIEW0 }; setExplore(false); film.current.f?.explore(false); show() }
  function turn(daz: number, del: number, k = 1) {
    const v = view.current
    view.current = { az: (v.az + daz) % 360, el: Math.max(-40, Math.min(60, v.el + del)), zoom: Math.max(0.45, Math.min(2.2, v.zoom * k)) }
    show()
    // when the hand stops for a moment, draw that view at full quality
    clearTimeout(settle.current)
    settle.current = window.setTimeout(() => film.current.f?.still(clk.current.base), 300)
  }
  const ptrs = useRef(new Map<number, { x: number; y: number }>())
  const pinch = useRef(0)
  const gap = () => { const [a, b] = [...ptrs.current.values()]; return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0 }
  const onDown = (e: React.PointerEvent) => { e.currentTarget.setPointerCapture(e.pointerId); ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY }); pinch.current = gap() }
  const onMove = (e: React.PointerEvent) => {
    const p = ptrs.current.get(e.pointerId)
    if (!p) return
    const dx = e.clientX - p.x, dy = e.clientY - p.y
    p.x = e.clientX; p.y = e.clientY
    if (ptrs.current.size === 2) { const g = gap(); if (pinch.current && g) turn(0, 0, pinch.current / g); pinch.current = g }
    else turn(-dx * 0.4, dy * 0.3)
  }
  const onUp = (e: React.PointerEvent) => { ptrs.current.delete(e.pointerId); pinch.current = gap() }
  const onKey = (e: React.KeyboardEvent) => {
    const k: Record<string, [number, number, number]> = { ArrowLeft: [-8, 0, 1], ArrowRight: [8, 0, 1], ArrowUp: [0, 6, 1], ArrowDown: [0, -6, 1], '+': [0, 0, 0.9], '=': [0, 0, 0.9], '-': [0, 0, 1.1] }
    if (e.key === 'Escape') { leaveExplore(); return }
    if (!k[e.key]) return
    e.preventDefault(); turn(...k[e.key])
  }

  function onSearch(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const q = query.trim()
    setHits(q ? search(docs, q) : []); setSearched(Boolean(q))
    const u = new URL(location.href); if (q) u.searchParams.set('q', q); else u.searchParams.delete('q'); u.searchParams.delete('part')
    history.replaceState(null, '', u)
  }

  const partLink = (p: Part) => `?part=${p.id}#player`
  const click = (v: Video, p: Part) => (e: React.MouseEvent) => { e.preventDefault(); choose(v, p) }
  const stillPart = video.parts.find(p => p.still_path && p.start_s <= t && t < p.end_s)   // never another part's picture
  // the website's buttons (app/(site)/3dlor): inside .rl-paper an rl-cta is a square black button, rl-cta-quiet an outline one
  const btn = 'rl-cta rl-cta-quiet inline-flex min-h-11 items-center border border-line px-4 text-sm font-medium hover:border-foreground transition-colors'
  const primaryBtn = 'rl-cta inline-flex min-h-11 items-center px-5 font-medium'

  return (
    <>
      {!single && (
      <div className="mx-auto max-w-3xl">
      <form role="search" onSubmit={onSearch} action="" method="get" className="mt-6 flex gap-2">
        <label htmlFor="help-q" className="sr-only">Ask a question about the {product.product_name}</label>
        <input id="help-q" name="q" type="search" value={query} onChange={e => setQuery(e.target.value)} maxLength={200}
          placeholder="Ask a question, like “how do I clean the filter”" autoComplete="off" enterKeyHint="search"
          className="min-h-11 min-w-0 flex-1 border border-line bg-surface px-3 py-3 text-base text-foreground placeholder:text-muted focus:border-foreground focus:outline-none" />
        <button type="submit" className={primaryBtn}>Search</button>
      </form>

      <div aria-live="polite" className="mt-4">
        {searched && (hits.length ? (
          <section aria-label="Search results">
            <h2 className="text-sm text-muted">Best matches</h2>
            <ol className="mt-2 space-y-2">
              {hits.map(h => {
                const { v, p } = partOf.get(h.partId)!
                return (
                  <li key={h.partId}>
                    <a href={partLink(p)} onClick={click(v, p)} className="block border border-line bg-surface p-3 transition-colors hover:border-foreground">
                      <span className="font-semibold">{p.title}</span>
                      <span className="block text-sm text-muted">{v.title} · {clock(p.start_s)}–{clock(p.end_s)}</span>
                    </a>
                  </li>
                )
              })}
            </ol>
          </section>
        ) : <p className="text-muted">No exact match. Here are all the videos.</p>)}
      </div>
      </div>
      )}

      {/* As large as the screen allows: the full width, but never taller than the screen less the title line and the
          controls, so the whole player shows at once (9:16 on a phone held upright, else 16:9). On a short screen (a phone
          turned) less room is kept for the title and the controls. */}
      <section id="player" aria-label="Video player" className="mx-auto mt-6 scroll-mt-2 [--keep:130px] [@media(max-height:500px)]:[--keep:92px]"
        style={{ width: portrait ? 'min(100%, calc((100svh - 150px) * 9 / 16))' : 'min(100%, calc((100svh - var(--keep)) * 16 / 9))' }}>
        <h2 className="line-clamp-2 text-base font-semibold tracking-[-0.01em] sm:text-lg [@media(max-height:500px)]:line-clamp-1">{video.title}{part && <span className="text-muted"> · {part.title}</span>}</h2>
        {/* the website's film frame (.mv-film): a paper border and a soft shadow */}
        <div ref={wrap} className={`relative mt-2 w-full overflow-hidden border-[6px] border-[#fdfcf8] bg-[#e8e4dc] text-[#2a2521] shadow-[0_2px_3px_#0002,0_34px_48px_-26px_#3a2c1885] sm:border-8 ${portrait ? 'aspect-[9/16]' : 'aspect-video'}`}>
          {(mode === 'still' || loading) && (stillPart
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={`/api/help/still/${stillPart.id}`} alt={stillPart.title} className="absolute inset-0 h-full w-full object-contain" />
            : <p className="absolute inset-0 grid place-items-center p-6 text-center text-xl font-semibold">{step?.caption?.title ?? video.title}</p>)}
          {mode === 'idle' && (
            <button type="button" onClick={() => (part ? choose(video, part) : play())} aria-label={`Play${part ? ` “${part.title}”` : ''}`}
              className="absolute inset-0 z-10 grid place-items-center content-center gap-3 font-medium">
              <span aria-hidden="true" className="grid h-20 w-20 place-items-center rounded-full bg-[#16181b] text-white transition-transform hover:scale-105">
                <svg viewBox="0 0 24 24" className="ml-1 h-8 w-8" fill="currentColor"><path d="M7 4.5v15l12-7.5z" /></svg>
              </span>
              {part && <span aria-hidden="true" className="max-w-[80%] bg-[#fdfcf8]/90 px-3 py-1 text-sm text-[#16181b]">{part.title}</span>}
            </button>
          )}
          {explore && (
            <div ref={el => { if (el && document.activeElement !== el) el.focus({ preventScroll: true }) }} role="application" tabIndex={0} aria-label="3D model. Drag or use the arrow keys to turn it. Pinch, scroll or use + and − to zoom. Escape goes back."
              onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
              onWheel={e => turn(0, 0, Math.exp(e.deltaY * 0.001))} onKeyDown={onKey}
              className="absolute inset-0 z-10 cursor-grab touch-none outline-offset-[-3px] active:cursor-grabbing">
              <span className="pointer-events-none absolute inset-x-0 top-2 text-center text-sm">
                <span className="bg-[#16181b]/85 px-3 py-1 text-white">Drag to turn · pinch to zoom</span>
              </span>
            </div>
          )}
          {loading && <p className="absolute inset-x-0 bottom-2 z-10 text-center text-sm">Loading…</p>}
          <noscript><p className="absolute inset-0 grid place-items-center p-6 text-center">Turn on JavaScript to play the videos. The steps are written below each video.</p></noscript>
        </div>
        {/* the 3D film shows its own captions; the still pictures need these */}
        {cc && step?.caption && mode === 'still' && (
          <div className="mt-2 border border-line bg-surface p-3" aria-live={video.audio_path ? 'off' : 'polite'}>
            {step.caption.title && <p className="font-semibold">{step.caption.title}</p>}
            {step.caption.body && <p className="text-muted">{step.caption.body}</p>}
          </div>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => (playing ? pause() : play())} className={`${primaryBtn} min-w-24 justify-center`}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <input type="range" min={0} max={video.duration_s} step={0.1} value={t} aria-label="Position in the video"
            aria-valuetext={`${clock(t)} of ${clock(video.duration_s)}`}
            onChange={e => { leavePart(); stopAt.current = Infinity; setPart(null); seek(Number(e.target.value)) }} className="min-w-32 flex-1 accent-[var(--accent)]" />
          <span className="text-sm tabular-nums text-muted">{clock(t)} / {clock(video.duration_s)}</span>
          {part && <button type="button" onClick={() => choose(video, part)} className={btn}>↺ Replay step</button>}
          {mode === '3d' && (explore
            ? <button type="button" onClick={leaveExplore} className={btn}>Back to the video</button>
            : <button type="button" onClick={enterExplore} className={btn}>Explore in 3D</button>)}
          {mode === 'still' && <button type="button" aria-pressed={cc} onClick={() => setCc(!cc)} className={btn}>Captions</button>}
          {mode === '3d' && (
            <button type="button" onClick={() => { leaveExplore(); dropFilm(); setMode('still') }} className={btn}>Pictures only</button>
          )}
        </div>
        <audio ref={audio} preload="none" onError={() => { if (audio.current?.error) toTimer() }} onEnded={toTimer}
          // a hidden tab or a locked phone runs no animation frames, but the voice goes on: stop the part here too
          onTimeUpdate={() => {
            const end = Math.min(stopAt.current, dur.current)
            if (clk.current.audioOk && clk.current.running && audio.current!.currentTime >= end) pause(Math.max(0, end - 0.05))
          }} />
      </section>

      <section aria-label={single ? 'Steps' : 'All videos'} className="mx-auto mt-10 grid max-w-6xl gap-8 [grid-template-columns:repeat(auto-fit,minmax(min(100%,26rem),1fr))]">
        {product.videos.map(v => (
          <article key={v.id}>
            <h2 className="text-xl font-semibold tracking-[-0.02em]">
              {single ? 'Steps' : pages[v.id] ? <a href={pages[v.id]} className="hover:text-accent">{v.title}</a> : v.title}
            </h2>
            <p className="text-sm text-muted">{clock(v.duration_s)}</p>
            <ol className="mt-3 divide-y divide-line border border-line bg-surface">
              {v.parts.map((p, i) => (
                <li key={p.id} className={`p-3 ${part?.id === p.id ? 'bg-[#efe9dc] shadow-[inset_3px_0_0_var(--foreground)]' : ''}`}>
                  <a href={partLink(p)} onClick={click(v, p)} aria-current={part?.id === p.id ? 'true' : undefined}
                    className="flex items-baseline justify-between gap-3 font-medium hover:text-accent">
                    <span><span className="text-muted tabular-nums">{i + 1}.</span> {p.title}</span>
                    <span className="shrink-0 text-sm tabular-nums text-muted">▶ {clock(p.start_s)}</span>
                  </a>
                  {single
                    ? <p className="mt-1 text-muted">{partText(lines[v.id], p.start_s, p.end_s)}</p>
                    : <details className="mt-1 text-sm text-muted">
                        <summary className="cursor-pointer">Read the steps</summary>
                        <p className="mt-1">{partText(lines[v.id], p.start_s, p.end_s)}</p>
                      </details>}
                </li>
              ))}
            </ol>
          </article>
        ))}
      </section>
    </>
  )
}
