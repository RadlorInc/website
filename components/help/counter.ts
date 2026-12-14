/**
 * What the help player counts (HELP_COUNTS=1), as a small state machine with no React and no DOM, so
 * `npm run test:3d` can play, pause, scrub and explore it (counter.test.ts).
 *
 * Kinds (one row per part, day and kind in v3d_help_counts; no cookie, no ID):
 *   start  = a video view: the first press of play on a video, once per page load. Stored on the video's first part.
 *   end    = the video played to its end (the whole video, not one chosen step), once per page load. Stored on its last part.
 *   play   = a step really played: MIN_PLAY seconds of playback in it (half of the step when the step is shorter).
 *   replay = the same, for a step already counted on this page load.
 *   done   = a counted step that played through its end.
 *   skip   = a counted step the viewer left before its half.
 * A seek (the timeline, a step click) moves the position but counts nothing by itself: only playback time counts.
 * A paused film (Explore in 3D included) gets no frames, so it counts nothing.
 */
export type Kind = 'start' | 'end' | 'play' | 'replay' | 'skip' | 'done'
export type CPart = { id: string; start_s: number; end_s: number }
export type CVideo = { id: string; parts: CPart[] }
export type Send = (part: string, kind: Kind) => void

export const MIN_PLAY = 2
const MAX_FRAME = 0.75   // a frame step bigger than this (or backwards) is a jump, not playback

const partAt = (v: CVideo, at: number) => v.parts.find(p => at >= p.start_s && at < p.end_s) ?? null
const need = (p: CPart) => Math.min(MIN_PLAY, (p.end_s - p.start_s) / 2)
const mid = (p: CPart) => p.start_s + (p.end_s - p.start_s) / 2

export class Counter {
  private started = new Set<string>()
  private ended = new Set<string>()
  private counted = new Set<string>()
  private cur: { part: CPart; acc: number; counted: boolean; pos: number } | null = null
  private last: number | null = null   // the time of the last frame of playback; null after a seek or a pause

  private send: Send
  constructor(send: Send) { this.send = send }

  /** The viewer pressed play (or a step) on video v. */
  play(v: CVideo) {
    if (!this.started.has(v.id) && v.parts.length) { this.started.add(v.id); this.send(v.parts[0].id, 'start') }
    this.last = null
  }

  /** Playback stopped (pause, Explore in 3D): the next frame starts a new measure. */
  pause() { this.last = null }

  /**
   * The position moved without playback (the timeline, a step click). `restart`: the viewer chose a step, so it is a new
   * play of that step even when it is the same step. A timeline move inside the same step keeps what it has played.
   */
  seek(_v: CVideo, _to: number, restart = false) {
    // a timeline move decides nothing yet: the next frame of playback shows where the viewer stayed (frame() leaves
    // the old step then). So a drag that comes back to the same step, or that ends paused, counts nothing.
    if (restart && this.cur) this.leave()
    this.last = null
  }

  /** One frame of playback at clock time `at`. */
  frame(v: CVideo, at: number) {
    const prev = this.last
    this.last = at
    const step = prev === null ? null : at - prev
    const natural = step !== null && step >= 0 && step < MAX_FRAME
    const p = partAt(v, at)
    if (this.cur && p?.id !== this.cur.part.id) {
      if (natural && at >= this.cur.part.end_s) this.finish(); else this.leave()
    }
    if (!p) return
    if (!this.cur) this.cur = { part: p, acc: 0, counted: false, pos: at }
    this.cur.pos = at
    if (!natural) return
    this.cur.acc += step!
    if (!this.cur.counted && this.cur.acc >= need(p)) {
      this.cur.counted = true
      this.send(p.id, this.counted.has(p.id) ? 'replay' : 'play')
      this.counted.add(p.id)
    }
  }

  /** The clock reached the stop point: the end of a chosen step, or (`whole`) the end of the video. */
  reachEnd(v: CVideo, at: number, whole: boolean) {
    this.frame(v, Math.min(at, this.cur?.part.end_s ?? at))
    if (this.cur) this.finish()
    // the end of the video counts only when its last step really played (a jump to the end is not a finished video)
    const lastPart = v.parts[v.parts.length - 1]
    if (whole && lastPart && !this.ended.has(v.id) && this.started.has(v.id) && this.counted.has(lastPart.id)) {
      this.ended.add(v.id)
      this.send(lastPart.id, 'end')
    }
    this.last = null
  }

  private finish() {
    if (this.cur?.counted) this.send(this.cur.part.id, 'done')
    this.cur = null
  }

  private leave() {
    if (this.cur?.counted && this.cur.pos < mid(this.cur.part)) this.send(this.cur.part.id, 'skip')
    this.cur = null
  }
}
