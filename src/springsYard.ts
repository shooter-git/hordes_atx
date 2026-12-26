import { wall, type Face } from './frontage'
import { shade, type Batch, type V } from './mesh'
import { lettering } from './rioLetters'
import { landHere, shapeAt } from './springsGround'
import { table } from './springsHouse'
import { block, boulder, dice, face, flight, legend, level, lying, tube, tubes } from './springsKit'
import {
  bareFrame, cliffEdge, eliza, fences, kerb, lawnStairs, masts, northEdge, oval, playPosts, poolStairs, ribbon, sheds, shelter, shelterPosts, southEdge, spill, stands, stream, train,
  trainTurn, waterline,
} from './springsPlan'
import type { Planting } from './trees'
import type { Point } from './world'

// Draws what stands round Barton Springs Pool, and the playground, the train
// and the boat rental beside it. Places are read from the City's aerial of
// 2025, shapes from photographs (docs/barton-springs.md).

type Ground = (x: number, z: number) => number
const iron = 0x20252a,
  chrome = 0xb9bfc1,
  white = 0xdadad4,
  lime = 0xb3a78f
/** The floor of the walks, or the lawn. */
const foot = (x: number, z: number) => shapeAt(x, z)?.floor?.y(x, z) ?? landHere(x, z)
/** Even steps along a line: place, and the unit vector to its left as seen on a map with north up. */
function* steps(p: Point[], pitch: number, start = pitch / 2): Generator<{ x: number; z: number; u: number; v: number; s: number }> {
  let s = start,
    done = 0
  for (let i = 1; i < p.length; i++) {
    const [a, b] = [p[i - 1], p[i]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (; s < done + l; s += pitch) {
      const t = (s - done) / l
      yield { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, u: (b[0] - a[0]) / l, v: (b[1] - a[1]) / l, s }
    }
    done += l
  }
}

/** Everything big enough to be seen across the park. */
export function yardFar(g: Batch, l: Batch) {
  for (const o of sheds) {
    const y = Math.min(...o.p.map(([x, z]) => landHere(x, z))) - 0.3,
      stone = o.look === 'kiosk',
      c = { grill: 0xbdb6a6, hut: 0xa59a86, kiosk: lime, depot: 0xb9c0c2, boats: 0x7a5a3c }[o.look],
      [m, n] = [o.p.reduce((s, q) => s + q[0], 0) / o.p.length, o.p.reduce((s, q) => s + q[1], 0) / o.p.length],
      reach = { grill: 0.7, hut: 0.5, kiosk: 0.55, depot: 1.1, boats: 0.8 }[o.look],
      eave = o.p.map(([x, z]): Point => { const d = Math.hypot(x - m, z - n); return [x + ((x - m) / d) * reach * 1.4, z + ((z - n) / d) * reach * 1.4] })
    block(g, o.p, y, o.h - 0.2, c, stone ? 'stone' : o.look === 'grill' ? 'tile' : 'plain')
    block(g, eave, o.h - 0.24, o.h, { grill: 0xc9c6bd, hut: 0x8d8574, kiosk: 0x94836f, depot: 0x7f8a90, boats: 0x8a9294 }[o.look], 'plain', o.look === 'grill' ? 0xd6d4cc : o.look === 'boats' ? 0x9aa3a5 : 0x8f8b82, true)
  }
  const y = 7.24
  block(g, shelter.p, shelter.lo, shelter.hi, 0x8c7c62, 'plain', 0xd2caa9, true)
  for (const [x, z] of shelterPosts) block(g, [[x - 0.2, z - 0.2], [x + 0.2, z - 0.2], [x + 0.2, z + 0.2], [x - 0.2, z + 0.2]], y - 0.3, shelter.lo, 0xaa9c82, 'stone')
  for (const [x, z] of masts) {
    const h = foot(x, z)
    g.cyl(0x3a3f3f, x, h + 6.9, z, 0.13, 13.8, 0, 0, 6)
    for (const k of [12.6, 13.5]) {
      g.box(0x2f3434, x, h + k, z, 1.9, 0.08, 0.08, 0.5)
      for (const s of [-0.8, -0.27, 0.27, 0.8]) {
        const [u, v] = [x + s * Math.cos(0.5), z - s * Math.sin(0.5)],
          south = z > 1210 && x > -2960 ? -1 : 1
        g.box(0x565b5a, u, h + k + 0.24, v + 0.1 * south, 0.4, 0.4, 0.26, 0.5, 0.5 * south)
        l.box(0xfff0d0, u, h + k + 0.22, v + 0.25 * south, 0.32, 0.3, 0.02, 0.5, 0.5 * south)
      }
    }
  }
  // Water over the dam's gap, down the apron and into the creek.
  for (let i = 0; i < 12; i++) {
    const z = spill.from + ((i + 0.5) * (spill.to - spill.from)) / 12,
      w = 0.13,
      // Where the pool's side of the dam is here.
      x = -2827.64 + (z - 1164.9) * 0.1159,
      c = [0xd5e0dc, 0x9fb9b4, 0xe6ece8, 0xb6c9c4][i % 4],
      out = 1.1 + 2.6 * dice(i, 3)
    // As dark as the pool on the crest, and white from there down.
    g.quad([x - 0.6, waterline, z - w], [x - 0.6, waterline, z + w], [x + 0.5, waterline - 0.08, z + w], [x + 0.5, waterline - 0.08, z - w], [0x33564c, 0x2b4a42, 0x3d6459][i % 3])
    g.quad([x + 0.5, waterline - 0.08, z - w], [x + 0.5, waterline - 0.08, z + w], [x + 1.6, 1.09, z + w * 1.4], [x + 1.6, 1.09, z - w * 1.4], c)
    g.quad([x + 1.6, 1.09, z - w * 1.4], [x + 1.6, 1.09, z + w * 1.4], [x + 1.6 + out, 1.07, z + w * 2 + 0.4], [x + 1.6 + out, 1.07, z + 0.3], c)
  }
  // Where the creek, led past the pool under the north walk, comes out again.
  const f = wall(g, [-2825.75, 1172.6], [-2826.4, 1166.6], 0)
  f.plate(0x0c1112, f.m, 0.62, 0.04, 4.9, 1.2)
  for (const t of [f.m - 2.6, f.m, f.m + 2.6]) f.box(0x9b9080, t, 0.7, 0.05, 0.3, 1.5, 0.3)
  f.box(0x9b9080, f.m, 1.36, 0.05, 5.5, 0.26, 0.36)
  for (let i = 0; i < 9; i++) f.plate(0xb9ccc6, f.m - 2.1 + i * 0.52, 0.08, 0.1 + 0.05 * (i % 3), 0.3, 0.08)
  cliff(g)
  engine(g)
}

/**
 * The limestone under the brink, bed upon bed: ledges that follow the slope at
 * their own level, run out into it at both ends, and stand further out in one
 * place than in the next, each with a dark gap under it.
 */
function cliff(g: Batch) {
  const top = (x: number) => {
    for (let i = 1; i < cliffEdge.length; i++) {
      const [a, b] = [cliffEdge[i - 1], cliffEdge[i]]
      if (x >= a[0] && x <= b[0]) return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
    }
    return 1249
  }
  const walked = (x: number, z: number) => !!shapeAt(x, z)?.floor,
    tones = [0xb9ae97, 0xaca08a, 0xc4baa4, 0x9d927d, 0xb3a68d]
  /** Where the slope comes up to a level, behind the shelf if that is in the way. */
  const meets = (x: number, h: number) => {
    let z = top(x) - 0.6
    while (z < 1263 && (landHere(x, z) < h || walked(x, z))) z += 0.1
    return z
  }
  /** Even from one place to the next, and never the same twice. */
  const waver = (x: number, k: number, pitch: number) => {
    const i = Math.floor(x / pitch),
      t = x / pitch - i,
      s = t * t * (3 - 2 * t)
    return dice(i, k) * (1 - s) + dice(i + 1, k) * s
  }
  let lo = 1.3
  for (let k = 0; lo < 9.2; k++) {
    const high = 0.28 + 0.5 * dice(k, 11),
      hi = lo + high
    for (let x = -3109.4 + 1.7 * dice(k, 12); x < -2986.5; ) {
      const long = 2.4 + 8.5 * dice(x, k) ** 1.4,
        n = Math.max(3, Math.round(long / 0.95)),
        from = x,
        c = tones[Math.floor(dice(from, k, 4) * tones.length)]
      x += long * (0.94 + 0.3 * dice(from, k, 8) ** 2)
      // Some have fallen, and where the slope is all soil there are fewer.
      if (dice(k, from, 5) < (lo > 7.4 ? 0.5 : lo > 6.2 ? 0.25 : 0.04)) continue
      const tint = shade(c),
        put = (u: number, y: number, v: number, t: number, run: number, up: number) => {
          g.pos.push(u, y, v)
          g.rgb.push(tint[0] * t, tint[1] * t, tint[2] * t)
          g.uv.push(22000 + run, up)
        }
      // Where it stands out to along its run, with a step at every joint.
      type Spot = [u: number, out: number, tall: number]
      const spots: Spot[] = []
      for (let i = 0; i <= n; i++) {
        const u = Math.min(-2984.8, from + (long * (i + (i % n ? 0.5 * (dice(from, i, 1) - 0.5) : 0))) / n),
          behind = walked(u, meets(u, lo + high * 0.6) - 0.35),
          out = behind ? 0.12 + 0.1 * dice(i, from, k) : (i % n ? 1 : 0.6) * (0.14 + 0.62 * waver(u, k + 30, 2.7)) + 0.16 * dice(i, from, k)
        spots.push([u, out, 1])
        if (i % n && dice(i, from, k + 5) < 0.4) spots.push([u + 0.04, Math.max(0.05, out - 0.3 * (dice(i, k, from) - 0.35)), 1])
      }
      // Where the slope crosses the shelf the bed is broken off.
      const back = (u: number) => meets(u, lo + high * 0.6),
        parts: Spot[][] = [[]]
      let was = 0
      for (const o of spots) {
        const z = back(o[0]),
          open = walked(o[0], z - o[1] + 0.3)
        if (z >= 1262) break
        if (open || (was && Math.abs(z - was) > 0.9)) parts.push([])
        was = z
        if (!open) parts.at(-1)!.push(o)
      }
      const at: number[] = []
      for (const part of parts) {
        if (part.length < 2) continue
        // Each end crumbles away in uneven steps and runs back into the rock.
        const crumbled = ([u, out]: Spot, s: number): Spot[] => {
          const far = 0.35 + 0.75 * dice(u, k, 41),
            steps = [[0.2 + 0.2 * dice(u, k, 42), 0.9, 0.7 + 0.25 * dice(u, k, 43)], [0.62, 0.55, 0.36 + 0.3 * dice(u, k, 44)], [1, 0, 0.12]],
            list = steps.map(([t, o, h]): Spot => [u + s * far * t, o ? out * o : -0.2, h])
          return list.some(([a, o]) => a > -2984.8 || walked(a, back(a) - o + 0.3) || Math.abs(back(a) - back(u)) > 0.9) ? [[u + s * 0.03, -0.2, 0.6]] : list
        }
        let run = part[0][0] + 3110,
          last: [number, number] | undefined
        at.push(-1)
        for (const [u, out, tall] of [...crumbled(part[0], -1).reverse(), ...part, ...crumbled(part.at(-1)!, 1)]) {
          const z = back(u),
            f = z - out,
            y = lo + high * tall + 0.13 * (waver(u, k + 60, 1.9) - 0.5),
            foot = Math.min(y - 0.02, lo + 0.07 * waver(u, k + 70, 0.8)),
            stain = 0.8 + 0.26 * waver(u, k + 90, 1.3)
          // The grain is laid along the face, round every step in it.
          if (last) run += Math.hypot(u - last[0], f - last[1])
          last = [u, f]
          at.push(g.pos.length / 3)
          // Underneath, the face and the top, each with edges of its own.
          put(u, lo - 0.06, f + 0.3, 0.24, run, 0)
          put(u, foot, f + 0.05, 0.42 * stain, run, 0.3)
          put(u, foot, f + 0.05, 0.8 * stain, run, 0.1)
          put(u, y, f, 1.02 * stain, run, 0.1 + y - foot)
          put(u, y, f, 1.04, run, 40 + f)
          put(u, y + 0.05, Math.max(f, z) + 0.6, 0.96, run, 40.6 + Math.max(f, z))
        }
      }
      for (let i = 1; i < at.length; i++) {
        const [m, q] = [at[i - 1], at[i]]
        if (m < 0 || q < 0) continue
        for (const r of [0, 2, 4]) g.idx.push(m + r, q + r, q + r + 1, m + r, q + r + 1, m + r + 1)
      }
    }
    lo = hi
  }
  // What broke off lies at its foot, half in the water.
  for (const [i, x] of [-3101, -3088, -3075.4, -3064, -3052.6, -3041, -3034, -3022.8, -3011, -3003.6, -2995].entries())
    heap(g, x, top(x) - 0.3, 3 + Math.floor(3 * dice(i, 21)), 2.6, 0.7, i + 40)
  // The creek's own stones, where the picture from the air has them: at the edge of its water.
  for (const [i, [x, z, n]] of ([
    [-2806.4, 1163.6, 8], [-2796.6, 1165.2, 11], [-2788.6, 1167.4, 6], [-2776.4, 1166.2, 5], [-2762, 1164, 8], [-2741.4, 1161, 10], [-2718.4, 1159.4, 9], [-2708.8, 1158.9, 6], [-2697.4, 1160.4, 9],
    [-2717, 1197.8, 9], [-2806, 1201.4, 6], [-2790, 1199.6, 5],
  ] as const).entries())
    heap(g, x, z, n, 3.4, 0.62, i)
}
/** Broken stones of mixed size about one place: a few large, more small, lengthways to the bank. */
function heap(g: Batch, x: number, z: number, n: number, wide: number, most: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const r = most * (i ? 0.2 + 0.55 * dice(seed, i, 1) ** 2 : 0.85 + 0.15 * dice(seed, 2)),
      u = x + wide * (dice(seed, i, 2) - 0.5) * (i ? 1 : 0.2),
      v = z + 1.5 * (dice(seed, i, 3) - 0.5) * (i ? 1 : 0.2)
    if (shapeAt(u, v)?.floor) continue
    const y = Math.max(landHere(u, v), shapeAt(u, v) ? waterline - 0.25 : -0.1)
    boulder(g, u, y - r * 0.28, v, r * (1.1 + 0.4 * dice(seed, i, 4)), r * 0.8, r * (0.7 + 0.25 * dice(seed, i, 5)), 0.5 * (dice(seed, i, 6) - 0.5), [0xa89d88, 0xb8ad96, 0x968b78, 0xc0b59d][Math.floor(4 * dice(seed, i, 7))])
  }
}

/** The Zilker Eagle at its platform. */
function engine(g: Batch) {
  const cars = [0x1d4fae, 0xc22a78, 0xb93026, 0xc4632a, 0x23683f, 0x3a3f8e]
  for (const [i, { at: [X, Z], half, wide, y }] of train.entries()) {
    const [u, v] = [Math.cos(trainTurn), Math.sin(trainTurn)],
      at = (a: number, b: number, up: number): V => [X + u * a - v * b, y + up, Z + v * a + u * b],
      put = (c: number, a: number, b: number, up: number, w: number, t: number, d: number) => g.box(c, ...at(a, b, up), w, t, d, -trainTurn),
      c = cars[i]
    for (const a of i ? [-half + 0.7, half - 0.7] : [-1.9, -1, 1, 1.9]) for (const b of [-0.42, 0.42]) g.cyl(0x17191a, ...at(a, b, 0.22), 0.22, 0.1, Math.PI / 2, -trainTurn, 10)
    put(0x202426, 0, 0, 0.36, half * 2 - 0.15, 0.16, 1.1)
    if (i) {
      // Open benches between low sides.
      for (const s of [-1, 1]) for (const a of [-1.8, 0, 1.8]) put(c, a, s * (wide - 0.05), 0.8, 1.15, 0.72, 0.05)
      put(c, 0, 0, 0.47, half * 2, 0.08, wide * 2)
      for (const a of [-half + 0.03, half - 0.03]) put(c, a, 0, 0.86, 0.06, 0.84, wide * 2)
      for (const a of [-1.8, -0.6, 0.6, 1.8]) {
        put(0x4a4f52, a, 0, 0.82, 0.36, 0.06, wide * 1.8)
        put(0x4a4f52, a + 0.2, 0, 1.06, 0.05, 0.5, wide * 1.8)
      }
      continue
    }
    // A short nose with its deck and white rails, the cab, and a long body that carries the name.
    const w = wide - 0.04,
      cab = -1.35,
      hood = -0.35,
      skirt: [number, number][] = [[-w, 0.42], [-w, 0.86], [w, 0.86], [w, 0.42]],
      upper: [number, number][] = [[-w, 0.86], [-w, 2.16], [-w + 0.3, 2.52], [w - 0.3, 2.52], [w, 2.16], [w, 0.86]]
    /** A body of one section all along, closed at both ends. */
    const drawn = (p: [number, number][], from: number, to: number, tone: (k: number) => number) => {
      for (let k = 1; k < p.length; k++) g.quad(at(from, ...p[k - 1]), at(to, ...p[k - 1]), at(to, ...p[k]), at(from, ...p[k]), tone(k))
      for (const a of [from, to]) for (let k = 2; k < p.length; k++) g.quad(at(a, ...p[0]), at(a, ...p[k - 1]), at(a, ...p[k]), at(a, ...p[k]), tone(0))
    }
    drawn(skirt, -half + 0.05, half, () => 0x1a47a0)
    drawn(upper, cab, hood, () => c)
    drawn(upper, hood, half, (k) => (k === 1 || k === 5 ? 0x1c3f7c : k ? 0x1b3a72 : c))
    // The nose, its corners cut off, and the plate in front of the wheels.
    const nose: [number, number][] = [[cab, -0.5], [-2.02, -0.5], [-2.3, -0.24], [-2.3, 0.24], [-2.02, 0.5], [cab, 0.5]]
    for (let k = 1; k < nose.length; k++) g.quad(at(...nose[k - 1], 0.86), at(...nose[k], 0.86), at(...nose[k], 1.84), at(...nose[k - 1], 1.84), k === 3 ? c : 0x1a489f)
    g.quad(at(...nose[0], 1.84), at(...nose[1], 1.84), at(...nose[4], 1.84), at(...nose[5], 1.84), 0x2456b8)
    g.quad(at(...nose[1], 1.84), at(...nose[2], 1.84), at(...nose[3], 1.84), at(...nose[4], 1.84), 0x2456b8)
    put(c, -half + 0.03, 0, 0.5, 0.06, 0.78, wide * 2)
    put(0x173a80, -half - 0.08, 0, 0.42, 0.18, 0.1, 0.3)
    for (const s of [-1, 1]) for (const [k, h] of [0.28, 0.5, 0.7].entries()) put(0x153878, -half + 0.36 + k * 0.03, s * (w - 0.08), h, 0.44, 0.05, 0.3)
    // In front: the windows, the lamp between two numbers, the winkers.
    const ahead = wall(g, [at(cab, -w, 0)[0], at(cab, -w, 0)[2]], [at(cab, w, 0)[0], at(cab, w, 0)[2]], y)
    for (const s of [-1, 1]) {
      ahead.plate(0x0f161b, ahead.m + s * 0.3, 2.0, 0.02, 0.5, 0.28)
      ahead.plate(0xe6e8e4, ahead.m + s * 0.29, 2.34, 0.13, 0.36, 0.18)
      legend(ahead, '512', ahead.m + s * 0.29, 2.34, 0.14, 0.13, 0x14181b, 0.31)
      g.cyl(0xe0852a, ...at(-2.17, s * 0.39, 1.66), 0.06, 0.05, 0, Math.PI / 2 - trainTurn, 8)
      tubes(g, 0.05, white, at(-half + 0.1, s * 0.66, 0.5), at(-half + 0.1, s * 0.66, 1.78), at(-half + 0.55, s * 0.68, 1.94), at(cab, s * 0.68, 1.82))
      tube(g, at(-half + 0.55, s * 0.68, 0.8), at(-half + 0.55, s * 0.68, 1.94), 0.05, white)
    }
    put(c, cab - 0.05, 0, 2.34, 0.14, 0.22, 0.92)
    g.oval(0xeff0ea, ...at(cab - 0.14, 0, 2.35), 0.1, 0.1, 0.1)
    for (const s of [-1, 1]) g.oval(0xa9adae, ...at(cab + 0.12, s * 0.16, 2.6), 0.09, 0.08, 0.09)
    tubes(g, 0.05, white, at(-half + 0.02, -0.5, 0.86), at(-half + 0.02, -0.5, 1.56), at(-half + 0.02, -0.4, 1.66), at(-half + 0.02, 0.4, 1.66), at(-half + 0.02, 0.5, 1.56), at(-half + 0.02, 0.5, 0.86))
    for (const s of [-0.2, 0.2]) tube(g, at(-half + 0.02, s, 0.86), at(-half + 0.02, s, 1.66), 0.04, white)
    // Along each side the colours between two white lines, and over them the name in full.
    const band = [0x2fa8a4, 0x5a55b0, 0xc2357f, 0xd44a4a, 0xc2357f, 0x6b4fae, 0x2f8fc0, 0x46b08c, 0xc9a13a]
    for (const s of [-1, 1]) {
      const [p, q] = [at(-half * s, w * s, 0), at(half * s, w * s, 0)],
        f = wall(g, [p[0], p[2]], [q[0], q[2]], y),
        along = (a: number) => half + s * a,
        n = g.pos.length / 3
      for (const [k, tone] of band.entries()) {
        const a = along(cab + 0.04 + ((half - cab - 0.06) * k) / (band.length - 1))
        for (const h of [1, 1.4]) g.vertex(...f.at(a, h, 0.015), tone)
        if (k) for (const t of [[0, 2, 3], [0, 3, 1]]) g.triangle(n + 2 * k - 2 + t[0], n + 2 * k - 2 + t[1], n + 2 * k - 2 + t[2])
      }
      for (const h of [0.98, 1.42]) f.plate(0xe4e7e4, along((cab + half) / 2), h, 0.02, half - cab - 0.04, 0.03)
      f.plate(0x0f161b, along((cab + hood) / 2), 1.86, 0.02, 0.6, 0.44)
      f.plate(0x122c5c, along(hood), 1.5, 0.018, 0.025, 1.25)
      lettering(f, 'ZILKER EAGLE', along((hood + half) / 2), 1.74, 0.025, 0.25, 0xeef0ee, undefined, 0.62, true)
    }
  }
}

/** Two rails on their bed of gravel, with sleepers if `near`. */
export function track(g: Batch, ground: Ground, p: Point[], near: boolean) {
  let last: { x: number; z: number; u: number; v: number } | undefined
  const put = (o: { x: number; z: number; u: number; v: number }, d: number, up: number): V => {
    const [x, z] = [o.x - o.v * d, o.z + o.u * d]
    return [x, ground(x, z) + up, z]
  }
  for (const o of steps(p, near ? 2 : 3, 0)) {
    if (last && Math.hypot(o.x - last.x, o.z - last.z) < 6) {
      const c = last
      g.quad(put(c, -0.75, 0.035), put(c, 0.75, 0.035), put(o, 0.75, 0.035), put(o, -0.75, 0.035), 0x857b6c)
      for (const d of [-0.24, 0.24]) {
        g.quad(put(c, d, 0.03), put(o, d, 0.03), put(o, d, 0.16), put(c, d, 0.16), 0x4e4038)
        g.quad(put(c, d - 0.025, 0.16), put(c, d + 0.025, 0.16), put(o, d + 0.025, 0.16), put(o, d - 0.025, 0.16), 0x8a8784)
      }
    }
    last = o
  }
  if (near)
    for (const o of steps(p, 0.55))
      g.quad(put({ ...o, x: o.x - o.u * 0.07, z: o.z - o.v * 0.07 }, -0.5, 0.07), put({ ...o, x: o.x - o.u * 0.07, z: o.z - o.v * 0.07 }, 0.5, 0.07), put({ ...o, x: o.x + o.u * 0.07, z: o.z + o.v * 0.07 }, 0.5, 0.07), put({ ...o, x: o.x + o.u * 0.07, z: o.z + o.v * 0.07 }, -0.5, 0.07), 0x5b4a3a)
}

/** What one sees from the walks and the lawns. */
export function yardNear(g: Batch, ground: Ground) {
  for (const f of fences) fence(g, f)
  walks(g)
  for (const s of stands) stand(g, ...s)
  for (const [x, z, s] of [[-2875.9, 1178.3, -1], [-2868.9, 1213.7, 1]]) ladder(g, x, z, s)
  // The diving board on its spit.
  const y = 1.84,
    board = (a: number, b: number, up: number): V => [-2962.05 + b * 0.995 + a * 0.1, y + up, 1224.1 - a * 0.995 + b * 0.1]
  for (const b of [-0.3, 0.3]) {
    tubes(g, 0.05, chrome, board(-1.4, b, 0), board(-1.2, b, 1.5), board(0.9, b, 1.5), board(0.9, b, 0))
    tube(g, board(-0.9, b, 0), board(-0.9, b, 0.62), 0.08, white)
    tube(g, board(0.9, b, 0), board(0.9, b, 0.6), 0.08, white)
  }
  g.box(0xc9d3d3, ...board(1.7, 0, 0.68), 0.5, 0.05, 5.2, 0.1)
  g.box(0x3a78a8, ...board(1.7, 0, 0.71), 0.42, 0.012, 4.8, 0.1)
  g.box(0xc4a12e, ...board(-1.5, 0, 0.02), 0.95, 0.03, 0.7, 0.1)
  for (const [i, p] of bareFrame.entries()) {
    const q = bareFrame[(i + 1) % 4],
      h = 6.9
    tube(g, [p[0], foot(...p) - 0.1, p[1]], [p[0], h, p[1]], 0.06, white)
    tube(g, [p[0], h, p[1]], [q[0], h, q[1]], 0.06, white)
    if (i % 2) tube(g, [p[0], h, (p[1] + q[1]) / 2], [q[0], h, (p[1] + q[1]) / 2], 0.05, white)
  }
  // Bins, and signs on posts by the ways in.
  for (const [x, z] of [[-2905, 1182.6], [-2951.5, 1196.2], [-2996, 1211.8], [-3052, 1222], [-2890, 1219], [-2936, 1225.4], [-2835, 1213], [-2862, 1170.8]]) {
    const h = foot(x, z)
    g.cyl(0x8d9494, x, h + 0.42, z, 0.29, 0.84, 0, 0, 12)
    g.cyl(0x6e7575, x, h + 0.86, z, 0.31, 0.05, 0, 0, 12)
  }
  for (const [x, z, t, a, b] of [[-3019.4, 1197, 0.35, 'POOL RULES', 'NO GLASS'], [-2962.6, 1185.4, 0.2, 'POOL RULES', 'NO GLASS'], [-3101.5, 1218, 1.4, 'SHALLOW', 'NO DIVING'], [-2830.6, 1163, -0.6, 'DEEP WATER', 'NO DIVING'], [-2954, 1228.6, 3.4, 'DEEP WATER', 'ONE AT A TIME']] as [number, number, number, string, string][]) sign(g, x, foot(x, z), z, t, a, b)
  spring(g)
  plaza(g, ground)
  playground(g, ground)
  parking(g, ground)
  boats(g, ground)
  counters(g)
  for (const [x, z, r] of [[-2859.4, 1146, 0.2], [-2856, 1148.6, 0.24], [-2852.6, 1144.6, 0.16], [-2851.4, 1147.4, 0.2]]) table(g, x, z, 7.3, r, 0x8b8472)
  level(g, shelter.p.map(([x, z]): Point => [x + (x < -2855 ? 0.3 : -0.3), z + (z < 1146 ? 0.3 : -0.3)]), 7.29, 0x9a907f)
  left(g)
}

/** Upright bars between two rails, or a hand rail beside stairs. */
function fence(g: Batch, { p, h, look, closed }: (typeof fences)[number]) {
  const line = closed ? [...p, p[0]] : p
  if (look === 'low') {
    const mid: Point = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length],
      inner = line.map(([x, z]): Point => [x + (mid[0] - x) * 0.055, z + (mid[1] - z) * 0.055]),
      y = Math.max(...p.map(([x, z]) => landHere(x, z))) + 0.42
    line.slice(1).forEach((b, i) => {
      const a = line[i]
      face(g, a, b, y - 0.9, y, lime, 'stone')
      face(g, inner[i], inner[i + 1], y - 0.4, y, lime, 'stone')
      g.quad([a[0], y, a[1]], [b[0], y, b[1]], [inner[i + 1][0], y, inner[i + 1][1]], [inner[i][0], y, inner[i][1]], 0xa89c87)
    })
    return
  }
  const rail = look === 'rail',
    at = ({ x, z }: { x: number; z: number }, up: number): V => [x, (rail ? foot(x, z) : landHere(x, z)) + up, z]
  let last: { x: number; z: number } | undefined
  for (const o of steps(line, rail ? 1.3 : 2.2, 0)) {
    tube(g, at(o, -0.2), at(o, h + (rail ? 0 : 0.06)), rail ? 0.05 : 0.07, rail ? 0x4a4f50 : iron)
    if (last) for (const up of rail ? [h, h * 0.55] : [0.14, h - 0.12]) tube(g, at(last, up), at(o, up), 0.045, rail ? 0x4a4f50 : iron)
    last = o
  }
  if (last) for (const up of rail ? [h, h * 0.55] : [0.14, h - 0.12]) { const e = line[line.length - 1]; tube(g, at(last, up), at({ x: e[0], z: e[1] }, up), 0.045, rail ? 0x4a4f50 : iron) }
  if (!rail)
    for (const o of steps(line, 0.13)) {
      const [a, b] = [at(o, 0.1), at(o, h)]
      g.quad([a[0] - o.u * 0.011, a[1], a[2] - o.v * 0.011], [a[0] + o.u * 0.011, a[1], a[2] + o.v * 0.011], [b[0] + o.u * 0.011, b[1], b[2] + o.v * 0.011], [b[0] - o.u * 0.011, b[1], b[2] - o.v * 0.011], iron)
    }
}

/** Joints in the concrete, white bars along the lip, and what is painted on it. */
/** The paint on the walks as it was early in 2025, each by where it is along the water's edge. */
const paint: { edge: Point[]; bars: number[]; dots: number[]; red: Point[]; signs: [x: number, feet: number][] }[] = [
  {
    edge: northEdge,
    bars: [-3035.2, -3018.5, -2996.4, -2985.1, -2973.6, -2966.6, -2949.8, -2942, -2930.7, -2919.3, -2906.2, -2896.6, -2885.2, -2873.6, -2861.3, -2847.8, -2832],
    dots: [
      -3040.3, -3030.2, -3024.1, -3016.8, -2999.9, -2992.7, -2978.1, -2971, -2964.9, -2946.3, -2935.1, -2923.8, -2909.7, -2900.6, -2892.7, -2881.5, -2869.7,
      -2857.4, -2852.8, -2843.4,
    ],
    red: [[-3108, -3061.5], [-3045.6, -3015], [-2990.3, -2987.1]],
    signs: [[-3092.7, 3], [-3068.4, 4], [-3029.5, 5], [-2991.7, 8], [-2949.2, 11], [-2914.2, 12], [-2879.3, 12]],
  },
  {
    edge: southEdge,
    bars: [-2942.4, -2935.8, -2929.6, -2924.7, -2908.8],
    dots: [-2947.2, -2897.4, -2886.2, -2870.5, -2867.2, -2857.4, -2850.1, -2840.8, -2839, -2826],
    red: [],
    signs: [[-2880.5, 14], [-2862.4, 14], [-2850.2, 12]],
  },
]
function walks(g: Batch) {
  for (const { edge, bars, dots, red, signs } of paint) {
    /** So far along the edge, and so far in from the water. */
    const on = (x: number, d: number, lift = 0.008): V => {
      let k = 1
      while (k < edge.length - 1 && (edge[k][0] - x) * (edge[k][0] - edge[0][0]) < 0) k++
      const [a, b] = [edge[k - 1], edge[k]],
        t = (x - a[0]) / (b[0] - a[0]),
        s = (edge === northEdge ? -d : d) / Math.hypot(b[0] - a[0], b[1] - a[1]),
        p: Point = [x + Math.abs(b[1] - a[1]) * s, a[1] + (b[1] - a[1]) * t + Math.abs(b[0] - a[0]) * s]
      return [p[0], foot(...p) + lift, p[1]]
    }
    const stripe = (from: number, to: number, c: number, lift?: number) => {
      const n = Math.ceil((to - from) / 2.6)
      for (let i = 0; i < n; i++) {
        const [a, b] = [i, i + 1].map((k) => from + ((to - from) * k) / n)
        g.quad(on(a, 0.04, lift), on(b, 0.04, lift), on(b, 0.3, lift), on(a, 0.3, lift), c)
      }
    }
    for (const [a, b] of red) stripe(a, b, 0x9c4134)
    for (const x of bars) stripe(x - 1.25, x + 1.25, 0xe2e0d8, 0.012)
    for (const x of dots) stripe(x - 0.3, x + 0.3, 0xe2e0d8, 0.012)
    // White fields with the depth, for one who comes to the water.
    for (const [x, feet] of signs) {
      const o = on(x, 1.75),
        [n, m] = [on(x, 2)[0] - o[0], on(x, 2)[2] - o[2]],
        f = lying(g, o[0], o[1], o[2], Math.atan2(n, -m) + Math.PI)
      f.plate(0xdedcd4, 0, 0, 0.006, 0.62, 1.5)
      legend(f, String(feet), 0, 0.46, 0.012, 0.36, 0x1d2125, 0.5, 1.15)
      legend(f, 'FEET', 0, 0.09, 0.012, 0.17, 0x1d2125, 0.5, 1.2)
      legend(f, 'NO', 0, -0.24, 0.012, 0.17, 0x9c2a20, 0.5, 1.2)
      legend(f, 'DIVING', 0, -0.54, 0.012, 0.17, 0x9c2a20, 0.55, 1.7)
    }
    // Joints between the slabs.
    for (const o of steps(edge, 3.05)) {
      let r = 0.1
      while (r < 9 && shapeAt(on(o.x, r + 0.1)[0], on(o.x, r + 0.1)[2])?.floor?.kind === 'walk') r += 0.1
      if (r < 1.5) continue
      const a = on(o.x, 0),
        b = on(o.x, r - 0.05),
        [u, v] = [o.u * 0.013, o.v * 0.013]
      g.quad([a[0] - u, a[1], a[2] - v], [a[0] + u, a[1], a[2] + v], [b[0] + u, b[1], b[2] + v], [b[0] - u, b[1], b[2] - v], 0x6d6153)
    }
  }
  // Half steps with yellow edges, from the rock with the diving board up to the walk.
  for (const [x, z, t] of [[-2960.6, 1227, 0.5], [-2968, 1230.1, 0.52], [-2973.3, 1234.9, 1.05]]) {
    const y = foot(x - 0.4 * Math.sin(t), z - 0.4 * Math.cos(t))
    g.box(0xa28e78, x, y + 0.1, z, 1.5, 0.34, 0.5, -t)
    g.box(0xc4a12e, x, y + 0.275, z, 1.5, 0.012, 0.5, -t)
    g.box(0xa28e78, x, y + 0.282, z, 1.36, 0.012, 0.36, -t)
  }
  // A frame of white tube with a grating, let down into the shallow end.
  g.box(0x8f948f, -3085.4, waterline + 0.12, 1226, 2.6, 0.05, 1.2)
  for (const z of [1225.4, 1226.6]) g.box(white, -3085.4, waterline + 0.13, z, 2.7, 0.1, 0.08)
  for (const x of [-3086.8, -3084.1]) for (const z of [1225.4, 1226.6]) tube(g, [x, 1, z], [x, waterline + (x < -3085 ? 1.1 : 0.2), z], 0.05, white)
  // Rails of the stairs into the water.
  for (const { line, half } of poolStairs) {
    const p = ribbon(line, half * 0.92).slice(0, line.length),
      up = p.map(([x, z], i): V => [x, line[i][2] + 0.92, z])
    tubes(g, 0.05, chrome, ...up)
    up.forEach(([x, y, z]) => tube(g, [x, y - 1.2, z], [x, y, z], 0.05, chrome))
  }
  for (const { line, half } of lawnStairs) flight(g, line, half, 0xa28e78, 0x7c705f)
  for (const { line, half } of poolStairs.slice(0, 4)) flight(g, line, half, 0xa28e78, 0xc4b23a)
}

/** A lifeguard's chair of white tube, with its shade and its board. */
function stand(g: Batch, x: number, z: number, look: number) {
  const y = foot(x, z),
    t = (look * Math.PI) / 180,
    // To the guard's right, and ahead over the water.
    at = (a: number, b: number, up: number): V => [x + a * Math.cos(t) + b * Math.sin(t), y + up, z + a * Math.sin(t) - b * Math.cos(t)]
  for (const a of [-0.4, 0.4]) {
    tube(g, at(a, 0.4, 0), at(a, 0.3, 2.5), 0.055, white)
    tube(g, at(a, -0.4, 0), at(a, -0.3, 2.7), 0.055, white)
    tube(g, at(a, -0.35, 2.4), at(a, 0.35, 2.4), 0.05, white)
  }
  for (let i = 1; i < 6; i++) {
    tube(g, at(-0.4, -0.4 + i * 0.015, i * 0.34), at(0.4, -0.4 + i * 0.015, i * 0.34), 0.045, white)
    if (i % 2) tube(g, at(-0.4, 0.4, i * 0.34), at(0.4, 0.4, i * 0.34), 0.045, white)
  }
  g.box(0xc7cac6, ...at(0, 0, 1.92), 0.76, 0.05, 0.7, -t)
  g.box(0xa9322b, ...at(0, -0.3, 2.42), 0.72, 0.34, 0.04, -t)
  tube(g, at(0.36, -0.28, 1.9), at(0.36, -0.28, 3.7), 0.04, white)
  const peak = at(0.1, 0, 3.78),
    rim = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => at(0.1 + a * 0.95, b * 0.95, 3.4))
  rim.forEach((p, i) => {
    const n = g.pos.length / 3
    for (const v of [p, rim[(i + 1) % 4], peak]) g.vertex(...v, i % 2 ? 0xa9a8a0 : 0xa19f97)
    g.triangle(n, n + 1, n + 2)
  })
  g.box(0xb23a2e, ...at(-0.52, 0.05, 0.95), 0.07, 1.75, 0.46, -t, 0, 0.1)
}
function ladder(g: Batch, x: number, z: number, s: number) {
  const y = foot(x, z + s * 0.6)
  for (const a of [-0.26, 0.26]) tubes(g, 0.045, chrome, [x + a, y, z + s * 0.75], [x + a, y + 0.75, z + s * 0.62], [x + a, y + 0.95, z + s * 0.3], [x + a, y + 0.72, z - s * 0.02], [x + a, 0.3, z - s * 0.16])
  for (const up of [1.45, 1.15, 0.85]) g.box(chrome, x, up, z - s * 0.15, 0.5, 0.03, 0.08)
  g.quad([x - 0.7, y + 0.012, z + s * 0.05], [x + 0.7, y + 0.012, z + s * 0.05], [x + 0.7, y + 0.012, z + s * 0.42], [x - 0.7, y + 0.012, z + s * 0.42], 0xc39a2c)
}
function sign(g: Batch, x: number, y: number, z: number, t: number, a: string, b: string) {
  const [u, v] = [Math.cos(t), Math.sin(t)]
  for (const s of [-0.42, 0.42]) tube(g, [x + u * s, y - 0.1, z + v * s], [x + u * s, y + 2.05, z + v * s], 0.06, 0x5f6563)
  for (const w of [wall(g, [x - u * 0.6, z - v * 0.6], [x + u * 0.6, z + v * 0.6], y), wall(g, [x + u * 0.6, z + v * 0.6], [x - u * 0.6, z - v * 0.6], y)]) {
    w.plate(0xd8d6cb, 0.6, 1.55, 0.035, 1.5, 1.05)
    w.plate(0x1d4c5e, 0.6, 1.89, 0.04, 1.5, 0.37)
    legend(w, a, 0.6, 1.89, 0.045, 0.19, 0xf1eee2, 1.36)
    legend(w, b, 0.6, 1.54, 0.045, 0.17, 0x92221b, 1.36)
    for (let i = 0; i < 3; i++) w.plate(0x6a7270, 0.6 - 0.1 * dice(i, x), 1.34 - i * 0.1, 0.04, 1.1 - 0.3 * dice(i, x), 0.035)
  }
}

/** The ring of Eliza Spring above its steps, the little bridge, and the white stones of the swale behind it. */
function spring(g: Batch) {
  const ring = oval(9.4, 6.2)
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]
    if (a[1] > 1150.2 && b[1] > 1150.2 && a[0] < -2896) face(g, a, b, 3.6, Math.max(landHere(...a), landHere(...b)) + 0.25, 0x9b9080, 'cast')
  })
  g.box(0x8f8574, -2886.4, 3.42, 1160.6, 1.3, 0.16, 3.4, 0.6)
  for (const s of [-0.6, 0.6]) tubes(g, 0.05, iron, [-2886.4 + s * 0.83 - 0.96, 3.5, 1160.6 - s * 0.56 - 1.4], [-2886.4 + s * 0.83 - 0.96, 4.4, 1160.6 - s * 0.56 - 1.4], [-2886.4 + s * 0.83 + 0.96, 4.4, 1160.6 - s * 0.56 + 1.4], [-2886.4 + s * 0.83 + 0.96, 3.5, 1160.6 - s * 0.56 + 1.4])
  for (let i = 0; i < 70; i++) {
    const t = i / 70,
      x = -2914 + 34 * t,
      z = 1144.6 + 2.6 * Math.sin(t * 5 + 0.6) + (dice(i, 5) - 0.5) * 3.4,
      r = 0.2 + 0.42 * dice(i, 6) ** 2
    boulder(g, x, landHere(x, z) - r * 0.25, z, r * 1.5, r * 0.8, r, i * 2, i % 4 ? 0xc4bba6 : 0xaea48e)
  }
  // Rough stones that line the open stream.
  for (const o of steps(stream.map(([x, z]): Point => [x, z]), 0.8))
    for (const s of [-1.35, 1.35]) {
      const [x, z] = [o.x - o.v * s, o.z + o.u * s],
        r = 0.25 + 0.2 * dice(o.s, s)
      if (o.s > 6) boulder(g, x, Math.min(landHere(x, z), 3.6) - 0.1, z, r * 1.4, r, r, o.s, 0xaea48e)
    }
}

/** Before the bathhouse: the sign that hangs from its iron post, three bronze friends on their rock, markers and meters. */
function plaza(g: Batch, ground: Ground) {
  const [x, z] = [-2986.6, 1158.6],
    y = ground(x, z),
    f = wall(g, [x, z], [x + 2.4, z - 0.67], y),
    r = wall(g, [x + 2.4, z - 0.67], [x, z], y)
  tube(g, [x, y - 0.1, z], [x, y + 4.7, z], 0.13, 0x25302f)
  tubes(g, 0.06, 0x25302f, f.at(0, 4.2, 0), f.at(0.2, 4.72, 0), f.at(0.7, 4.86, 0), f.at(1.6, 4.66, 0), f.at(2.2, 4.5, 0))
  tubes(g, 0.05, 0x25302f, f.at(0, 2.9, 0), f.at(0.35, 3.2, 0), f.at(1.1, 3.28, 0))
  for (const o of [f, r]) {
    const m = o === f ? 1.15 : 1.25,
      tip = o === f ? 1 : -1
    o.plate(0x7e92a2, m, 3.94, 0.03, 1.9, 0.94)
    const n = g.pos.length / 3
    for (const v of [o.at(m + 0.95 * tip, 3.47, 0.03), o.at(m + 0.95 * tip, 4.41, 0.03), o.at(m + 1.35 * tip, 3.94, 0.03)]) g.vertex(...v, 0x7e92a2)
    g.triangle(n, n + 1, n + 2)
    legend(o, 'BARTON', m, 4.16, 0.045, 0.31, 0x101619, 1.8, 1.1)
    legend(o, 'SPRINGS', m, 3.72, 0.045, 0.31, 0x101619, 1.8, 1.1)
  }
  for (const [a, b, u, h, v] of [[-2979.4, 1157, 1.6, 0.95, 1.2], [-2977, 1158, 1.1, 0.6, 0.9], [-2981.6, 1157.8, 0.9, 0.45, 0.7], [-2976.6, 1156, 0.7, 0.4, 0.6]]) boulder(g, a, ground(a, b) - 0.05, b, u, h, v, a, 0xaca18a)
  const bronze = 0x3a3226
  for (const [a, b, t, up] of [[-2979.9, 1157.2, 2.6, 0.9], [-2978.7, 1156.8, 3.6, 0.9], [-2977.8, 1158.9, 0.5, -0.45]]) {
    const h = ground(a, b) + up,
      at = (s: number, d: number, e: number): V => [a + s * Math.cos(t) - d * Math.sin(t), h + e, b + s * Math.sin(t) + d * Math.cos(t)],
      seated = up > 0
    g.oval(bronze, ...at(0, 0, seated ? 0.42 : 1.36), 0.25, 0.42, 0.19, 0, -t)
    g.oval(bronze, ...at(0, 0.05, seated ? 0.98 : 1.96), 0.125, 0.155, 0.135)
    for (const s of [-1, 1]) {
      if (seated) tubes(g, 0.17, bronze, at(s * 0.13, 0, 0.12), at(s * 0.16, 0.48, 0.12), at(s * 0.17, 0.52, -0.42))
      else tubes(g, 0.17, bronze, at(s * 0.12, 0, 1), at(s * 0.13, 0.04, 0.5), at(s * 0.14, 0, 0))
      tubes(g, 0.11, bronze, at(s * 0.27, 0, seated ? 0.7 : 1.64), at(s * 0.36, 0.14, seated ? 0.36 : 1.28), at(s * 0.18, 0.38, seated ? 0.32 : 1.3))
    }
  }
  for (const [a, b] of [[-2975.5, 1167.5], [-2973.5, 1168.6]]) {
    const h = landHere(a, b)
    tube(g, [a, h, b], [a, h + 1.5, b], 0.08, 0x55595a)
    for (const w of [wall(g, [a + 0.35, b], [a - 0.35, b], h), wall(g, [a - 0.35, b], [a + 0.35, b], h)]) {
      w.plate(0x2f3436, 0.35, 1.72, 0.03, 0.7, 0.92)
      for (let i = 0; i < 7; i++) w.plate(0x9a9d98, 0.35, 1.98 - i * 0.09, 0.035, 0.54 - 0.12 * dice(i, a), 0.03)
    }
  }
  for (const [a, b] of [[-2987.8, 1159.2], [-2986.4, 1161.6]]) {
    const h = ground(a, b)
    g.box(0x1d2224, a, h + 0.75, b, 0.36, 1.5, 0.3, 0.27)
    g.box(0x2e8a4e, a, h + 1.56, b, 0.44, 0.2, 0.36, 0.27)
  }
  for (const [a, b] of [[-2991, 1158.4], [-2969, 1160.6], [-2943, 1166]]) for (let i = 0; i < 10; i++) g.box(i % 2 ? 0x7a5a3a : 0x6b4d31, a + 0.3 * Math.cos(i * 0.628), ground(a, b) + 0.46, b + 0.3 * Math.sin(i * 0.628), 0.03, 0.9, 0.17, -i * 0.628)
  // Boards that tell of the springs, sloping on the wall of the round bed.
  for (const t of [3.02, 2.77, 2.55, 2.35]) {
    const [a, b] = [-2952.7 + 8.9 * Math.cos(t), 1169.3 + 8.9 * Math.sin(t)],
      h = landHere(a, b)
    tube(g, [a, h, b], [a, h + 0.95, b], 0.09, 0x2b3032)
    g.box(0x2b3032, a, h + 1.05, b, 0.06, 0.62, 0.92, -t, 0, -0.75)
    g.box(0x9fb48f, a + 0.045 * Math.cos(t), h + 1.085, b + 0.045 * Math.sin(t), 0.03, 0.52, 0.82, -t, 0, -0.75)
  }
}

/** Somebody in a wheelchair, in white strokes: head, back, seat, leg and the open ring of the wheel. */
function wheelchair(f: Face, x: number, y: number, d: number, size: number) {
  const s = size / 20,
    line = (w: number, ...p: [number, number][]) =>
      p.slice(1).forEach(([a, b], i) => {
        const [m, n] = p[i],
          k = (w * s) / 2 / Math.hypot(a - m, b - n),
          [u, v] = [(a - m) * k, (b - n) * k],
          at = (t: number, h: number) => f.at(x + t, y + h, d)
        f.g.quad(at(m * s - u + v, n * s - v - u), at(a * s + u + v, b * s + v - u), at(a * s + u - v, b * s + v + u), at(m * s - u - v, n * s - v + u), 0xf2f4f2)
      }),
    ring = (from: number, to: number, r: number, a: number, b: number) => Array.from({ length: 10 }, (_, i): [number, number] => [a + r * Math.cos(from + ((to - from) * i) / 9), b + r * Math.sin(from + ((to - from) * i) / 9)])
  line(3.4, [-2.6, 8], [-2.6, 8.6])
  line(2.5, [-2.4, 5], [-2, -1.6], [4, -1.6], [6.2, -7.4], [8.2, -6.8])
  line(1.9, [-2.2, 2], [3.4, 2])
  line(1.9, ...ring(2, 5.75, 5.5, -1.4, -3.4))
}
/** The kerb, yellow where one may not stop, and the bays along it. */
function parking(g: Batch, ground: Ground) {
  for (const o of steps(kerb, 3)) {
    const at = (t: number, d: number, up: number): V => { const [x, z] = [o.x + o.u * t - o.v * d, o.z + o.v * t + o.u * d]; return [x, ground(x, z) + up, z] },
      c = o.x > -3024 && o.x < -2998 ? 0xb8942c : 0xa39c8e
    g.quad(at(-1.48, 0, 0.13), at(1.48, 0, 0.13), at(1.48, 0.22, 0.13), at(-1.48, 0.22, 0.13), c)
    g.quad(at(-1.48, 0, -0.05), at(1.48, 0, -0.05), at(1.48, 0, 0.13), at(-1.48, 0, 0.13), c, 1, 1, 0.8)
  }
  let k = 0
  for (const o of steps(kerb, 2.75, 22)) {
    if (o.x > -2938) break
    const at = (t: number, d: number): V => { const [x, z] = [o.x + o.u * t - o.v * d, o.z + o.v * t + o.u * d]; return [x, ground(x, z) + 0.035, z] }
    for (const [d, e] of [[-0.15, -1.8], [-1.8, -3.5], [-3.5, -5.2]]) g.quad(at(-0.05, d), at(0.05, d), at(0.05, e), at(-0.05, e), 0xc9c8c0)
    if (++k > 4) continue
    const [x, y, z] = at(1.37, 0.5)
    tube(g, [x, y, z], [x, y + 1.7, z], 0.05, 0x8a8f8e)
    for (const s of [1, -1]) {
      const f = wall(g, [x - 0.16 * o.u * s, z - 0.16 * o.v * s], [x + 0.16 * o.u * s, z + 0.16 * o.v * s], y)
      f.plate(0xd8d9d4, 0.16, 1.62, 0.03, 0.34, 0.5)
      f.plate(0x1f4a98, 0.16, 1.56, 0.035, 0.3, 0.3)
      wheelchair(f, 0.16, 1.56, 0.04, 0.26)
    }
  }
}

/** Swings, a dome to climb, two towers with their slides, and the platform and hut of the train. */
function playground(g: Batch, ground: Ground) {
  const y = ([x, z]: Point) => ground(x, z),
    [a, b, dome, c, d, e, h] = playPosts,
    blue = 0x2d5f96
  const [u, v] = [(b[0] - a[0]) / 6.7, (b[1] - a[1]) / 6.7],
    top = (y(a) + y(b)) / 2 + 2.5
  for (const p of [a, b]) for (const s of [-1, 1]) tube(g, [p[0] - v * s * 1.1, y(p) - 0.1, p[1] + u * s * 1.1], [p[0], top, p[1]], 0.09, blue)
  tube(g, [a[0], top, a[1]], [b[0], top, b[1]], 0.1, blue)
  for (let i = 0; i < 4; i++) {
    const s = 1 + i * 1.55,
      sway = i === 2 ? 0.5 : 0.06,
      at = (t: number, up: number, o: number): V => [a[0] + u * t - v * o, up, a[1] + v * t + u * o]
    for (const w of [-0.24, 0.24]) tube(g, at(s + w, top, 0), at(s + w, top - 1.95, sway), 0.018, 0x7d8283)
    g.box(i % 2 ? 0xc79a2a : 0x26292b, ...at(s, top - 1.95, sway), 0.5, 0.05, 0.2, -Math.atan2(v, u))
  }
  for (let i = 0; i < 6; i++) {
    const t = i * 1.047,
      p = (k: number, r: number, up: number): V => [dome[0] + Math.cos(t + k) * r, y(dome) + up, dome[1] + Math.sin(t + k) * r]
    tubes(g, 0.05, 0xb5443a, p(0, 1.7, -0.05), p(0.52, 1.35, 0.9), p(0, 0.75, 1.55), p(0, 0, 1.75))
    tubes(g, 0.05, 0xb5443a, p(1.047, 1.7, -0.05), p(0.52, 1.35, 0.9), p(1.57, 1.35, 0.9))
  }
  for (const [p, q, cloth, slide] of [[c, d, 0xd0a62a, 1.2], [e, h, 0x3f7f56, -2.2]] as [Point, Point, number, number][]) {
    const m: Point = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
      f = y(m),
      r = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2,
      t = Math.atan2(q[1] - p[1], q[0] - p[0]),
      at = (k: number, w: number, up: number): V => [m[0] + Math.cos(t + k) * w, f + up, m[1] + Math.sin(t + k) * w]
    for (let k = 0; k < 4; k++) tube(g, at(k * 1.571, r, -0.1), at(k * 1.571, r, 3.2), 0.12, 0x3b6b58)
    g.box(0x8a7355, m[0], f + 1.35, m[1], r * 1.35, 0.1, r * 1.35, -t + 0.785)
    for (let k = 0; k < 4; k++) {
      const n = g.pos.length / 3
      for (const w of [at(k * 1.571, r * 1.25, 3.1), at((k + 1) * 1.571, r * 1.25, 3.1), at(0, 0, 4.3)]) g.vertex(...w, cloth, 0, 0, 0.85 + 0.1 * (k % 2))
      g.triangle(n, n + 1, n + 2)
      if (k % 2) tube(g, at(k * 1.571, r, 2.2), at((k + 1) * 1.571, r, 2.2), 0.05, 0x3b6b58)
    }
    const [i, j] = [Math.cos(slide), Math.sin(slide)],
      s = (o: number, w: number, up: number): V => [m[0] + i * o - j * w, f + up, m[1] + j * o + i * w]
    g.quad(s(r * 0.65, -0.28, 1.38), s(r * 0.65, 0.28, 1.38), s(r + 2, 0.28, 0.35), s(r + 2, -0.28, 0.35), 0xb23a2e)
    for (const w of [-0.28, 0.28]) g.quad(s(r * 0.65, w, 1.38), s(r + 2, w, 0.35), s(r + 2, w * 1.1, 0.55), s(r * 0.65, w * 1.1, 1.6), 0xc4473a)
    for (let k = 0; k < 4; k++) tube(g, s(-r * 0.65 - 0.12 * (4 - k), -0.3, 0.3 + k * 0.3), s(-r * 0.65 - 0.12 * (4 - k), 0.3, 0.3 + k * 0.3), 0.06, blue)
  }
  // The platform, with its rail, and the round fountain at its end.
  block(g, [[-2902.7, 1137], [-2894, 1136.3], [-2893.8, 1138.6], [-2902.5, 1139.3]], 6.9, 7.42, 0x9a907f, 'cast', 0xa99a86)
  tubes(g, 0.06, iron, [-2902.6, 7.4, 1137.1], [-2902.6, 8.3, 1137.1], [-2894.1, 8.3, 1136.4], [-2894.1, 7.4, 1136.4])
  g.cyl(lime, -2892.9, 7.55, 1134.6, 1.15, 0.6, 0, 0, 14)
  g.cyl(0x2d4a48, -2892.9, 7.86, 1134.6, 0.95, 0.03, 0, 0, 14)
  g.cyl(lime, -2892.9, 8, 1134.6, 0.2, 0.9, 0, 0, 8)
}

/** A stretch moved a hand's breadth away from a middle. */
const outside = (a: Point, b: Point, [x, z]: Point): [Point, Point] => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    [u, v] = [(b[1] - a[1]) / l, (a[0] - b[0]) / l],
    s = u * (a[0] - x) + v * (a[1] - z) > 0 ? 0.02 : -0.02
  return [[a[0] + u * s, a[1] + v * s], [b[0] + u * s, b[1] + v * s]]
}
/** Hatches, counters and names of the small buildings. */
function counters(g: Batch) {
  for (const o of sheds) {
    const p = o.p,
      side = (i: number) => wall(g, p[i], p[(i + 1) % p.length], 0),
      y = Math.max(...p.map(([x, z]) => landHere(x, z)))
    if (o.look === 'grill') {
      // Long side to the car park's walk, and the end towards the gate.
      for (const [i, ts] of [[3, [3, 6.4, 9.8]], [0, [5]]] as [number, number[]][]) {
        const f = wall(g, p[(i + 1) % 4], p[i], 0),
          w = 1
        for (const t of ts) {
          f.plate(0x22282a, t, y + 1.55, 0.03 * w, 2.3, 1.15)
          f.box(0xaeb3b1, t, y + 0.94, 0.18, 2.5, 0.06, 0.4)
          f.box(0x7f8a90, t, y + 2.2, 0.03, 2.5, 0.1, 0.1)
          f.plate(0x3a4a4c, t - 0.55, y + 1.55, 0.045, 0.06, 1.15)
        }
        if (!i) continue
        legend(f, 'CONCESSIONS', f.length / 2, y + 2.75, 0.05, 0.4, 0x1c444a)
      }
      for (const [i, t] of [[1, 6], [2, 2.6]]) {
        const f = wall(g, p[(i + 1) % 4], p[i], 0)
        f.plate(0x596166, t, y + 1.05, 0.03, 1, 2.1)
        for (const u of [t + 2.4, t + 4.6]) {
          f.plate(0x7f8a90, u, y + 2.1, 0.03, 1.3, 0.62)
          for (let j = 0; j < 5; j++) f.box(0x99a2a5, u, y + 1.86 + j * 0.12, 0.05, 1.2, 0.03, 0.06)
        }
      }
      p.forEach((a, i) => face(g, ...outside(a, p[(i + 1) % 4], [-2919.8, 1162.4]), y - 0.6, y + 0.6, 0x9d927d, 'stone'))
    } else if (o.look === 'hut') {
      const f = wall(g, p[1], p[0], 0)
      for (const t of [2, 6, 10.4]) f.plate(0x5a5347, t, y + 1.1, 0.03, 1.1, 2.1)
      for (const t of [4, 8.2]) f.plate(0x2b3032, t, y + 2.2, 0.03, 1.2, 0.4)
    } else if (o.look === 'kiosk') {
      for (let i = 0; i < 4; i++) for (const f of [wall(g, p[(i + 1) % 4], p[i], 0), wall(g, p[i], p[(i + 1) % 4], 0)]) {
        f.plate(0x1f2628, f.m, y + 1.55, 0.03, f.length - 1.3, 0.95)
        f.box(0x8a8374, f.m, y + 1.03, 0.1, f.length - 1.1, 0.07, 0.3)
        if (i === 2) legend(f, 'TICKETS', f.m, y + 2.26, 0.05, 0.28, 0x1c3a40)
      }
    } else if (o.look === 'depot') {
      const f = side(0).at(0, 0, 1)[1] === 0 ? wall(g, p[0], p[1], 0) : side(0),
        [cx, cz] = [(p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2],
        out = f.at(f.m, 0, 1),
        w = Math.hypot(out[0] - cx, out[2] - cz) > Math.hypot(f.at(f.m, 0, 0)[0] - cx, f.at(f.m, 0, 0)[2] - cz) ? f : wall(g, p[1], p[0], 0)
      for (const [t, c] of [[1.1, 0x93a9b8], [2.9, 0xa8573f], [4.3, 0x4d7d66]]) {
        w.plate(0x7d8e9b, t, y + 1.6, 0.02, 1.35, 1.3)
        w.plate(0x20282c, t, y + 1.6, 0.03, 1.2, 1.15)
        for (let i = 0; i < 6; i++) w.plate(i % 2 ? c : 0xb79a4a, t - 0.4 + (i % 3) * 0.38, y + 1.3 + Math.floor(i / 3) * 0.4, 0.04, 0.26, 0.28)
      }
      w.box(0x7d8e9b, 2.7, y + 0.92, 0.2, 5, 0.07, 0.42)
      w.plate(0x7d8e9b, 5.9, y + 1.05, 0.02, 1.05, 2.1)
      w.plate(0x31403f, 5.9, y + 1.35, 0.03, 0.8, 1.3)
      const s = wall(g, [w.at(0.9, 0, 1.3)[0], w.at(0.9, 0, 1.3)[2]], [w.at(5.9, 0, 1.3)[0], w.at(5.9, 0, 1.3)[2]], o.h)
      s.box(0x2a3b8a, s.m, 0.5, 0, s.length, 0.9, 0.06)
      for (const [t, c] of [[0.5, 0xc2357f], [1, 0x6b3fa0], [4, 0x9c3f97], [4.5, 0x2f9fb4]]) s.plate(c, t, 0.5, 0.034, 0.5, 0.88)
      lettering(s, 'ZILKER EAGLE', s.m, 0.5, 0.045, 0.34, 0xe9ecec, undefined, 0.6, true)
      w.plate(0x236453, 3.6, y + 2.42, 0.05, 1.8, 0.31)
      legend(w, 'TICKETS', 3.6, y + 2.42, 0.06, 0.21, 0xf1f3f0)
    }
  }
}

/** Canoes on their racks above the creek, and the hut that lets them. */
function boats(g: Batch, ground: Ground) {
  const p = sheds.find((o) => o.look === 'boats')!.p,
    f = wall(g, p[1], p[0], 0),
    w = Math.abs(f.at(f.m, 0, 1)[2]) > Math.abs(f.at(f.m, 0, 0)[2]) ? f : wall(g, p[0], p[1], 0),
    y = ground(-2646, 1138)
  // The name on the west half, where the surveyed tree before the hut hides least of it.
  const west = w.at(0, 0, 0)[0] < w.at(w.length, 0, 0)[0] ? 1 : -1
  w.plate(0x23282a, w.m + west * 1.2, y + 1.9, 0.03, 2, 1.2)
  w.box(0xa8a294, w.m + west * 1.2, y + 1.25, 0.2, 2.2, 0.07, 0.44)
  w.box(0x1d4c5e, w.m - west * 1.15, y + 2.45, 0.05, 2.4, 1.15, 0.06)
  legend(w, 'BOAT', w.m - west * 1.15, y + 2.72, 0.09, 0.37, 0xf1eee2, 2.15)
  legend(w, 'RENTAL', w.m - west * 1.15, y + 2.19, 0.09, 0.37, 0xf1eee2, 2.15)
  const tones = [0xb23a2e, 0x2f6d4a, 0xc79a2a, 0x9aa1a2, 0x2d5f96]
  for (let i = 0; i < 3; i++)
    for (let k = 0; k < 5; k++) {
      const [x, z] = [-2668 + i * 6.4, 1140 + 0.2 * i],
        h = ground(x, z)
      if (k === 0) for (const s of [-1.5, 1.5]) for (const d of [-0.45, 0.45]) tube(g, [x + s, h - 0.1, z + d], [x + s, h + 2.3, z + d], 0.09, 0x6b563d)
      if (k < 4) for (const s of [-1.5, 1.5]) tube(g, [x + s, h + 0.35 + k * 0.55, z - 0.5], [x + s, h + 0.35 + k * 0.55, z + 0.5], 0.08, 0x6b563d)
      if (k < 4 && dice(i, k, 4) > 0.2) canoe(g, x, h + 0.6 + k * 0.55, z, 0, tones[(i * 2 + k) % 5], -1)
    }
  for (let i = 0; i < 11; i++) {
    const [x, z] = [-2662 + i * 2.3 + dice(i, 8) * 0.8, 1146 + dice(i, 9) * 1.6]
    canoe(g, x, ground(x, z) + (i % 3 ? 0.36 : 0.05), z, 1.35 + 0.35 * dice(i, 7), tones[i % 5], i % 3 ? -1 : 1)
  }
}
/** Five metres of hull: open side up, or down. */
function canoe(g: Batch, x: number, y: number, z: number, turn: number, c: number, up: number) {
  const [u, v] = [Math.cos(turn), Math.sin(turn)],
    ribs = [[-2.4, 0.02, 0.42], [-1.9, 0.24, 0.36], [-0.9, 0.42, 0.32], [0.9, 0.42, 0.32], [1.9, 0.24, 0.36], [2.4, 0.02, 0.42]].map(([a, w, h]) =>
      [[-w, h], [-w * 0.75, 0.04], [w * 0.75, 0.04], [w, h]].map(([b, t]): V => [x + a * u - b * v, y + (up > 0 ? t : -t), z + a * v + b * u])
    )
  for (let i = 1; i < ribs.length; i++) for (let k = 0; k < 3; k++) g.quad(ribs[i - 1][k], ribs[i][k], ribs[i][k + 1], ribs[i - 1][k + 1], c, 1, 1, k === 1 ? 0.8 : 1)
}

/** What the last swimmers left on the grass. */
function left(g: Batch) {
  const tones = [0xb8483c, 0x3f7fa0, 0xd0b04a, 0x6f8f5e, 0xc9c4b6, 0x8a5a86]
  for (const [i, [x, z]] of ([[-2990, 1204.6], [-2975, 1197.4], [-2940, 1187.4], [-2921, 1180.6], [-2903, 1174.8], [-2937, 1232], [-2912, 1229], [-2893, 1226], [-2871, 1221.4], [-2858, 1224.8], [-3030, 1210.6], [-2949, 1191.6]] as Point[]).entries()) {
    const t = dice(i, 1) * 3,
      p = [[-1, -0.45], [1, -0.45], [1, 0.45], [-1, 0.45]].map(([a, b]): V => {
        const [u, v] = [x + a * Math.cos(t) - b * Math.sin(t), z + a * Math.sin(t) + b * Math.cos(t)]
        return [u, foot(u, v) + 0.05, v]
      })
    g.quad(p[0], p[1], p[2], p[3], tones[i % 6])
    if (i % 4 === 0) {
      const h = foot(x + 1.3, z + 0.4)
      g.box(0x2f6d9c, x + 1.3, h + 0.19, z + 0.4, 0.56, 0.36, 0.36, t)
      g.box(0xd9dcd9, x + 1.3, h + 0.4, z + 0.4, 0.58, 0.07, 0.38, t)
    }
  }
  // Rings to float on, one of them still out on the water.
  for (const [x, z, y, c] of [[-2926, 1204, waterline + 0.06, 0xc94f7c], [-2886, 1193, waterline + 0.06, 0xd0a62a], [-2944, 1185.6, 0, 0x3fa0a0]])
    for (let i = 0; i < 12; i++) {
      const p = (k: number): V => [x + Math.cos(k * 0.5236) * 0.42, (y || foot(x, z) + 0.13) + 0.02, z + Math.sin(k * 0.5236) * 0.42]
      tube(g, p(i), p(i + 1), 0.24, i % 3 ? c : 0xe2e0d8)
    }
  // Two folding chairs that look over the water from the south lawn.
  for (const [x, z, t] of [[-2915.4, 1229.6, 0.2], [-2913.8, 1229.9, -0.1]]) {
    const h = foot(x, z)
    g.box(0x2f5f7a, x, h + 0.42, z, 0.52, 0.04, 0.5, t)
    g.box(0x2f5f7a, x + 0.27 * Math.sin(t), h + 0.74, z + 0.27 * Math.cos(t), 0.52, 0.6, 0.04, t, 0.25)
    for (const [a, b] of [[-0.25, -0.24], [0.25, -0.24], [-0.25, 0.24], [0.25, 0.24]]) tube(g, [x + a, h, z - b], [x + a, h + 0.42, z + b], 0.035, 0x9aa1a2)
  }
}

/** Green that the park's own list of trees leaves out. */
export function yardBeds(planting: Planting) {
  // The round bed before the gate, and the banks of the spring.
  for (let i = 0; i < 46; i++) {
    const t = i * 2.399,
      r = 7.6 * Math.sqrt((i + 0.5) / 46),
      [x, z] = [-2952.7 + r * Math.cos(t), 1169.3 + r * Math.sin(t)],
      k = 0.4 + 0.3 * dice(i, 1)
    planting.shrub([x, landHere(x, z) - 0.05, z], k, k * (1.1 + 0.9 * dice(i, 2)))
  }
  for (let i = 0; i < 44; i++) {
    const p = eliza[i % eliza.length],
      q = eliza[(i + 1) % eliza.length],
      t = dice(i, 3),
      [x, z] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t],
      [u, v] = [x + (-2893 - x) * 0.1, z + (1158 - z) * 0.1],
      k = 0.35 + 0.35 * dice(i, 4)
    if (!shapeAt(u, v)) planting.shrub([u, landHere(u, v) - 0.05, v], k, k * 1.5)
  }
  // Ferns and brush in the cracks of the cliff and along its brink.
  for (let i = 0; i < 170; i++) {
    const x = -3108 + 121 * dice(i, 5),
      brink = i % 4,
      z = brink ? 1255.6 + 6.6 * dice(i, 6) : 1249 + 7 * dice(i, 6),
      k = (brink ? 0.75 : 0.3) + 0.6 * dice(i, 7)
    if (!shapeAt(x, z) && !shapeAt(x, z - k)?.floor) planting.shrub([x, landHere(x, z) - 0.1, z], k, k * 1.3)
  }
}
