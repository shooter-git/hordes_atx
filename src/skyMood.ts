import { simulationHz } from './gridPower'

// What the sky is doing. Austin's clear winter light is one kind of day among
// six, and each run goes through them in an order of its own. Everything here
// comes from the run's number and the simulation's tick, so friends stand under
// the same sky and a loaded save goes on under the one it left.

type RGB = [number, number, number]
export type Mood = 'clear' | 'broken' | 'overcast' | 'smoke' | 'fog' | 'storm'
export type Air = {
  /** Share of the sun's beam, its colour, and the share of light from the sky. */
  beam: number
  sun: RGB
  fill: number
  tint: RGB
  /** How far the sky's own colours give way to these, given for full daylight. */
  cover: number
  edge: RGB
  zenith: RGB
  glow: RGB
  /** Separate clouds, a closed deck of them, and the strength of the sun's disc. */
  cloud: number
  deck: number
  disc: number
  /** Haze against a clear day's, and fog on the ground: density per metre and height. */
  haze: number
  low: number
  deep: number
  /** Colour taken out of the picture, how bright it is, and how soft the shade. */
  drain: number
  exposure: number
  soft: number
  /** Rain falling, and how wet the streets are. */
  rain: number
  wet: number
}

const clear: Air = {
  beam: 1, sun: [1, 1, 1], fill: 1, tint: [1, 1, 1],
  cover: 0, edge: [0.58, 0.71, 0.82], zenith: [0.075, 0.2, 0.49], glow: [0.36, 0.32, 0.24],
  cloud: 0.42, deck: 0, disc: 1, haze: 1, low: 0, deep: 20, drain: 0, exposure: 1, soft: 0, rain: 0, wet: 0,
}
export const moods: Record<Mood, Air> = {
  clear,
  // Big clouds with the sun going in and out behind them.
  broken: { ...clear, fill: 0.92, cover: 0.4, edge: [0.46, 0.53, 0.6], zenith: [0.07, 0.15, 0.32], glow: [0.3, 0.26, 0.2], cloud: 0.62, haze: 1.7, drain: 0.1, exposure: 0.94 },
  // A lid of cloud: no shadows, no blue, the far end of the avenue going pale.
  overcast: { ...clear, beam: 0.05, fill: 0.86, tint: [0.98, 1, 1.02], cover: 0.95, edge: [0.43, 0.46, 0.49], zenith: [0.2, 0.225, 0.255], glow: [0.03, 0.03, 0.03], cloud: 0.5, deck: 1, disc: 0, haze: 2.6, drain: 0.34, exposure: 0.84, soft: 1 },
  // Fires that nobody is putting out: brown air and a small copper sun.
  smoke: { ...clear, beam: 0.3, sun: [1, 0.6, 0.32], fill: 0.62, tint: [1.02, 0.86, 0.68], cover: 0.95, edge: [0.37, 0.255, 0.155], zenith: [0.19, 0.145, 0.105], glow: [0.4, 0.19, 0.06], cloud: 0.5, deck: 0.55, disc: 0.5, haze: 4.6, drain: 0.2, exposure: 0.92, soft: 0.6 },
  // Off the lake and up the streets. Towers stand out of the top of it.
  fog: { ...clear, beam: 0.1, fill: 0.86, tint: [0.98, 1, 1.02], cover: 0.95, edge: [0.45, 0.475, 0.49], zenith: [0.33, 0.36, 0.39], glow: [0.08, 0.07, 0.06], cloud: 0.4, deck: 0.8, disc: 0.05, haze: 3, low: 0.0135, deep: 24, drain: 0.36, exposure: 0.86, soft: 1 },
  // A blue norther coming through: slate overhead, a pale strip far off, rain.
  storm: { ...clear, beam: 0.03, fill: 0.5, tint: [0.92, 1, 1.02], cover: 0.97, edge: [0.25, 0.285, 0.285], zenith: [0.05, 0.062, 0.07], glow: [0.01, 0.01, 0.01], cloud: 0.5, deck: 1, disc: 0, haze: 3.4, drain: 0.3, exposure: 0.86, soft: 1, rain: 1, wet: 1 },
}

/** Seconds of play one sky lasts, and how long the next takes to come over. */
export const spell = 390
export const change = 70
/** How long the streets take to dry after rain. */
const drying = 330

const dice = (a: number, b: number) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}
// Dealt like cards, so that every kind comes round and none comes twice running.
const cards: Mood[] = ['clear', 'broken', 'overcast', 'smoke', 'clear', 'fog', 'broken', 'storm']
let dealt = { run: NaN, round: -1, order: cards }
function deal(run: number, round: number): Mood[] {
  if (dealt.run === run && dealt.round === round) return dealt.order
  const before = round ? deal(run, round - 1).at(-1) : undefined
  let order = cards
  for (let go = 0; go < 60; go++) {
    order = cards
      .map((m, i) => [dice(run + 7919 * go, round * 16 + i), m] as const)
      .sort((a, b) => a[0] - b[0])
      .map((a) => a[1])
    if (order[0] !== before && order.every((m, i) => !i || m !== order[i - 1])) break
  }
  dealt = { run, round, order }
  return order
}
/** The sky of one spell of a run, counted from its start. */
export const moodOf = (run: number, n: number) => deal(run, Math.floor(n / cards.length))[n % cards.length]

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => t * t * (3 - 2 * t)
const within = (x: number) => Math.max(0, Math.min(1, x))
function blend(a: Air, b: Air, t: number): Air {
  const out = {} as Record<string, number | number[]>
  for (const k of Object.keys(a) as (keyof Air)[]) {
    const x = a[k], y = b[k]
    out[k] = typeof x === 'number' ? mix(x, y as number, t) : x.map((v, i) => mix(v, (y as RGB)[i], t))
  }
  return out as unknown as Air
}
// How open the clouds are in front of the sun, 0 to 1: some seconds of
// shade, then some of sun, with a few seconds between.
function gap(run: number, seconds: number) {
  const t = seconds / 19, i = Math.floor(t)
  return ease(within((mix(dice(run, i + 9e5), dice(run, i + 900001), ease(t - i)) - 0.28) / 0.4))
}

/** The air over a run at a tick. Without a run's number it is always clear. */
export function airAt(run: number | undefined, tick: number, hour: number, only?: Mood): Air {
  if (run === undefined && !only) return clear
  const seconds = tick / simulationHz, n = Math.floor(seconds / spell), into = seconds - n * spell
  const name = only ?? moodOf(run!, n)
  let air = moods[name]
  let broken = +(name === 'broken')
  if (!only && n && into < change) {
    const last = moodOf(run!, n - 1), t = ease(into / change)
    air = blend(moods[last], air, t)
    broken = mix(+(last === 'broken'), broken, t)
  }
  // The street keeps the rain for a while, under whatever light comes next.
  if (!only && n && into < drying && moodOf(run!, n - 1) === 'storm') air = { ...air, wet: Math.max(air.wet, 1 - into / drying) }
  if (broken > 0) {
    const shut = broken * (1 - gap(run ?? 1, seconds))
    air = { ...air, beam: air.beam * (1 - 0.9 * shut), disc: air.disc * (1 - 0.9 * shut), soft: Math.max(air.soft, 0.85 * shut), exposure: air.exposure * (1 + 0.05 * shut) }
  }
  // Fog burns off toward midday and gathers again in the evening.
  if (air.low > 0) {
    const h = hour % 24
    air = { ...air, low: air.low * mix(1, 0.5, within(Math.min(h - 9.5, 17.5 - h) / 1.5)) }
  }
  return air
}
