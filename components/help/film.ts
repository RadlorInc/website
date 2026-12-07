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
 *   · room to spare → more pixels (k + 0.1), up to every pixel: 60 a second (≤ 19 ms), or a held frame rate (see below)
 *     while the drawing takes under a quarter of the frame;
 *   · slow (fewer than 25 frames a second) → it TRIES less work: fewer pixels (k − 0.15), at the tier's floor the next
 *     tier down. The next window shows whether that helped. If the frame time did not get at least 10% better, the slow
 *     frames are the phone's own limit (Low Power Mode, battery saver, a 24 / 30 / 48 Hz screen), not our drawing: the
 *     old setting comes back and that frame time counts as the phone's normal from then on. Below 'min' with real load:
 *     'still' (still pictures).
 * So no frame-rate number is fixed in here: any held rate is found by trying (7 Dec 2026: an iPad held at 30 a second fell
 * to stills under the old fixed rule). A pixel level that was really too slow becomes the ceiling.
 */
export const FLOOR = 0.24
export function sharpness(start: Tier) {
  type Q = { tier: Tier; k: number; ceil: number }
  let tier = start, k = TIERS[start].k, ceil = 1, since = 0, dts: number[] = [], works: number[] = [], last = 0, lastMid = 0
  let held = 0                                       // the phone's own frame time limit, once found (ms)
  let trial: (Q & { mid: number }) | null = null     // the setting before a step down, until the next window judges it
  const out = () => ({ tier, k: Math.round(k * 100) / 100 })
  const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]
  return {
    get: out,
    /** the middle frame time of the last window (ms), and the phone's held limit if found, for the problem log */
    frameMs: () => Math.round(lastMid),
    heldMs: () => Math.round(held),
    reset() { since = last = 0; dts = []; works = [] },
    tick(now: number, work = 0): ReturnType<typeof out> | 'still' | null {
      if (last) { dts.push(now - last); works.push(work) }
      last = now
      if (!since) since = now
      // a window: 1.5 s with 12 frames, or 3 s with 3 frames (very slow phones give few frames)
      const span = now - since
      if (!((span >= 1500 && dts.length >= 12) || (span >= 3000 && dts.length >= 3))) return null
      const mid = med(dts), w = med(works)
      lastMid = mid; since = now; dts = []; works = []
      if (trial) {
        const t = trial; trial = null
        // no better and still 22 a second or more: the phone's own limit (no screen holds lower). Slower than that and no
        // better: a weak phone, so it goes on down (to still pictures at the end).
        if (mid > t.mid * 0.9 && t.mid <= 45) { held = Math.max(held, t.mid); tier = t.tier; k = t.k; ceil = t.ceil; return out() }
        ceil = Math.max(FLOOR, t.k - 0.05)          // real load: keep the lighter setting, never go back above it
      }
      const slow = mid > 40 && !(held && mid <= held * 1.15)
      // 60 a second: room. A held rate (30, or one found by trying): room only while the drawing is light
      const room = !slow && (mid <= 19 || (w < mid / 4 && (mid <= 36 || (held > 0 && mid <= held * 1.15))))
      if (room && k < ceil - 0.01) { k = Math.min(ceil, k + 0.1); return out() }
      if (slow && mid > 90) {                        // under 11 a second: no screen holds that low, so no trial: a tier down at once
        const next = DOWN[tier]
        if (!next) return 'still'
        tier = next; k = Math.min(k, TIERS[next].k); ceil = 1; return out()
      }
      if (slow) {
        if (k - 0.15 >= FLOOR) { trial = { tier, k, ceil, mid }; k -= 0.15; return out() }
        const next = DOWN[tier]
        if (!next) return 'still'
        trial = { tier, k, ceil, mid }; tier = next; k = Math.min(k, TIERS[next].k); ceil = 1; return out()
      }
      return null
    },
  }
}
