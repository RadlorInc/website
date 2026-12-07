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
test('sharpness: slow frames lower the pixels, then the tier, then still pictures', () => {
  const c = sharpness('mid')
  feed(c, 50, 4000)
  assert.equal(c.get().tier, 'mid'); assert.ok(c.get().k < 0.55)
  assert.equal(feed(c, 50, 60000), 'still')
  assert.ok(c.get().k >= FLOOR)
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

test('sharpness: a screen held at 30 a second is never slow, and sharpens while the drawing is light', () => {
  const c = sharpness('mid')
  const feedW = (gap: number, work: number, ms: number) => { let last = null; for (const end = clockMs + ms; clockMs < end; clockMs += gap) { const r = c.tick(clockMs, work); if (r) last = r } return last }
  feedW(33.3, 2, 20000)
  assert.equal(c.get().tier, 'mid'); assert.equal(c.get().k, 1)
  const d = sharpness('mid')
  for (const end = clockMs + 20000; clockMs < end; clockMs += 33.3) assert.notEqual(d.tick(clockMs, 20), 'still')
  assert.equal(d.get().tier, 'mid'); assert.equal(d.get().k, 0.55)   // heavy drawing at 30: no change either way
})
