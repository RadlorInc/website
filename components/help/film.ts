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
  high: { sub: 2, shadows: 4, sm: 1024, msaa: 4, k: 1 },
  mid: { sub: 1, shadows: 1, sm: 1024, msaa: 4, k: 0.8 },
  low: { sub: 1, shadows: 1, sm: 512, msaa: 0, k: 0.6 },
  min: { sub: 1, shadows: 0, sm: 256, msaa: 0, k: 0.4 },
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
export type Film = { render(t: number): void; tier(t: Tier): void; view(v: { az: number; el: number; zoom: number }): void; explore(on: boolean): void; fit(): void; dispose(): void }

const quality = (tier: Tier, boxW: number, logicalW: number) => {
  const T = TIERS[tier]
  return { sub: T.sub, shadows: T.shadows, sm: T.sm, msaa: T.msaa, pr: Math.min(1, (T.k * boxW * Math.min(devicePixelRatio || 1, 2)) / logicalW) }
}

/** Loads the film into `box` (portrait: the 9:16 layout of the film). Resolves when the first frame can be drawn; rejects after 20 s or on a load error. */
export function makeFilm(box: HTMLElement, model: string, tier: Tier, portrait: boolean): Promise<Film> {
  const LW = portrait ? 1080 : 1920, LH = portrait ? 1920 : 1080
  const f = document.createElement('iframe')
  f.title = '3D video'
  f.tabIndex = -1
  f.setAttribute('aria-hidden', 'true')
  f.width = String(LW); f.height = String(LH)
  Object.assign(f.style, { position: 'absolute', left: '0', top: '0', border: '0', transformOrigin: '0 0', pointerEvents: 'none', background: 'transparent' })
  let boxW = box.clientWidth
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
        ok({
          render: (t) => w.SIM!.render(t),
          tier: (t) => w.SIM_Q?.(quality(t, boxW, LW)),
          view: (v) => { w.__VIEW = v },
          // explore shows the model alone: the manual card, labels and captions go away
          explore: (on) => { const o = w.document.querySelector<HTMLElement>('.ov'); if (o) o.style.visibility = on ? 'hidden' : '' },
          fit: () => { fit(); w.SIM_Q?.({ pr: quality(tier, boxW, LW).pr }) },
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

/** Frame-time guard: call each frame with its time (ms); returns true once frames are too slow for a while. */
export function slowGuard(limitMs = 45, windowMs = 2500) {
  let start = 0, last = 0, slow = 0, n = 0
  return {
    reset() { start = last = slow = n = 0 },
    tick(now: number): boolean {
      if (last) { n++; if (now - last > limitMs) slow++ }
      if (!start) start = now
      last = now
      if (now - start < windowMs) return false
      const bad = n > 10 && slow / n > 0.5
      start = now; slow = n = 0
      return bad
    },
  }
}
