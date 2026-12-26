import * as T from 'three'
import type { Building, Point } from './world'
import { within } from './city'
import { hash, random, type Batch } from './mesh'
import { tint } from './uptownKit'

// What stands on an ordinary Austin roof: a parapet with a metal coping, a
// pale patched membrane, packaged cooling units on curbs, a duct run, vents and
// an access hatch. Everything joins the block's painted batch, so a roof costs
// triangles but no draw call. Sizes and places are estimates.
// Only what can be seen: nothing here shows its underside, and a block has
// thousands of these.
const faces = (box: T.BoxGeometry, keep: number[]) => {
  const all = [...box.index!.array]
  box.setIndex(keep.flatMap((f) => all.slice(f * 6, f * 6 + 6)))
  // Batches copy vertices, so drop the ones no face uses.
  const flat = box.toNonIndexed()
  const seen = new Map<string, number>(),
    pos: number[] = [],
    index: number[] = []
  for (let i = 0; i < flat.attributes.position.count; i++) {
    const at = [0, 1, 2].map((k) => flat.attributes.position.getComponent(i, k)),
      key = [Math.floor(i / 6), ...at].join()
    if (!seen.has(key)) {
      seen.set(key, pos.length / 3)
      pos.push(...at)
    }
    index.push(seen.get(key)!)
  }
  return new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pos, 3)).setIndex(index)
}
export const lidded = faces(new T.BoxGeometry(), [0, 1, 2, 4, 5]),
  flat = faces(new T.BoxGeometry(), [2])
const louvres = faces(new T.BoxGeometry(), [4, 5])
const pipe = new T.CylinderGeometry(1, 1, 1, 6, 1, true),
  disc = new T.CircleGeometry(1, 8).rotateX(-Math.PI / 2)

export const parapet = { high: 0.62, thick: 0.28 }

const area = (p: Point[]) => {
  let sum = 0
  for (let i = 0; i < p.length; i++) {
    const [a, b] = p[i],
      [c, d] = p[(i + 1) % p.length]
    sum += a * d - c * b
  }
  return sum / 2
}

// Each corner moves in along its bisector. Very sharp corners are clamped so
// the inner edge can't cross the building.
export function inset(p: Point[], by: number): Point[] {
  const side = Math.sign(area(p)) || 1
  return p.map((b, i) => {
    const a = p[(i + p.length - 1) % p.length],
      c = p[(i + 1) % p.length]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      m = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1
    const n = [(-(b[1] - a[1]) / l) * side, ((b[0] - a[0]) / l) * side],
      o = [(-(c[1] - b[1]) / m) * side, ((c[0] - b[0]) / m) * side]
    const k = by / Math.max(0.35, 1 + n[0] * o[0] + n[1] * o[1])
    return [b[0] + (n[0] + o[0]) * k, b[1] + (n[1] + o[1]) * k] as Point
  })
}

export function rooftop(g: Batch, b: Building, top: number, wall: number, tone?: number) {
  const rng = random(hash(b.id) ^ 0x5f3a1)
  const p = b.p,
    ring = inset(p, parapet.thick),
    rim = top + parapet.high
  const metal = [0xb9b4a8, 0x8d8a83, 0x6d665e][Math.floor(rng() * 3)]
  for (let i = 0; i < p.length; i++) {
    const j = (i + 1) % p.length
    const [x, z] = p[i],
      [X, Z] = p[j],
      [u, v] = ring[i],
      [U, V] = ring[j]
    if (Math.hypot(X - x, Z - z) < 0.05) continue
    g.quad([x, top, z], [X, top, Z], [X, rim, Z], [x, rim, z], wall)
    g.quad([x, rim, z], [X, rim, Z], [U, rim, V], [u, rim, v], metal)
    // The inner face is flashed with the same membrane as the roof.
    g.quad([U, top, V], [u, top, v], [u, rim, v], [U, rim, V], tone ?? 0xa39e93, 1, 1, 0.7)
  }

  // Line everything up with the longest wall.
  let long = 0,
    dx = 1,
    dz = 0
  for (let i = 0; i < p.length; i++) {
    const [x, z] = p[i],
      [X, Z] = p[(i + 1) % p.length],
      l = Math.hypot(X - x, Z - z)
    if (l > long) {
      long = l
      dx = (X - x) / l
      dz = (Z - z) / l
    }
  }
  const yaw = -Math.atan2(dz, dx)
  const xs = p.map((a) => a[0]),
    zs = p.map((a) => a[1])
  const west = Math.min(...xs),
    north = Math.min(...zs),
    wide = Math.max(...xs) - west,
    deep = Math.max(...zs) - north
  const taken: [number, number, number][] = []
  // A clear spot for something w by d, with a walkway kept round the edge.
  const spot = (w: number, d: number) => {
    const r = Math.hypot(w, d) / 2
    for (let k = 0; k < 9; k++) {
      const x = west + rng() * wide,
        z = north + rng() * deep
      if (taken.some(([a, c, q]) => Math.hypot(a - x, c - z) < q + r + 0.7)) continue
      let clear = true
      for (let e = 0; e < 8 && clear; e++)
        clear = within(x + Math.cos(e * 0.785) * (r + 1.1), z + Math.sin(e * 0.785) * (r + 1.1), p)
      if (!clear) continue
      taken.push([x, z, r])
      return [x, z] as const
    }
  }
  const put = (c: number, [x, z]: readonly [number, number], a: number, y: number, d: number, w: number, h: number, l: number, part: T.BufferGeometry = lidded) =>
    g.add(part, c, x + dx * a - dz * d, top + y, z + dz * a + dx * d, w, h, l, 0, yaw)

  const size = Math.abs(area(p))
  // Patches in the membrane, a finger above it.
  for (let i = 0; i < Math.min(5, size / 180); i++) {
    const w = 1.5 + rng() * 5,
      d = 1.2 + rng() * 2.6,
      at = spot(w, d)
    if (!at) continue
    taken.pop()
    const pale = rng() < 0.5
    put(tone === undefined ? (pale ? 0xaaa598 : 0x6f6b64) : tint(tone, pale ? 1.1 : 0.84), at, 0, 0.012, 0, w, 0.02, d, flat)
  }
  const units = Math.min(6, Math.round(size / 210))
  for (let i = 0; i < units; i++) {
    const w = 2.1 + rng() * 1.5,
      h = 1.1 + rng() * 0.5,
      at = spot(w + 2.4, 1.7)
    if (!at) continue
    const skin = rng() < 0.7 ? 0xb3b1a6 : 0x9a9c97
    put(0x57544e, at, 0, 0.14, 0, w + 0.12, 0.28, 1.62)
    put(skin, at, 0, 0.28 + h / 2, 0, w, h, 1.5)
    put(0x4b4d4b, at, -w * 0.22, 0.28 + h * 0.55, 0, w * 0.42, h * 0.6, 1.53, louvres)
    const [x, z] = at
    for (const s of w > 2.8 ? [-0.27, 0.27] : [0])
      g.add(disc, 0x343634, x + dx * w * s, top + 0.33 + h, z + dz * w * s, 0.44, 1, 0.44)
    // Supply duct down to the deck, and a gas or power line on blocks.
    put(0xa7a8a2, at, w / 2 + 0.5, 0.62, 0, 1, 0.44, 0.62)
    put(0xa7a8a2, at, w / 2 + 0.86, 0.3, 0, 0.44, 0.6, 0.62)
  }
  for (let i = 0; i < Math.min(5, 1 + size / 240); i++) {
    const at = spot(0.5, 0.5)
    if (!at) continue
    const tall = 0.35 + rng() * 0.5
    const thick = 0.07 + rng() * 0.09
    g.add(pipe, 0x7d7c76, at[0], top + tall / 2, at[1], thick, tall, thick)
    if (i % 2) g.add(pipe, 0x93938c, at[0], top + tall + 0.06, at[1], 0.23, 0.16, 0.23)
    g.add(disc, i % 2 ? 0x93938c : 0x3a3a37, at[0], top + tall + (i % 2) * 0.14, at[1], i % 2 ? 0.23 : thick, 1, i % 2 ? 0.23 : thick)
  }
  if (size > 160) {
    const at = spot(1.2, 1.2)
    if (at) {
      put(0x7c7a73, at, 0, 0.2, 0, 1.05, 0.4, 0.95)
      put(0x9d9c95, at, 0, 0.43, 0, 1.15, 0.07, 1.05)
    }
  }
}
