// Unit tests for the founder's help-video numbers. Run: npm run test:3d
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dayList, flatten, summarize, toCsv, type Kind, type RawCount } from './stats.ts'

const product = { id: 'p1', brand_slug: 'instant-pot', product_slug: 'duo-6qt', brand_name: 'Instant Pot', product_name: 'Duo 6 qt' }
const video = (id: string, title: string, pr = product) => ({ id, position: 0, title, product: pr })
const raw = (day: string, kind: Kind, n: number, part = 'a', step = 0, v = video('v1', 'Clean the ring')): RawCount =>
  ({ day, kind, n, part: { id: part, position: step, title: `Step ${step + 1}`, video: v } })

test('dayList gives the days that end today, oldest first', () => {
  assert.deepEqual(dayList('2026-12-14', 3), ['2026-12-12', '2026-12-13', '2026-12-14'])
  assert.deepEqual(dayList('2026-03-01', 2), ['2026-02-28', '2026-03-01'])
})

test('flatten leaves out demo products and rows with a missing step', () => {
  const demo = { ...product, brand_slug: 'demo' }
  const rows = flatten([raw('2026-12-14', 'play', 1), raw('2026-12-14', 'play', 5, 'b', 0, video('v2', 'x', demo)),
    { day: '2026-12-14', kind: 'play', n: 1, part: null }])
  assert.equal(rows.length, 1)
  assert.equal(rows[0].product, 'Instant Pot Duo 6 qt')
  assert.equal(rows[0].step, 1)
})

test('flatten does not repeat the brand when the product name starts with it', () => {
  const pr = { ...product, product_name: 'Instant Pot Duo 6 qt' }
  assert.equal(flatten([raw('2026-12-14', 'play', 1, 'a', 0, video('v1', 't', pr))])[0].product, 'Instant Pot Duo 6 qt')
})

test('summarize adds the counts, keeps the window and finds the top steps', () => {
  const rows = flatten([
    raw('2026-12-14', 'start', 6, 'a', 0), raw('2026-12-13', 'start', 4, 'a', 0), raw('2026-12-14', 'end', 3, 'b', 1),
    raw('2026-12-14', 'play', 10, 'a', 0), raw('2026-12-14', 'replay', 2, 'a', 0), raw('2026-12-14', 'done', 9, 'a', 0),
    raw('2026-12-13', 'play', 8, 'b', 1), raw('2026-12-13', 'replay', 5, 'b', 1), raw('2026-12-13', 'skip', 3, 'b', 1),
    raw('2026-12-13', 'done', 2, 'b', 1),
    raw('2026-11-01', 'play', 100, 'a', 0),   // outside a 7-day window
  ])
  const s = summarize(rows, '2026-12-14', 7)
  assert.deepEqual(s.totals, { videoViews: 10, videoEnds: 3, videoFinishPct: 30, stepPlays: 18, stepReplays: 7, stepsFinished: 11, stepFinishPct: 44, skips: 3 })
  assert.equal(s.products.length, 1)
  assert.deepEqual(s.products[0].daily, [0, 0, 0, 0, 0, 4, 6])
  const v = s.products[0].videos[0]
  assert.deepEqual(v.mostReplayed, { step: 2, title: 'Step 2', n: 5 })
  assert.deepEqual(v.mostSkipped, { step: 2, title: 'Step 2', n: 3 })
  assert.equal(summarize(rows, '2026-12-14', 60).totals.stepPlays, 118)
})

test('summarize with no rows gives zeros and no products', () => {
  const s = summarize([], '2026-12-14', 30)
  assert.equal(s.days.length, 30)
  assert.deepEqual(s.totals, { videoViews: 0, videoEnds: 0, videoFinishPct: 0, stepPlays: 0, stepReplays: 0, stepsFinished: 0, stepFinishPct: 0, skips: 0 })
  assert.deepEqual(s.products, [])
})

test('toCsv quotes commas and neutralises formulas', () => {
  const pr = { ...product, product_name: 'Duo, 6 qt' }
  const rows = flatten([raw('2026-12-14', 'play', 1, 'a', 0, video('v1', '=HYPERLINK("x")', pr))])
  const csv = toCsv(rows)
  assert.equal(csv.split('\n')[0], 'day,product,video,step,step_title,kind,count')
  assert.match(csv, /"Instant Pot Duo, 6 qt"/)
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/)
})
