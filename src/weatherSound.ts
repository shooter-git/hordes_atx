// What the sky over a run (src/skyMood.ts) sounds like: how hard and how bright
// the wind blows, the rain, and thunder a long way off. The rain is made here
// rather than recorded: some hundreds of separate drops a second, most of them
// small, a few fat ones and some that ring in a puddle, over the wash of all the
// ones too far off to tell apart. It is only there while it rains.
import { gust } from './ambience'
import type { Air } from './skyMood'

/** What keeps the rain off: nothing, a deck or a roof overhead, a closed car, or walls all round. */
export type Cover = '' | 'deck' | 'cabin' | 'walls'
// How much of it is heard there and its top in Hz: from under a deck it falls
// all round you, on a car it drums, and indoors only the drumming comes through.
const under: Record<Cover, readonly [level: number, hz: number]> = { '': [1, 12000], deck: [0.6, 3600], cabin: [1.3, 1500], walls: [1.1, 750] }

const unit = (n: number) => Math.max(0, Math.min(1, n))
/**
 * Shares of the wind's own level and brightness, and the rain's level. Fog
 * lies still; a storm leans on everything.
 */
export function weather(air: Pick<Air, 'rain' | 'low' | 'beam'>, t: number, cover: Cover = '') {
  const { force: g, level, hz } = gust(t),
    storm = air.rain,
    still = unit(air.low / 0.0135)
  return {
    wind: level * (1 - 0.55 * still) * (1 + storm * (0.3 + 0.7 * g)),
    bright: hz * (1 - 0.35 * still) * (1 + 0.35 * storm),
    rain: storm * (0.8 + 0.2 * g) * under[cover][0],
    cut: under[cover][1],
  }
}

const seconds = 5,
  // How many slices its two parts are made in.
  cuts = 24,
  slices = 100,
  // The far drops against the near ones. More than this and it is a hiss.
  wash = 0.045
/**
 * Makes one loop of rain a slice at a time, so that a shower coming on never
 * holds up a frame. `step` returns true when it is done.
 */
export class Rain {
  readonly channels: Float32Array[]
  private at = 0
  private seed = 20251
  private readonly n: number
  constructor(
    private readonly rate: number,
    stereo: boolean
  ) {
    this.n = Math.round(rate * seconds)
    this.channels = Array.from({ length: stereo ? 2 : 1 }, () => new Float32Array(this.n))
  }
  private random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  /**
   * One drop: a crack of noise as it strikes, brighter the harder the ground,
   * and `ring` of a tone in it, for the bubble it leaves in a puddle or the
   * tin it lands on. `last` is how long it takes to die away, in seconds.
   */
  private drop(gain: number, last: number, bright: number, ring: number, hz: number) {
    const { n, rate, channels } = this,
      start = Math.floor(this.random() * n),
      long = Math.min(n - 1, Math.ceil(last * rate * 5)),
      side = channels.length > 1 ? this.random() : 0.5,
      sides = [Math.cos((side * Math.PI) / 2), Math.sin((side * Math.PI) / 2)],
      turn = (2 * Math.PI * hz) / rate,
      fall = Math.exp(-1 / (last * rate))
    let level = gain,
      low = 0
    for (let i = 0; i < long; i++) {
      const noise = this.random() * 2 - 1
      low += (noise - low) * 0.35
      // The pitch of a bubble rises as it closes.
      const v = level * ((1 - ring) * (low + bright * (noise - low)) + (ring ? ring * Math.sin(turn * i * (1 + (0.18 * i) / long)) : 0)) * Math.min(1, (i + 1) / 4)
      const at = (start + i) % n
      for (let c = 0; c < channels.length; c++) channels[c][at] += v * (channels.length > 1 ? sides[c] : 1)
      level *= fall
    }
  }
  step() {
    const washes = this.channels.length * cuts
    if (this.at >= washes + slices) return true
    const n = this.at++
    if (n < washes) this.wash(Math.floor(n / cuts), n % cuts)
    else {
      // Drops fall anywhere in the loop, so a slice is a share of them, not a stretch of time.
      const size = (least: number, most: number, spread: number) => Math.min(most, least * this.random() ** -spread)
      for (let i = 0; i < 32; i++) this.drop(size(0.024, 0.36, 0.6), 0.0006 + 0.0016 * this.random(), 0.42, 0, 0)
      for (let i = 0; i < 4; i++) this.drop(size(0.03, 0.15, 0.4), 0.002 + 0.004 * this.random(), 0.4, 0.6, 1100 + 2900 * this.random())
      this.drop(size(0.06, 0.16, 0.3), 0.004 + 0.007 * this.random(), 0.2, 0.35, 380 + 800 * this.random())
    }
    return this.at >= washes + slices
  }
  private from = 0
  private low = 0
  private lower = 0
  // Noise with the top and the bottom taken off, run round the loop twice so
  // that its end meets its beginning.
  private wash(channel: number, cut: number) {
    const { n, rate } = this,
      data = this.channels[channel],
      top = 1 - Math.exp((-2 * Math.PI * 3800) / rate),
      bottom = 1 - Math.exp((-2 * Math.PI * 520) / rate),
      turn = cut % (cuts / 2),
      end = Math.round((n * (turn + 1) * 2) / cuts)
    if (!cut) {
      this.from = this.seed
      this.low = this.lower = 0
    }
    if (!turn) this.seed = this.from
    for (let i = Math.round((n * turn * 2) / cuts); i < end; i++) {
      this.low += (this.random() * 2 - 1 - this.low) * top
      this.lower += (this.low - this.lower) * bottom
      if (cut >= cuts / 2) data[i] += (this.low - this.lower) * wash
    }
  }
}

/** Thunder a long way off: a swell, then blasts slowed until they roll, over and over each other. Layers as in src/creatures/cues.ts. */
export function thunder(luck: () => number): (readonly [key: string, gain: number, rate: number, after: number])[] {
  const out: [string, number, number, number][] = [
    ['boom', 0.3, 0.27, 0],
    ['boom', 0.75, 0.33 + 0.05 * luck(), 0.7 + 0.5 * luck()],
    ['explosion', 0.35, 0.28, 0.9],
  ]
  let at = 1.4
  for (let i = 0, n = 4 + Math.floor(4 * luck()); i < n; i++) {
    at += 0.4 + 1.1 * luck()
    out.push([luck() < 0.7 ? 'boom' : 'explosion', 0.7 * 0.8 ** i * (0.5 + 0.5 * luck()), 0.26 + 0.12 * luck(), at])
  }
  return out
}
/** A transformer blowing up on the far side of the city as the grid fails (`bangs` in src/gridPower.ts), in the same form: one thump and what rolls after it. */
export function transformer(luck: () => number): (readonly [key: string, gain: number, rate: number, after: number])[] {
  return [
    ['boom', 0.7, 0.5 + 0.08 * luck(), 0],
    ['explosion', 0.3, 0.4, 0.06],
    ['boom', 0.3, 0.32, 0.5 + 0.4 * luck()],
  ]
}
