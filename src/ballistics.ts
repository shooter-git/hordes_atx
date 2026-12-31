import { fixtureId, placeFurniture, type Fixture } from './furniture'
import type { World } from './world'

type P = { x: number; y: number; z: number }
export const gravity = 9.81

// Hand-thrown stock: the catalog range is its reach on flat ground at 45°.
export const throwSpeed = (range: number) => Math.sqrt(gravity * range)

// One tick of flight. Air drag slows a round along its path in proportion to
// the square of its speed, so over d metres its speed falls to e^(-drag*d) of
// what it was. Along a straight path that leaves 1/(1+x) of the speed after
// the tick and covers ln(1+x)/x of the drag-free distance, for x = drag*speed*dt.
// Gravity then pulls it down. Thrown stock has no drag, so it keeps the arc
// `lob` solves for.
export function advance(a: P, v: P, drag: number, dt: number): { end: P; v: P } {
  const x = drag * Math.hypot(v.x, v.y, v.z) * dt
  const reach = x > 1e-9 ? Math.log1p(x) / x : 1,
    keep = 1 / (1 + x)
  return {
    end: { x: a.x + v.x * dt * reach, y: a.y + v.y * dt * reach - 0.5 * gravity * dt * dt, z: a.z + v.z * dt * reach },
    v: { x: v.x * keep, y: v.y * keep - gravity * dt, z: v.z * keep },
  }
}

// Launch velocity that carries a throw from `from` onto `to`. A near mark
// gets an easy lob above the line of sight; a far one the arc the arm can
// still reach; one out of reach gets the longest throw toward it.
export function lob(from: P, to: P, top: number, yaw: number, pitch: number): P {
  const dx = to.x - from.x,
    dz = to.z - from.z,
    D = Math.hypot(dx, dz),
    H = to.y - from.y
  const ux = D > 1e-3 ? dx / D : Math.sin(yaw),
    uz = D > 1e-3 ? dz / D : -Math.cos(yaw)
  const need = (a: number) => {
    const c = Math.cos(a),
      k = D * Math.tan(a) - H
    return k > 0 ? Math.sqrt((gravity * D * D) / (2 * c * c * k)) : Infinity
  }
  let angle = Math.min(1.25, Math.atan2(H, D) + 0.45),
    speed = need(angle)
  if (speed > top) {
    const v2 = top * top,
      disc = v2 * v2 - gravity * (gravity * D * D + 2 * H * v2)
    if (disc >= 0 && D > 0.05) {
      const low = Math.atan((v2 - Math.sqrt(disc)) / (gravity * D)),
        high = Math.atan((v2 + Math.sqrt(disc)) / (gravity * D))
      angle = angle < low ? low : high
    } else angle = Math.max(Math.PI / 4, pitch)
    speed = top
  }
  speed = Math.max(1.5, speed)
  const flat = Math.cos(angle) * speed
  return { x: ux * flat, y: Math.sin(angle) * speed, z: uz * flat }
}

// Turns the launch v up, at the same speed, by what the round will have dropped
// `far` metres on, so that it passes through the point it was aimed at there.
export function holdOver(v: P, far: number, drag: number) {
  const speed = Math.hypot(v.x, v.y, v.z)
  if (far < 1) return
  const t = (Math.exp(drag * far) - 1) / (drag * speed)
  v.y += (gravity * t * t * speed) / (2 * far)
  const k = speed / Math.hypot(v.x, v.y, v.z)
  v.x *= k
  v.y *= k
  v.z *= k
}

// First fraction t of a→b inside an upright cylinder, or undefined.
export function cylinderHit(a: P, b: P, cx: number, cz: number, r: number, y0: number, y1: number) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    fx = a.x - cx,
    fz = a.z - cz
  const A = dx * dx + dz * dz,
    B = 2 * (fx * dx + fz * dz),
    C = fx * fx + fz * fz - r * r
  let t0 = 0,
    t1 = 1
  if (A < 1e-12) {
    if (C > 0) return
  } else {
    const disc = B * B - 4 * A * C
    if (disc < 0) return
    const q = Math.sqrt(disc)
    t0 = Math.max(0, (-B - q) / (2 * A))
    t1 = Math.min(1, (-B + q) / (2 * A))
    if (t0 > t1) return
  }
  const dy = b.y - a.y
  if (Math.abs(dy) < 1e-9) return a.y < y0 || a.y > y1 ? undefined : t0
  const s0 = (y0 - a.y) / dy,
    s1 = (y1 - a.y) / dy
  const lo = Math.max(t0, Math.min(s0, s1)),
    hi = Math.min(t1, Math.max(s0, s1))
  return lo <= hi ? lo : undefined
}

// First fraction t of a→b inside a box standing on (cx,cy,cz). The plan
// axes u and v are unit vectors; the extents are measured along them.
export function boxHit(
  a: P, b: P, cx: number, cy: number, cz: number,
  ux: number, uz: number, vx: number, vz: number,
  u0: number, u1: number, v0: number, v1: number, h0: number, h1: number
) {
  const ax = a.x - cx, az = a.z - cz, bx = b.x - cx, bz = b.z - cz
  const pu = ax * ux + az * uz, pv = ax * vx + az * vz
  const slabs: [number, number, number, number][] = [
    [pu, bx * ux + bz * uz - pu, u0, u1],
    [pv, bx * vx + bz * vz - pv, v0, v1],
    [a.y - cy, b.y - a.y, h0, h1],
  ]
  let lo = 0, hi = 1
  for (const [p, d, min, max] of slabs) {
    if (Math.abs(d) < 1e-12) {
      if (p < min || p > max) return
      continue
    }
    const s0 = (min - p) / d, s1 = (max - p) / d
    lo = Math.max(lo, Math.min(s0, s1))
    hi = Math.min(hi, Math.max(s0, s1))
    if (lo > hi) return
  }
  return lo
}

// Street fixtures that can be shot, blasted or run down. Lamps stay: their
// light pools are baked into the ground and would outlive the post.
export type Breakable = P & {
  id: string
  kind: Fixture['kind']
  ux: number; uz: number; vx: number; vz: number
  hu: number; hv: number; h: number
}
export const durability: Partial<Record<Fixture['kind'], number>> = { bench: 220, bin: 60, rack: 140, stop: 80, shelter: 260 }

export function breakables(w: World, ground: (x: number, z: number) => number): Breakable[] {
  const sink = { fixtures: [] as Fixture[], trees: [] }
  placeFurniture(w, () => sink)
  const out: Breakable[] = []
  for (const f of sink.fixtures) {
    if (!durability[f.kind]) continue
    const [x, z, a = 0, , back, seats = 3, depth = 1.6] = f.row
    // fixture() places local (u,v) at (x + c·u − s·v, z + s·u + c·v).
    const c = Math.cos(a), s = Math.sin(a)
    const [hu, hv, h] =
      f.kind === 'bench' ? [Math.min(2.12, 0.62 * seats + 0.13) / 2, 0.3, back ? 0.95 : 0.5]
      : f.kind === 'bin' ? [0.3, 0.3, 1]
      : f.kind === 'rack' ? [0.37, 0.07, 0.82]
      : f.kind === 'stop' ? [0.23, 0.1, 3]
      : [1.6, (f.kind === 'shelter' ? f.row[3] || depth : depth) / 2 + 0.2, 2.6]
    out.push({ id: fixtureId(f), kind: f.kind, x, y: ground(x, z), z, ux: c, uz: s, vx: -s, vz: c, hu, hv, h })
  }
  return out
}
