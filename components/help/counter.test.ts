// Unit tests for what the help player counts. Run: npm run test:3d
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Counter, type CVideo, type Kind } from './counter.ts'

// a video with an 8 s intro (no step) and 3 steps of 10 s
const V: CVideo = { id: 'v', parts: [{ id: 's1', start_s: 8, end_s: 18 }, { id: 's2', start_s: 18, end_s: 28 }, { id: 's3', start_s: 28, end_s: 38 }] }
const FPS = 1 / 30

function setup() {
  const sent: string[] = []
  const c = new Counter((part: string, kind: Kind) => sent.push(`${kind}:${part}`))
  // plays from `from` to `to` in frames, as the player's clock does
  const run = (from: number, to: number) => { for (let t = from; t < to; t += FPS) c.frame(V, t); c.frame(V, to) }
  return { c, sent, run }
}

test('one view: play, pause, Explore, scrub 3 times gives 1 video view and no step plays from the scrubbing', () => {
  const { c, sent, run } = setup()
  c.play(V); run(0, 12)          // intro + 4 s of step 1
  c.pause()                      // pause
  c.pause()                      // Explore in 3D: the film is paused, no frames
  for (const to of [35, 5, 25, 9]) c.seek(V, to)   // the timeline, dragged back and forth while paused
  assert.deepEqual(sent, ['start:s1', 'play:s1'])
})

test('scrubbing while it plays counts no step it only passes through', () => {
  const { c, sent, run } = setup()
  c.play(V); run(0, 9)           // 1 s of step 1: not a play yet
  // a drag: every input event is a seek, with a frame or two of playback between them
  for (let to = 9; to < 37; to += 1.5) { c.seek(V, to); c.frame(V, to); c.frame(V, to + FPS) }
  assert.deepEqual(sent, ['start:s1'])
})

test('a step counts as played after 2 s of real playback, and done when the film runs through its end', () => {
  const { c, sent, run } = setup()
  c.play(V); run(0, 9.5)
  assert.deepEqual(sent, ['start:s1'])
  run(9.5, 38); c.reachEnd(V, 37.95, true)
  assert.deepEqual(sent, ['start:s1', 'play:s1', 'done:s1', 'play:s2', 'done:s2', 'play:s3', 'done:s3', 'end:s3'])
})

test('pause and play again do not count a second view or a second play', () => {
  const { c, sent, run } = setup()
  c.play(V); run(0, 12); c.pause()
  c.play(V); run(12, 14)
  assert.deepEqual(sent, ['start:s1', 'play:s1'])
})

test('leaving a counted step before its half is a skip; after its half it is not', () => {
  const { c, sent, run } = setup()
  c.play(V); run(18, 21)         // 3 s of step 2 (half is 23)
  c.seek(V, 30, true); run(30, 36)   // a step click on step 3, past its half
  c.seek(V, 8, true)             // a click on step 1
  assert.deepEqual(sent, ['start:s1', 'play:s2', 'skip:s2', 'play:s3'])
})

test('a click on the step that plays is a replay after 2 s, and done only when it ends', () => {
  const { c, sent, run } = setup()
  c.play(V); run(8, 12)          // 4 s of step 1
  c.seek(V, 8, true)             // the same step again, before its half: a skip of the first play
  c.play(V); run(8, 11)
  assert.deepEqual(sent, ['start:s1', 'play:s1', 'skip:s1', 'replay:s1'])
  run(11, 18); c.reachEnd(V, 17.95, false)   // a chosen step stops at its end: done, but not the video's end
  assert.deepEqual(sent.slice(4), ['done:s1'])
})

test('a jump to the end and a short play there is not a finished video', () => {
  const { c, sent, run } = setup()
  c.play(V); c.seek(V, 37); run(37, 38); c.reachEnd(V, 37.95, true)
  assert.deepEqual(sent, ['start:s1'])
})

test('two videos on one page: one view each', () => {
  const { c, sent } = setup()
  const W: CVideo = { id: 'w', parts: [{ id: 'w1', start_s: 0, end_s: 5 }] }
  c.play(V); c.play(W); c.play(V); c.play(W)
  assert.deepEqual(sent, ['start:s1', 'start:w1'])
})

test('a timeline move away from a counted step, then playback there, is a skip of the old step', () => {
  const { c, sent, run } = setup()
  c.play(V); run(8, 11)          // 3 s of step 1
  c.pause(); c.seek(V, 30); c.play(V); run(30, 33)
  assert.deepEqual(sent, ['start:s1', 'play:s1', 'skip:s1', 'play:s3'])
})
