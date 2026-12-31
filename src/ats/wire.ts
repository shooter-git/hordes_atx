// Compact forms for playing together: one command per simulation tick, and the
// infected near a player as a table of fixed-size records (base64), so a
// snapshot of a few hundred of them fits the app's 16 KB a message.
import { packBeast, unpackBeast } from '../creatures/beast'
import type { Command, Kind, Zombie } from '../sim'

export const kinds: Kind[] = ['shambler', 'runner', 'crawler', 'heavy', 'gorger', 'howler', 'spire', 'brood', 'drowned']
const flags = ['fire', 'aim', 'sprint', 'jump', 'reload', 'use', 'brake', 'assist', 'descend', 'power', 'hold', 'shove', 'horn'] as const
// Pressed once, not held: a repeated command must not press them again.
const edges = ['jump', 'reload', 'use', 'shove'] as const
// How the lamp and the goggles should be: a number from 1 in the three bits above the flags.
const heads = ['lit', 'out', 'down', 'up'] as const

export type Packed = (number | null)[]
const round = (v: number | undefined, k: number) => (v === undefined ? null : Math.round(v * k) / k)

export function packCommand(c: Command): Packed {
  let bits = 0
  flags.forEach((k, i) => {
    if (c[k]) bits |= 1 << i
  })
  if (c.head) bits |= (heads.indexOf(c.head) + 1) << flags.length
  return [
    round(c.forward, 100),
    round(c.right, 100),
    round(c.yaw, 1e4),
    round(c.pitch, 1e4),
    bits,
    c.cycle ?? null,
    c.slot ?? null,
    c.arm ?? null,
  ]
}

export function unpackCommand([forward, right, yaw, pitch, bits, cycle, slot, arm]: Packed): Command {
  const c: Command = {}
  if (forward !== null && forward !== undefined) c.forward = forward
  if (right !== null && right !== undefined) c.right = right
  if (yaw !== null && yaw !== undefined) c.yaw = yaw
  if (pitch !== null && pitch !== undefined) c.pitch = pitch
  flags.forEach((k, i) => {
    if ((bits ?? 0) & (1 << i)) c[k] = true
  })
  const head = heads[(((bits ?? 0) >> flags.length) & 7) - 1]
  if (head) c.head = head
  if (cycle !== null && cycle !== undefined) c.cycle = cycle
  if (slot !== null && slot !== undefined) c.slot = slot
  if (arm !== null && arm !== undefined) c.arm = arm
  return c
}

/** The same command held on: movement, aim and triggers stay, presses don't repeat. */
export function held(c: Command): Command {
  const next = { ...c }
  for (const k of edges) delete next[k]
  delete next.cycle
  delete next.slot
  delete next.arm
  delete next.head
  return next
}

// One record: id, position, heading, hit points, kind, and the timers the
// crowd's animation reads. Rarer fields travel beside the table (extras).
const size = 32
const turn = Math.PI * 2
const byte = (v: number, k: number) => Math.max(0, Math.min(255, Math.round((v || 0) * k)))
const angle = (a: number) => (((a % turn) + turn) % turn) / turn
export const serial = (id: string) => Number(id.slice(1)) >>> 0

export type Record = Pick<
  Zombie,
  'x' | 'y' | 'z' | 'yaw' | 'hp' | 'kind' | 'dead' | 'speed' | 'attack' | 'climb' | 'alert' | 'hit' | 'phase' | 'look' | 'roused' | 'knelt'
> & { id: string }

export function packZombies(list: readonly Zombie[]): string {
  const view = new DataView(new ArrayBuffer(list.length * size))
  list.forEach((m, i) => {
    const o = i * size
    view.setUint32(o, serial(m.id), true)
    view.setFloat32(o + 4, m.x, true)
    view.setFloat32(o + 8, m.y, true)
    view.setFloat32(o + 12, m.z, true)
    view.setUint16(o + 16, Math.round(angle(m.yaw) * 65535), true)
    view.setInt16(o + 18, Math.max(-32768, Math.min(32767, Math.round(m.hp))), true)
    view.setUint8(o + 20, Math.max(0, kinds.indexOf(m.kind)))
    view.setUint16(o + 22, Math.min(65535, Math.round((m.dead || 0) * 10)), true)
    view.setUint8(o + 24, byte(Math.abs(m.speed), 20))
    view.setUint8(o + 25, byte(m.attack, 200))
    view.setUint8(o + 26, byte(m.climb, 60))
    view.setUint8(o + 27, byte(m.alert, 8))
    view.setUint8(o + 28, byte(m.hit, 1000))
    view.setUint8(o + 29, Math.round(angle(m.phase || 0) * 255))
    view.setUint8(o + 30, m.look === undefined ? 0 : m.look + 1)
    // Whether it has noticed someone, and been on its knee: whoever carries the
    // run on goes by these.
    view.setUint8(o + 31, (m.roused ? 1 : 0) | (m.knelt ? 2 : 0))
  })
  return base64(new Uint8Array(view.buffer))
}

export function unpackZombies(text: string): Record[] {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
  const view = new DataView(bytes.buffer)
  const out: Record[] = []
  for (let o = 0; o + size <= bytes.length; o += size)
    out.push({
      id: 'e' + view.getUint32(o, true),
      x: view.getFloat32(o + 4, true),
      y: view.getFloat32(o + 8, true),
      z: view.getFloat32(o + 12, true),
      yaw: (view.getUint16(o + 16, true) / 65535) * turn,
      hp: view.getInt16(o + 18, true),
      kind: kinds[view.getUint8(o + 20)] ?? 'shambler',
      dead: view.getUint16(o + 22, true) / 10,
      speed: view.getUint8(o + 24) / 20,
      attack: view.getUint8(o + 25) / 200,
      climb: view.getUint8(o + 26) / 60,
      alert: view.getUint8(o + 27) / 8,
      hit: view.getUint8(o + 28) / 1000,
      phase: (view.getUint8(o + 29) / 255) * turn,
      ...(view.getUint8(o + 30) ? { look: view.getUint8(o + 30) - 1 } : {}),
      ...(view.getUint8(o + 31) & 1 ? { roused: true } : {}),
      ...(view.getUint8(o + 31) & 2 ? { knelt: true } : {}),
    })
  return out
}

// Of one far off only what and where it is, and whether it is up: id, place from
// the middle in steps of 2 cm, height in decimetres, and kind.
const brief = 10
export type Far = Pick<Zombie, 'x' | 'y' | 'z' | 'kind'> & { id: string; up: boolean }
export function packFar(list: readonly Zombie[], { x, z }: { x: number; z: number }): string {
  const view = new DataView(new ArrayBuffer(list.length * brief))
  list.forEach((m, i) => {
    const o = i * brief,
      n = serial(m.id)
    view.setUint16(o, n & 0xffff, true)
    view.setUint8(o + 2, (n >> 16) & 0xff)
    view.setUint8(o + 3, Math.max(0, kinds.indexOf(m.kind)) * 2 + +(m.hp > 0))
    view.setInt16(o + 4, Math.round((m.x - x) * 50), true)
    view.setInt16(o + 6, Math.round((m.z - z) * 50), true)
    view.setInt16(o + 8, Math.round(m.y * 10), true)
  })
  return base64(new Uint8Array(view.buffer))
}
export function unpackFar(text: string, { x, z }: { x: number; z: number }): Far[] {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0)),
    view = new DataView(bytes.buffer),
    out: Far[] = []
  for (let o = 0; o + brief <= bytes.length; o += brief)
    out.push({
      id: 'e' + (view.getUint16(o, true) + view.getUint8(o + 2) * 0x10000),
      kind: kinds[view.getUint8(o + 3) >> 1] ?? 'shambler',
      up: !!(view.getUint8(o + 3) & 1),
      x: x + view.getInt16(o + 4, true) / 50,
      z: z + view.getInt16(o + 6, true) / 50,
      y: view.getInt16(o + 8, true) / 10,
    })
  return out
}

/** Base64 of a byte array (the app's messages are JSON). */
export function base64(bytes: Uint8Array) {
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}

// Fields a few of the infected carry (in a room, on a roof, eating, giving
// birth, burning, reeling), sent by id beside the table.
export const extraKeys = [
  'inside',
  'roof',
  'meal',
  'birth',
  'reaction',
  'burn',
  'burner',
  'mass',
  'flesh',
  'wall',
  'shout',
  'mother',
  'rank',
  'jumpFloor',
  'trek',
  'pile',
  'fell',
  'reel',
  'act',
] as const
// A creature's move and wounds go with them, as twenty-odd characters.
export type Extra = Partial<Pick<Zombie, (typeof extraKeys)[number]>> & { beast?: string }
export function extraOf(m: Zombie): Extra | undefined {
  let extra: { [k: string]: unknown } | undefined
  for (const k of extraKeys) {
    const v = m[k]
    if (v === undefined || v === '' || v === null) continue
    // Once it lies still, how it was thrown is of no more use to anyone.
    if (k === 'fell' && m.dead > 1.5) continue
    ;(extra ??= {})[k] = v
  }
  if (m.beast) (extra ??= {}).beast = packBeast(m.beast, m)
  return extra as Extra | undefined
}

/** Puts a creature's state onto this copy's body. */
export function takeBeast(m: Zombie, at: Record, text: string | undefined) {
  if (text) m.beast = unpackBeast(text, at, m.id)
  else delete m.beast
}
