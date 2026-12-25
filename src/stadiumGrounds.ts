import { ShapeUtils, Vector2 } from 'three'
import type { Point } from './world'
import type { Ground } from './lavacaDetails'
import { hash, type Batch, type V } from './mesh'
import { wall } from './frontage'
import { lettering } from './rioLetters'
import { drape } from './eastAvenueGround'
import { inBed, pitch } from './creekBeds'
import { corners } from './sportsPlan'
import { flagpole } from './flags'
import { inside } from './siteFrame'
import { facing, tint } from './uptownKit'
import type { Planting } from './trees'
import { aprons, areas, bars, booths, bronzes, gems, globes, islands, masts, plantBeds, strips, type Paving } from './groundsPlan'

// Paving, beds, islands, lamps, flags and bronzes round Memorial Stadium.
type Work = (g: Batch, ground: Ground, near: boolean, bare: Ground) => void
type File = (x: number, z: number, work: Work) => void
type Lay = (g: Batch, ground: Ground, near: boolean, ring: Point[], kind: string, more?: number) => void

const size = 240
const cell = (n: number) => Math.floor(n / size)
const middle = (p: Point[]): Point => [p.reduce((s, a) => s + a[0], 0) / p.length, p.reduce((s, a) => s + a[1], 0) / p.length]
const roll = (k: string) => {
  const h = Math.imul(hash(k) ^ (hash(k) >>> 15), 0x2c1b3c6d)
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32
}

/** Tones, height above the ground, and the size of the slabs. */
const looks: Record<Paving | 'track' | 'brick' | 'apron', [number[], number, number]> = {
  tar: [[0xededef], 0.05, 0],
  apron: [[0x9d988c, 0x969185, 0xa39e92], 0.07, 1],
  slab: [[0xb4aea1, 0xaca698, 0xbbb5a7], 0.078, 1],
  stone: [[0xb5a893, 0xaea18c, 0xbbae99], 0.082, 1],
  drive: [[0xb9b9b5, 0xb2b2ae], 0.086, 0.8],
  paver: [[0xbebcb4, 0xb7b5ad, 0xc4c2ba], 0.09, 2.6],
  track: [[0xa5614a, 0x9d5b45, 0xac674f], 0.096, 0.8],
  brick: [[0x8a5442, 0x824e3d], 0.1, 3],
}
/** One convex or crooked outline over the ground, in the sidewalks' or the lots' own material. */
function sheet(g: Batch, ground: Ground, ring: Point[], kind: keyof typeof looks) {
  const [tones, lift, slabs] = looks[kind],
    seen = new Map<string, number>()
  const put = ([x, z]: Point) => {
    const k = x.toFixed(2) + ',' + z.toFixed(2)
    let i = seen.get(k)
    if (i === undefined) {
      seen.set(k, (i = g.pos.length / 3))
      const tone = tones[Math.abs(Math.round(x / 9) * 7 + Math.round(z / 9) * 13) % tones.length]
      if (slabs) g.vertex(x, ground(x, z) + lift, z, tone, x * 0.72 * slabs, z * 0.53 * slabs)
      else g.vertex(x, ground(x, z) + lift, z, tone, x / 6, z / 6)
    }
    return i
  }
  const p = ring.map(([x, z]) => new Vector2(x, z))
  for (const t of ShapeUtils.triangulateShape(p, [])) {
    const [a, b, c] = t.map((i) => ring[i]),
      turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    if (Math.abs(turn) < 1e-6) continue
    for (const q of drape(turn < 0 ? [a, b, c] : [a, c, b], 10))
      for (const r of inBed(...middle(q)) ? drape(q, pitch) : [q]) {
        const k = r.map(put)
        for (let n = 2; n < k.length; n++) if (k[0] !== k[n - 1] && k[n - 1] !== k[n] && k[n] !== k[0]) g.idx.push(k[0], k[n - 1], k[n])
      }
  }
}
/** The pieces of a band along a line, each cut square to its bends. */
function band(p: Point[], wide: number): Point[][] {
  const side = (i: number, s: number): Point => {
    const a = p[Math.max(0, i - 1)],
      b = p[Math.min(p.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [p[i][0] - ((b[1] - a[1]) / l) * s, p[i][1] + ((b[0] - a[0]) / l) * s]
  }
  return p.slice(1).map((_, i) => [side(i, -wide / 2), side(i + 1, -wide / 2), side(i + 1, wide / 2), side(i, wide / 2)])
}

/** The paving of one cell of 240 metres, where the streets are drawn in full. */
export function groundsPaving(x: number, z: number, walk: Batch, lots: Batch, ground: Ground) {
  const here = (p: Point[]) => {
    const [a, b] = middle(p)
    return cell(a) === cell(x) && cell(b) === cell(z)
  }
  for (const { kind, p } of areas) if (here(p)) sheet(kind === 'tar' ? lots : walk, ground, p, kind)
  for (const p of aprons) if (here(p)) sheet(walk, ground, p, 'apron')
  for (const { kind, wide, p } of strips) if (kind !== 'yellow') for (const q of band(p, wide)) if (here(q)) sheet(walk, ground, q, kind as 'track')
}

/** The shrubs in the beds and on the islands. */
export function groundsPlanting(x: number, z: number, planting: Planting, ground: Ground) {
  const sow = (p: Point[], thick: number, tall: number, up: number, edge: number, name: string) => {
    const [m, n] = middle(p)
    if (Math.abs(m - x) > size || Math.abs(n - z) > size) return
    const step = 0.95 / Math.sqrt(thick),
      xs = p.map((a) => a[0]),
      zs = p.map((a) => a[1])
    for (let a = Math.min(...xs), i = 0; a < Math.max(...xs); a += step, i++)
      for (let b = Math.min(...zs), j = 0; b < Math.max(...zs); b += step, j++) {
        const id = `${name}/${i}/${j}`,
          u = a + roll(id + 'u') * step * 0.8,
          v = b + roll(id + 'v') * step * 0.8
        if (cell(u) !== cell(x) || cell(v) !== cell(z) || roll(id) < 0.12) continue
        if (!inside(u, v, p) || p.some((q, k) => gap([u, v], q, p[(k + 1) % p.length]) < edge)) continue
        const r = 0.34 + 0.24 * roll(id + 'r')
        planting.shrub([u, ground(u, v) + up, v], r, tall * (0.65 + 0.6 * roll(id + 'h')))
      }
  }
  plantBeds.forEach((b, i) => sow(b.p, b.thick, b.tall, b.kerb - 0.06, 0.4, `bed${i}`))
  islands.forEach((p, i) => sow(p, 0.22, 0.6, 0.18, 0.7, `isle${i}`))
}
const gap = ([x, z]: Point, a: Point, b: Point) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)))
  return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz)
}

const lime = 0xc4bba6,
  dark = 0x7c4434,
  yellow = 0xc9a227,
  bronze = 0x4d3b29
/** A raised outline: its kerb, its level rim and what lies inside. */
function raised(g: Batch, ground: Ground, near: boolean, lay: Lay, p: Point[], high: number, rim: number, kerb: number, inner: string) {
  const r = facing(p)
  const y = ([x, z]: Point) => ground(x, z)
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.ceil(l / 6))
    for (let k = 0; k < n; k++) {
      const [s, e] = [k, k + 1].map((v): Point => [a[0] + ((b[0] - a[0]) * v) / n, a[1] + ((b[1] - a[1]) * v) / n])
      const f = wall(g, s, e, 0),
        [ys, ye] = [y(s), y(e)]
      const at = (t: number, h: number, d: number): V => {
        const q = f.at(t, 0, d)
        return [q[0], (t ? ye : ys) + h, q[2]]
      }
      g.quad(at(0, -0.15, 0), at(f.length, -0.15, 0), at(f.length, high, 0), at(0, high, 0), kerb)
      if (near) g.quad(at(0, high, 0), at(f.length, high, 0), at(f.length, high, -rim), at(0, high, -rim), tint(kerb, 1.08))
    }
  })
  lay(g, ground, near, p, inner, high - 0.14 - (near ? 0 : 0.16))
}

/** A round limb that thins towards its end. */
function limb(g: Batch, a: V, b: V, r: number, R = r, c = bronze) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    l = Math.hypot(...d),
    [x, y, z] = d.map((v) => v / l),
    s = Math.abs(y) > 0.9 ? [1, 0, 0] : [0, 1, 0],
    u = [y * s[2] - z * s[1], z * s[0] - x * s[2], x * s[1] - y * s[0]],
    m = Math.hypot(...u),
    p = u.map((v) => v / m),
    q = [y * p[2] - z * p[1], z * p[0] - x * p[2], x * p[1] - y * p[0]],
    on = (o: V, w: number, k: number): V => {
      const [cos, sin] = [Math.cos((k * Math.PI) / 3) * w, Math.sin((k * Math.PI) / 3) * w]
      return [o[0] + p[0] * cos + q[0] * sin, o[1] + p[1] * cos + q[1] * sin, o[2] + p[2] * cos + q[2] * sin]
    }
  for (let k = 0; k < 6; k++) g.quad(on(a, r, k), on(a, r, k + 1), on(b, R, k + 1), on(b, R, k), c)
}
type Joint = [number, number, number]
/** Hips, chest, head; then each arm and leg by its joints. Metres: to the right, up, ahead. */
const poses: Record<(typeof bronzes)[number]['pose'], { spine: Joint[]; arms: Joint[][]; legs: Joint[][] }> = {
  soldier: {
    spine: [[0, 0.98, 0], [0, 1.44, 0.1], [0, 1.72, 0.16]],
    arms: [[[0.24, 1.44, 0.08], [0.44, 1.62, 0.16], [0.42, 1.94, 0.28]], [[-0.24, 1.42, 0.1], [-0.36, 1.14, 0.12], [-0.22, 1.02, 0.4]]],
    legs: [[[0.1, 0.95, 0], [0.13, 0.52, -0.16], [0.13, 0.08, -0.46], [0.13, 0.05, -0.3]], [[-0.1, 0.95, 0], [-0.13, 0.56, 0.3], [-0.13, 0.08, 0.34], [-0.13, 0.05, 0.54]]],
  },
  runner: {
    spine: [[0, 0.95, 0], [0, 1.36, 0.24], [0.02, 1.62, 0.42]],
    arms: [[[0.26, 1.36, 0.22], [0.42, 1.08, 0.08], [0.2, 1.06, 0.36]], [[-0.26, 1.36, 0.24], [-0.5, 1.22, 0.44], [-0.46, 1.4, 0.72]]],
    legs: [[[0.11, 0.94, 0], [0.14, 0.78, 0.44], [0.14, 0.42, 0.26], [0.14, 0.34, 0.42]], [[-0.11, 0.94, 0], [-0.14, 0.5, -0.12], [-0.14, 0.1, -0.44], [-0.14, 0.04, -0.26]]],
  },
  standing: {
    spine: [[0, 0.98, 0], [0, 1.46, 0.02], [0, 1.73, 0.04]],
    arms: [[[0.27, 1.46, 0.02], [0.38, 1.16, 0], [0.26, 1.02, 0.2]], [[-0.27, 1.46, 0.02], [-0.36, 1.18, -0.02], [-0.34, 0.92, 0.08]]],
    legs: [[[0.12, 0.95, 0], [0.15, 0.52, 0.03], [0.16, 0.08, -0.02], [0.17, 0.05, 0.2]], [[-0.12, 0.95, 0], [-0.16, 0.52, 0.03], [-0.19, 0.08, -0.02], [-0.22, 0.05, 0.19]]],
  },
}
function figure(g: Batch, x: number, y: number, z: number, turn: number, pose: keyof typeof poses) {
  const k = 1.32,
    [c, s] = [Math.cos(turn), Math.sin(turn)],
    at = ([a, h, d]: Joint): V => [x + (a * c + d * s) * k, y + h * k, z + (a * s - d * c) * k],
    { spine, arms, legs } = poses[pose],
    [hips, chest, head] = spine.map(at)
  limb(g, hips, chest, 0.17 * k, 0.23 * k)
  limb(g, chest, at([spine[1][0], spine[1][1] + 0.12, spine[1][2] + 0.03]), 0.23 * k, 0.08 * k)
  limb(g, at([0, spine[0][1] - 0.18, spine[0][2]]), hips, 0.2 * k, 0.17 * k)
  g.oval(bronze, ...head, 0.12 * k, 0.15 * k, 0.12 * k)
  // A brim for the soldier, a helmet for a player on the run.
  if (pose === 'soldier') g.cyl(tint(bronze, 1.1), head[0], head[1] + 0.09 * k, head[2], 0.2 * k, 0.05 * k, 0, 0, 10)
  if (pose === 'runner') g.oval(tint(bronze, 1.1), head[0], head[1] + 0.03, head[2], 0.16 * k, 0.17 * k, 0.16 * k)
  for (const [a, b, h] of arms) {
    limb(g, at(a), at(b), 0.075 * k, 0.06 * k)
    limb(g, at(b), at(h), 0.06 * k, 0.045 * k)
  }
  for (const [a, b, h, t] of legs) {
    limb(g, at(a), at(b), 0.11 * k, 0.075 * k)
    limb(g, at(b), at(h), 0.075 * k, 0.05 * k)
    limb(g, at(h), at(t), 0.05 * k, 0.045 * k)
  }
  if (pose === 'soldier') limb(g, at([-0.3, 0.78, -0.28]), at([-0.12, 1.28, 1.02]), 0.04, 0.025)
  else {
    const [a, h, d] = arms[0][2]
    g.oval(tint(bronze, 1.15), ...at([a, h + 0.05, d]), 0.13 * k, 0.12 * k, 0.17 * k)
  }
}

/** Slanting lines between the parked cars on both sides of San Jacinto: first, step and count, in metres. */
const stalls: [Point, Point, number][] = [
  [[597.5, -903.5], [2.17, 3], 24],
  [[588, -893.5], [2.17, 3], 15],
]

export function groundsWorks(file: File, lay: Lay) {
  // Far off the paving is plain; close by the streets' own materials take over.
  for (const { kind, p } of areas) file(...middle(p), (g, _, near, bare) => !near && lay(g, bare, near, p, kind === 'tar' ? 'tar' : 'slab', kind === 'tar' ? 0 : 0.01))
  for (const { kind, wide, p } of strips)
    for (const q of band(p, wide))
      file(...middle(q), (g, _, near, bare) => {
        if (kind === 'yellow' ? near : !near && kind === 'track') lay(g, bare, near, q, kind === 'yellow' ? 'yellow' : 'bike', 0.03)
      })
  for (const { p, kerb } of plantBeds) file(...middle(p), (g, _, near, bare) => raised(g, bare, near, lay, p, kerb, 0.2, lime, 'mulch'))
  for (const p of islands) file(...middle(p), (g, _, near, bare) => raised(g, bare, near, lay, p, 0.24, 0.16, yellow, 'slab'))
  for (const [x, z] of gems)
    file(x, z, (g, _, near, bare) => {
      if (!near) return
      const at = (a: number, b: number): V => [x + a, bare(x + a, z + b) + 0.092, z + b]
      g.quad(at(-0.34, 0), at(0, 0.34), at(0.34, 0), at(0, -0.34), dark)
    })
  for (const [x, z] of globes)
    file(x, z, (g, _, near, bare) => {
      const y = bare(x, z),
        c = 0x8a8170
      if (!near) return
      g.cyl(c, x, y + 0.35, z, 0.17, 0.7, 0, 0, 8)
      g.cyl(c, x, y + 1.9, z, 0.065, 3.8, 0, 0, 6)
      g.cyl(c, x, y + 3.75, z, 0.13, 0.14, 0, 0, 8)
      g.oval(0xe6e2d2, x, y + 4.02, z, 0.22, 0.27, 0.22)
    })
  masts.forEach(({ p, flag }, i) => file(...p, (g, _, near, bare) => (near || flag) && flagpole(g, near, p, bare(...p), flag ? 12.5 : 9.5, 0xb9bcbc, [0.98, -0.2], [0.2, 0.98], i, flag, 2.6)))
  for (const { p, turn, pose, name } of bronzes)
    file(...p, (g, _, near, bare) => {
      const y = bare(...p) - 0.2,
        high = 1.5,
        ring = facing(corners(...p, 0.62, 0.62, turn))
      ring.forEach((a, i) => {
        const f = wall(g, a, ring[(i + 1) % 4], 0)
        f.plate(0x5c5550, f.length / 2, y + high / 2, 0, f.length, high)
        if (!near) return
        f.box(0x6a625b, f.length / 2, y + 0.3, 0.06, f.length + 0.24, 0.3, 0.14)
        if (i % 2) lettering(f, name, f.length / 2, y + 0.95, 0.01, 0.105, 0xb79a5e, undefined, 0.9)
      })
      g.cap(ring, y + high, 0x6a625b)
      if (near) figure(g, p[0], y + high, p[1], turn, pose)
    })
  for (const [[x, z], [dx, dz], n] of stalls)
    for (let i = 0; i < n; i++)
      file(x + i * dx, z + i * dz, (g, _, near, bare) => {
        if (!near) return
        const [a, b] = [x + i * dx, z + i * dz],
          at = (s: number, t: number): V => [a + s - 0.18 * t, bare(a + s - 0.18 * t, b + t) + 0.125, b + t]
        for (const t of [0, 2.1]) g.quad(at(-0.05, t), at(-0.05, t + 2.1), at(0.05, t + 2.1), at(0.05, t), 0xc7c3af)
      })
  for (let i = 0; i < bars.length; i += 2) {
    const [a, b] = [bars[i], bars[i + 1]]
    file(...middle([a, b]), (g, _, near, bare) => {
      if (!near) return
      for (const q of band([a, middle([a, b]), b], 0.6)) g.quad(...(q.reverse().map(([x, z]) => [x, bare(x, z) + 0.112, z]) as [V, V, V, V]), 0xb9b7ae)
    })
  }
  // The booths' low roofs of dark red.
  for (const [x, z, l, w, turn] of booths)
    file(x, z, (g, _, near, bare) => {
      const y = bare(x, z) + 2.9,
        r = facing(corners(x, z, l + 0.35, w + 0.35, turn))
      g.cap([...r].reverse(), y, 0x6b655b)
      r.forEach((a, i) => {
        const b = r[(i + 1) % 4]
        g.quad([a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + 0.25, b[1]], [a[0], y + 0.25, a[1]], 0x6e2f27)
        g.quad([a[0], y + 0.25, a[1]], [b[0], y + 0.25, b[1]], [x, y + 1.15, z], [x, y + 1.15, z], 0x7a352b)
        if (!near) return
        const f = wall(g, ...([0, 1].map((k) => facing(corners(x, z, l, w, turn))[(i + k) % 4]) as [Point, Point]), 0)
        f.plate(0x232b30, f.length / 2, y - 1.35, 0.02, f.length * 0.62, 1)
        f.box(0xb9b2a2, f.length / 2, y - 1.95, 0.16, f.length * 0.7, 0.07, 0.34)
      })
    })
}
