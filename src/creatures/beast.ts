// What the five creatures share in the simulation: which move each is making
// and how far into it, how worn each part of its body is, and how that is saved
// and sent. No drawing here, and nothing a Node test can't load.
//
// A creature's state rides on its Zombie as `beast`. It is made the first time
// the creature thinks, so an older save needs no change, and it is plain JSON,
// so a save carries it as it is.
import type { Pos } from '../sim'

export type Beast = {
  /** Where the fight has got to; each creature gives the numbers its own meaning. */
  phase: number
  /** Index into the creature's own list of moves. */
  move: number
  /** Seconds into the move. */
  t: number
  /** How worn each region is, 0 whole to 1 ruined. Eight at most. */
  wounds: number[]
  /** A bit for each part torn off. */
  gone: number
  /** The id the move is aimed at: a player, a body or a vehicle. */
  aim?: string
  /** Where the move is going: the end of a charge, a throw's landing. */
  to?: Pos
  /** The creature's own random numbers, so the city's are never disturbed. */
  seed: number
  /** Its memory. Saved, never sent: only the owner's run thinks. */
  mind: { [key: string]: number }
}

/**
 * One move in a creature's list. Saves and messages carry the index, so only
 * ever add to the end of a list.
 */
export type Move = {
  name: string
  /** Seconds it lasts; 0 goes on until something ends it. */
  time: number
  /** When its blow can land, seconds from the start: after the tell, before the recovery. */
  hit?: readonly [number, number]
}

export const regions = 8

export function makeBeast(id: string): Beast {
  let seed = 0x9e3779b9
  for (const c of id) seed = Math.imul(seed ^ c.charCodeAt(0), 0x01000193) >>> 0
  return { phase: 0, move: 0, t: 0, wounds: Array(regions).fill(0), gone: 0, seed, mind: {} }
}

/** The next of a creature's own random numbers, 0 to 1. */
export function roll(b: Beast) {
  b.seed = (b.seed + 0x6d2b79f5) >>> 0
  let t = b.seed
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/** Starts a move from its beginning. */
export function begin(b: Beast, moves: readonly Move[], name: string, aim?: string, to?: Pos) {
  const i = moves.findIndex((m) => m.name === name)
  if (i < 0) throw new Error('No such move: ' + name)
  b.move = i
  b.t = 0
  if (aim === undefined) delete b.aim
  else b.aim = aim
  if (to === undefined) delete b.to
  else b.to = { x: to.x, y: to.y, z: to.z }
}

/** True on the one tick that passes `at` seconds into the move. */
export const passes = (b: Beast, at: number, dt: number) => b.t >= at && b.t - dt < at
/** True while the move's blow can land. */
export const landing = (b: Beast, m: Move) => !!m.hit && b.t >= m.hit[0] && b.t <= m.hit[1]

// On the wire: 15 bytes in base64 (20 characters), then the aim's id. Phase,
// move, hundredths of a second, eight wounds at four bits, the torn-off bits,
// and where the move is going in tenths of a metre from the creature.
const size = 15
export function packBeast(b: Beast, at: Pos): string {
  const v = new DataView(new ArrayBuffer(size))
  v.setUint8(0, b.phase)
  v.setUint8(1, b.move)
  v.setUint16(2, Math.min(65535, Math.round(b.t * 100)))
  for (let i = 0; i < regions; i += 2) v.setUint8(4 + i / 2, nibble(b.wounds[i]) * 16 + nibble(b.wounds[i + 1]))
  v.setUint8(8, b.gone)
  const to = b.to ?? at
  v.setInt16(9, tenths(to.x - at.x))
  v.setInt16(11, tenths(to.y - at.y))
  v.setInt16(13, tenths(to.z - at.z))
  return btoa(String.fromCharCode(...new Uint8Array(v.buffer))) + (b.aim ?? '')
}
const nibble = (n: number | undefined) => Math.max(0, Math.min(15, Math.ceil((n ?? 0) * 15)))
const tenths = (n: number) => Math.max(-32768, Math.min(32767, Math.round(n * 10)))

/** id gives a copy that has to carry the run on its own random numbers again. */
export function unpackBeast(text: string, at: Pos, id: string): Beast {
  const v = new DataView(Uint8Array.from(atob(text.slice(0, 20)), (c) => c.charCodeAt(0)).buffer)
  const wounds: number[] = []
  for (let i = 0; i < regions; i++) wounds.push(((v.getUint8(4 + (i >> 1)) >> (i & 1 ? 0 : 4)) & 15) / 15)
  const b: Beast = { phase: v.getUint8(0), move: v.getUint8(1), t: v.getUint16(2) / 100, wounds, gone: v.getUint8(8), seed: makeBeast(id).seed, mind: {} }
  const [x, y, z] = [9, 11, 13].map((o) => v.getInt16(o) / 10)
  if (x || y || z) b.to = { x: at.x + x, y: at.y + y, z: at.z + z }
  if (text.length > 20) b.aim = text.slice(20)
  return b
}

/** One tick in n, at a time of its own. Never from the seed itself: `roll` moves
 * that on by an odd step, and on every tick it would stay out of step for good. */
export function every(b: Beast, tick: number, n: number) {
  return (tick + (b.mind.beat ??= b.seed % 5040)) % n === 0
}
