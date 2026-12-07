// Unit tests for the help page logic. Run: npm run test:3d
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { index, partText, search, stepAt, timeline, words, MAX_QUERY, type Product } from './help.ts'

const steps = [
  { dur: 5, view: 'front', mt: 10, speed: 1, hi: ['door'], caption: { title: 'Open the door', body: 'Pull the handle toward you.' } },
  { dur: 4, speed: 0.5, caption: { title: 'Find the filter', body: 'The filter sits at the bottom left, behind a small cover.' } },
  { dur: 6, view: 'back', mt: 40, caption: { title: 'Rinse the filter', body: 'Hold it under warm running water until the lint is gone.' } },
  { dur: 5, caption: { title: 'Restart', body: 'Hold the power button for three seconds.' } },
]

test('timeline carries fields over and runs the model clock', () => {
  const tl = timeline(steps)
  assert.deepEqual(tl.map(s => s.t0), [0, 5, 9, 15])
  assert.equal(tl[1].view, 'front')              // carried over
  assert.deepEqual(tl[1].hi, ['door'])
  assert.equal(tl[1].mt0, 15)                    // 10 + 1 x 5
  assert.equal(tl[2].mt0, 40)                    // an explicit mt jumps
  assert.equal(tl[3].mt0, 40 + 0.5 * 6)          // speed carries over too
  assert.equal(tl[1].caption?.title, 'Find the filter')
})

test('stepAt picks the step playing at a time', () => {
  const tl = timeline(steps)
  assert.equal(stepAt(tl, 0), 0)
  assert.equal(stepAt(tl, 4.99), 0)
  assert.equal(stepAt(tl, 5), 1)
  assert.equal(stepAt(tl, 99), 3)
  assert.equal(stepAt(tl, -1), 0)
})

test('partText takes the captions that overlap the range only', () => {
  const tl = timeline(steps)
  const txt = partText(tl, 5, 15)
  assert.match(txt, /Find the filter/)
  assert.match(txt, /Rinse the filter/)
  assert.doesNotMatch(txt, /Open the door|Restart/)
})

test('words: stop words, endings, same-meaning words', () => {
  assert.deepEqual(words('How do I clean the filters?'), ['clean', 'filter'])
  assert.deepEqual(words('Washing it'), ['clean'])
  assert.deepEqual(words('stopped batteries glass'), ['stop', 'charge', 'glass'])
  assert.deepEqual(words('Café <script>'), ['cafe', 'script'])
  assert.deepEqual(words(''), [])
})

const product: Product = {
  id: 'p', brand_slug: 'acme', product_slug: 'w1', brand_name: 'Acme', product_name: 'W1',
  videos: [
    { id: 'v1', position: 0, title: 'Clean the lint filter', model_id: 'washer', duration_s: 20, audio_path: null, script: { steps },
      parts: [
        { id: 'a', position: 0, title: 'Open the door', start_s: 0, end_s: 5, keywords: ['door'], still_path: null },
        { id: 'b', position: 1, title: 'Take out the filter', start_s: 5, end_s: 15, keywords: ['lint', 'filter', 'trap'], still_path: null },
        { id: 'c', position: 2, title: 'Start again', start_s: 15, end_s: 20, keywords: ['reboot'], still_path: null },
      ] },
  ],
}

test('search finds the part that answers the question, best first', () => {
  const docs = index(product)
  assert.equal(search(docs, 'how do I clean the filter')[0].partId, 'b')
  assert.equal(search(docs, 'where is the lint trap?')[0].partId, 'b')
  assert.equal(search(docs, 'restart it')[0].partId, 'c')           // "restart" = "reboot" keyword
  assert.equal(search(docs, 'warm water')[0].partId, 'b')           // only in the spoken text
  assert.deepEqual(search(docs, 'how do I'), [])                    // nothing but small words
  assert.deepEqual(search(docs, 'xylophone'), [])
})

test('search is safe with junk and huge input', () => {
  const docs = index(product)
  assert.deepEqual(search(docs, '<img src=x onerror=alert(1)>'), [])
  const big = 'filter '.repeat(100_000)
  const t0 = performance.now()
  assert.equal(search(docs, big)[0].partId, 'b')
  assert.ok(performance.now() - t0 < 50, 'a huge query is cut, not scanned')
  assert.ok(MAX_QUERY <= 200)
  assert.ok(search(docs, 'filter', 1).length === 1)
})

// the sharpness control of the 3D player (components/help/film.ts)
import { sharpness, DOWN, FLOOR } from '../../../components/help/film.ts'
let clockMs = 1000   // one clock for every feed, as on a page
const feed = (c: ReturnType<typeof sharpness>, gap: number, ms: number) => { let last = null; for (const end = clockMs + ms; clockMs < end; clockMs += gap) { const r = c.tick(clockMs); if (r) last = r } return last }
test('sharpness: smooth frames raise the pixels to every pixel, then stop', () => {
  const c = sharpness('mid')
  feed(c, 16, 6000)
  assert.equal(c.get().tier, 'mid'); assert.ok(c.get().k > 0.55)
  feed(c, 16, 20000)
  assert.equal(c.get().k, 1)
})
// a phone model: frame time from the drawing load (pixels² × tier cost), never under its screen's own frame time
const COST = { high: 1.6, mid: 1, low: 0.7, min: 0.5 } as const
function run(start: 'high' | 'mid', gpu: number, screen: number, ms: number) {
  const c = sharpness(start); let still = false
  for (const end = clockMs + ms; clockMs < end;) {
    const q = c.get(), load = gpu * q.k * q.k * COST[q.tier]
    clockMs += Math.max(screen, load)
    if (c.tick(clockMs, load / 3) === 'still') { still = true; break }
  }
  return { ...c.get(), still, held: c.heldMs() }
}
test('sharpness: a screen held at 24, 30 or 48 Hz keeps its tier and never falls to stills', () => {
  for (const screen of [41.7, 33.3, 20.8]) {
    const r = run('mid', 10, screen, 60000)
    assert.equal(r.still, false, `screen ${screen}`); assert.equal(r.tier, 'mid', `screen ${screen}`)
  }
})
test('sharpness: real load steps down until the frames are smooth, and stays in 3D', () => {
  const r = run('high', 120, 16.7, 60000)
  assert.equal(r.still, false)
  assert.ok(120 * r.k * r.k * COST[r.tier] <= 40, JSON.stringify(r))
})
test('sharpness: a phone too weak even at the lowest setting gets still pictures, within 15 s', () => {
  const t0 = clockMs; assert.equal(run('mid', 3000, 16.7, 15000).still, true); assert.ok(clockMs - t0 <= 15000)
})
test('sharpness: a held 30 Hz screen with heavy drawing changes nothing either way', () => {
  const r = run('mid', 34, 33.3, 30000)
  assert.equal(r.still, false); assert.equal(r.tier, 'mid')
})
test('sharpness: a level that was too slow is not tried again', () => {
  const c = sharpness('mid')
  feed(c, 16, 3100)            // up to 1
  const top = c.get().k
  feed(c, 50, 1600)            // too slow there: down, ceiling below top
  feed(c, 16, 30000)           // smooth again for a long time
  assert.ok(c.get().k < top)
  assert.deepEqual([DOWN.high, DOWN.mid, DOWN.low, DOWN.min], ['mid', 'low', 'min', null])
})

test('sharpness: a smooth 60 Hz phone sharpens to every pixel even when the drawing is not light', () => {
  const r = run('mid', 15, 16.7, 30000)   // drawing 5 ms of a 16.7 ms frame
  assert.equal(r.k, 1); assert.equal(r.tier, 'mid')
})
