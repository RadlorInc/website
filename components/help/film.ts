/**
 * The 3D film of a help video, in a frame of its own: the film file draws into the frame's whole window at a fixed
 * size (1920 × 1080, or 1080 × 1920 on a narrow screen), and the frame is scaled down to the player box. The page is
 * the clock: it calls render(t) on every animation frame, so the voice, the steps and the picture stay together.
 *
 * Quality tiers: every tier draws the same film; a lower tier draws fewer pixels and fewer shadows. A phone starts on
 * the tier its memory and cores suggest, and the frame-time guard steps down while frames come too slowly.
 */
export type Tier = 'high' | 'mid' | 'low' | 'min'
const TIERS: Record<Tier, { sub: number; shadows: number; sm: number; msaa: number; k: number }> = {
  high: { sub: 2, shadows: 4, sm: 1024, msaa: 4, k: 0.67 },
  mid: { sub: 1, shadows: 1, sm: 1024, msaa: 4, k: 0.55 },
  low: { sub: 1, shadows: 1, sm: 512, msaa: 0, k: 0.4 },
  min: { sub: 1, shadows: 0, sm: 256, msaa: 0, k: 0.27 },
}
export const DOWN: Record<Tier, Tier | null> = { high: 'mid', mid: 'low', low: 'min', min: null }

export function firstTier(): Tier {
  const n = navigator as Navigator & { deviceMemory?: number }
  const mem = n.deviceMemory ?? 8, cores = n.hardwareConcurrency ?? 8
  const phone = matchMedia('(pointer: coarse)').matches
  if (mem <= 3 || cores <= 4) return 'low'
  return phone ? 'mid' : 'high'
}

type SimWindow = Window & {
  SIM?: { ready: boolean; render(t: number): void }
  SIM_Q?: (q: object) => void
  __VIEW?: { az: number; el: number; zoom: number }
}
export type Film = { blend: boolean; render(t: number): void; set(tier: Tier, k: number): void; still(t: number): void; view(v: { az: number; el: number; zoom: number }): void; explore(on: boolean): void; fit(): void; dispose(): void }

// k: the share of the screen's own pixels that is drawn (1 = every pixel, the screen density counted up to 3×)
const quality = (tier: Tier, boxW: number, logicalW: number, k = TIERS[tier].k) => {
  const T = TIERS[tier]
  return { sub: T.sub, shadows: T.shadows, sm: T.sm, msaa: T.msaa, pr: Math.min(1, (k * boxW * Math.min(devicePixelRatio || 1, 3)) / logicalW) }
}

/** Loads the film into `box` (portrait: the 9:16 layout of the film). Resolves when the first frame can be drawn; rejects after 20 s or on a load error. */
export function makeFilm(box: HTMLElement, model: string, tier: Tier, portrait: boolean, onLost?: () => void): Promise<Film> {
  const LW = portrait ? 1080 : 1920, LH = portrait ? 1920 : 1080
  const f = document.createElement('iframe')
  f.title = '3D video'
  f.tabIndex = -1
  f.setAttribute('aria-hidden', 'true')
  f.width = String(LW); f.height = String(LH)
  Object.assign(f.style, { position: 'absolute', left: '0', top: '0', border: '0', transformOrigin: '0 0', pointerEvents: 'none', background: 'transparent' })
  let boxW = box.clientWidth
  let cur = { tier, k: TIERS[tier].k }, sharp = false
  const fit = () => { boxW = box.clientWidth; f.style.transform = `scale(${boxW / LW})` }
  fit()
  const q = quality(tier, boxW, LW)
  // the same origin as the page (srcdoc), so the film file comes through /api/help/engine like every other help file
  f.srcdoc = `<!doctype html><html lang="en"><style>html,body{margin:0;overflow:hidden;background:transparent}</style><div id="app"></div>` +
    `<script>window.__CAPTURE=1;window.__SIM_CONFIG=${JSON.stringify(q)};window.__VIEW={az:0,el:0,zoom:1}</script>` +
    `<script type="module" src="/api/help/engine/${encodeURIComponent(model)}"></script></html>`
  box.append(f)
  return new Promise((ok, fail) => {
    const t0 = performance.now()
    const wait = () => {
      const w = f.contentWindow as SimWindow | null
      if (w?.SIM?.ready) {
        // more than one light pass adds frames in a float buffer; phones without float blending show black then
        const gl = w.document.querySelector('canvas')?.getContext('webgl2')
        const blend = Boolean(gl?.getExtension('EXT_color_buffer_float') && gl?.getExtension('EXT_float_blend'))
        // the phone took the 3D away (memory, a tab in the background): the page changes to still pictures
        w.document.querySelector('canvas')?.addEventListener('webglcontextlost', (e) => { e.preventDefault(); onLost?.() }, { once: true })
        if (!blend && cur.tier === 'high') { cur = { tier: 'mid', k: TIERS.mid.k }; w.SIM_Q?.(quality('mid', boxW, LW)) }
        ok({
          blend,
          // after a full-quality paused frame, the live setting comes back just before the next frame (setting it at
          // once would clear the canvas: a resize wipes it)
          render: (t) => { if (sharp) { sharp = false; w.SIM_Q?.(quality(cur.tier, boxW, LW, cur.k)) } w.SIM!.render(t) },
          set: (t, k) => { cur = { tier: t, k }; sharp = false; w.SIM_Q?.(quality(t, boxW, LW, k)) },
          // a paused frame: drawn once with 16 light passes and every pixel (the tier's own lights), then back to the live setting
          still: (t) => { if (!blend) return; sharp = true; w.SIM_Q?.({ ...quality(cur.tier, boxW, LW, 1), sub: 16 }); w.SIM!.render(t) },
          view: (v) => { w.__VIEW = v },
          // explore shows the model alone: the manual card, labels and captions go away
          explore: (on) => { const o = w.document.querySelector<HTMLElement>('.ov'); if (o) o.style.visibility = on ? 'hidden' : '' },
          fit: () => { fit(); sharp = false; w.SIM_Q?.({ pr: quality(cur.tier, boxW, LW, cur.k).pr }) },
          dispose: () => f.remove(),
        })
        return
      }
      if (performance.now() - t0 > 20000) { f.remove(); fail(new Error('slow')); return }
      setTimeout(wait, 60)
    }
    f.addEventListener('load', wait, { once: true })
    f.addEventListener('error', () => { f.remove(); fail(new Error('load')) }, { once: true })
  })
}

/**
 * Sharpness control: call tick(now, work) each frame (work = ms the frame's drawing took). Every 1.5 s it looks at the
 * middle frame time and the middle drawing time:
 *   · slow: frames slower than 25 a second (> 40 ms) → fewer pixels (k − 0.15); at the tier's floor, the next tier down
 *     (fewer shadows); below 'min' it answers 'still' (still pictures);
 *   · room to spare → more pixels (k + 0.1), up to every pixel: 60 a second (≤ 19 ms), or a screen held at 30 a second
 *     (iPhone / iPad in Low Power Mode) while the drawing takes under a quarter of the frame.
 * A screen held at 30 a second is never "slow": 30 is smooth for these films (7 Dec: an iPad at 30 fell to stills).
 * A pixel level that was too slow becomes the ceiling, so the picture does not keep going up and down.
 */
export const FLOOR = 0.24
export function sharpness(start: Tier) {
  let tier = start, k = TIERS[start].k, ceil = 1, since = 0, dts: number[] = [], works: number[] = [], last = 0, lastMid = 0
  const out = () => ({ tier, k: Math.round(k * 100) / 100 })
  const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]
  return {
    get: out,
    /** the middle frame time of the last window (ms), for the problem log */
    frameMs: () => Math.round(lastMid),
    reset() { since = last = 0; dts = []; works = [] },
    tick(now: number, work = 0): ReturnType<typeof out> | 'still' | null {
      if (last) { dts.push(now - last); works.push(work) }
      last = now
      if (!since) since = now
      if (now - since < 1500 || dts.length < 20) return null
      const mid = med(dts), w = med(works)
      lastMid = mid; since = now; dts = []; works = []
      const room = mid <= 19 || (mid <= 36 && w < mid / 4)
      if (room && k < ceil - 0.01) { k = Math.min(ceil, k + 0.1); return out() }
      if (mid > 40) {
        ceil = Math.max(FLOOR, k - 0.05)
        if (k - 0.15 >= FLOOR) { k -= 0.15; return out() }
        const next = DOWN[tier]
        if (!next) return 'still'
        tier = next; k = Math.min(k, TIERS[next].k); ceil = 1; return out()
      }
      return null
    },
  }
}
