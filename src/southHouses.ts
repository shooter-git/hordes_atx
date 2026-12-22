import { textured, type Ground } from './brazosFacade'
import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { random } from './mesh'
import { probeWindows } from './windowGrid'
import { boards, sash, shopBay, shell, kit, rail, canopy, awning, sign, black, char, white, type Kit } from './southKit'
import type { Sign } from './southSigns'
import { area, middle, southOf, type South } from './southPlan'
import { isSouthBlock, southBlock, southBlockLayer } from './southBlocks'
import type { Building, Point } from './world'

// Bungalows, cottages, ranch houses and infill boxes for Bouldin, Travis
// Heights and the streets off South Congress. Outline, position and height
// are the City's; roof shape, cladding, windows and porch are inferred.
type Rect = { x0: number; x1: number; z0: number; z1: number }

// Turn the outline square to its longest wall and split it into rectangles,
// largest first, so each wing can carry its own gable.
export function blocksOf(p: Point[]) {
  let long = 0,
    turn = 0
  p.forEach(([x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length],
      l = Math.hypot(X - x, Z - z)
    if (l > long) {
      long = l
      turn = Math.atan2(Z - z, X - x)
    }
  })
  const c = Math.cos(turn),
    s = Math.sin(turn)
  const out = ([a, b]: Point): Point => [a * c - b * s, a * s + b * c]
  const flat = p.map(([x, z]): Point => [x * c + z * s, z * c - x * s])
  const snap = (k: 0 | 1) => {
    const v = flat.map((q) => q[k]).sort((a, b) => a - b),
      groups: number[][] = []
    for (const n of v)
      if (groups.length && n - groups[groups.length - 1][0] < 0.55) groups[groups.length - 1].push(n)
      else groups.push([n])
    return groups.map((g) => (g[0] + g[g.length - 1]) / 2)
  }
  const xs = snap(0),
    zs = snap(1),
    free = new Set<number>()
  let filled = 0
  const inside = (x: number, z: number) => {
    let hit = false
    for (let i = 0; i < flat.length; i++) {
      const [a, b] = flat[i],
        [d, e] = flat[(i + 1) % flat.length]
      if (b > z !== e > z && x < a + ((z - b) / (e - b)) * (d - a)) hit = !hit
    }
    return hit
  }
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < zs.length - 1; j++)
      if (inside((xs[i] + xs[i + 1]) / 2, (zs[j] + zs[j + 1]) / 2)) {
        free.add(i * 64 + j)
        filled += (xs[i + 1] - xs[i]) * (zs[j + 1] - zs[j])
      }
  const square = xs.length < 14 && zs.length < 14 && Math.abs(filled - area(p)) < 0.14 * area(p)
  const parts: Rect[] = []
  while (square && free.size && parts.length < 9) {
    let best: [number, number, number, number] | undefined,
      most = 0
    for (let i = 0; i < xs.length - 1; i++)
      for (let j = 0; j < zs.length - 1; j++) {
        let deep = zs.length
        for (let I = i; I < xs.length - 1; I++) {
          let J = j
          while (J < deep && free.has(I * 64 + J)) J++
          if (J === j) break
          deep = J
          // Favour full wings over slivers.
          const w = xs[I + 1] - xs[i],
            d = zs[J] - zs[j],
            score = w * d * Math.min(1, Math.min(w, d) / 3)
          if (score > most) {
            most = score
            best = [i, j, I + 1, J]
          }
        }
      }
    if (!best) break
    const [i, j, I, J] = best
    for (let a = i; a < I; a++) for (let b = j; b < J; b++) free.delete(a * 64 + b)
    parts.push({ x0: xs[i], x1: xs[I], z0: zs[j], z1: zs[J] })
  }
  return { parts, out, square }
}

const shingle = [0x6b655c, 0x57534e, 0x7a6f61, 0x4b4d50, 0x857b6d, 0x6a5a4c]
const metal = [0xb9bfc0, 0xa7aeb0, 0x8f9a9c, 0x7b4a3c]
const paints = [0xe9e5da, 0xe9e5da, 0xd9d3c2, 0xb7c1ae, 0x9db0a4, 0xd8c88f, 0x8fa9b3, 0x6f8d93, 0xb9a58d, 0xc98f6c, 0x5f6b63, 0x7c8790, 0xe3d7b8, 0x4f5a62]
const brick = [0xa8654b, 0x9c5a44, 0xb98d6d, 0xc7ae8c, 0x8d6650]
const doors = [0x8a2f2a, 0x2f5a63, 0xc58a2f, 0x3c4a35, 0x6b4630, 0x27313a, 0x4a7f8c]
const pick = <T>(a: T[], n: number) => a[n % a.length]

// One gable or hip over a rectangle. `shut` marks ends that run into a taller
// neighbour, where the roof carries on inside it.
function roofOver(
  g: Batch,
  out: (p: Point) => Point,
  r: Rect,
  eave: number,
  slope: number,
  o: { c: number; seam: boolean; hip: boolean; over: number; trim: number; wall?: (f: Face, lo: number, hi: number) => void; skin: number; siding: boolean; near: boolean },
  shut: [boolean, boolean] = [false, false],
  alongX = r.x1 - r.x0 >= r.z1 - r.z0
) {
  const [a0, a1, c0, c1] = alongX ? [r.x0, r.x1, r.z0, r.z1] : [r.z0, r.z1, r.x0, r.x1]
  const mid = (c0 + c1) / 2,
    half = (c1 - c0) / 2,
    peak = eave + half * slope
  const at = (a: number, c: number, y: number): V => {
    const [x, z] = out(alongX ? [a, c] : [c, a])
    return [x, y, z]
  }
  const hip = o.hip && a1 - a0 > 2 * half + 0.6
  // Where an end is shut, run on by half a span to meet the other slope.
  const from = shut[0] ? a0 - half : a0 - (hip ? o.over : 0.35),
    to = shut[1] ? a1 + half : a1 + (hip ? o.over : 0.35)
  const low = eave - o.over * slope,
    th = 0.1
  const r0 = hip && !shut[0] ? a0 + half : from,
    r1 = hip && !shut[1] ? a1 - half : to
  const face = (q: [number, number, number][]) => {
    const k = g.pos.length / 3
    for (const [a, c, y] of q) g.vertex(...at(a, c, y + th), o.c, o.seam ? 1000 + (a - a0 + 40) / 0.42 : 1000.2, o.seam ? 0.5 : y / 0.13)
    for (let i = 1; i < q.length - 1; i++) g.idx.push(k, k + i, k + i + 1)
  }
  const flip = alongX
  for (const s of [-1, 1]) {
    const edge = mid + s * (half + o.over)
    const q: [number, number, number][] = [
      [from, edge, low],
      [to, edge, low],
      [r1, mid, peak],
      [r0, mid, peak],
    ]
    face(s > 0 === flip ? q : q.reverse())
    if (!o.near) continue
    // Fascia and soffit.
    const f: V[] = [at(from, edge, low - 0.12), at(to, edge, low - 0.12), at(to, edge, low + th), at(from, edge, low + th)]
    const inner = mid + s * half
    const u: V[] = [at(from, inner, low - 0.1), at(to, inner, low - 0.1), at(to, edge, low - 0.1), at(from, edge, low - 0.1)]
    if (s > 0 !== flip) {
      f.reverse()
      u.reverse()
    }
    g.quad(f[0], f[1], f[2], f[3], o.trim)
    g.quad(u[0], u[1], u[2], u[3], o.trim, 1, 1, 0.62)
  }
  for (const [end, s] of [
    [0, -1],
    [1, 1],
  ] as const) {
    if (shut[end]) continue
    const a = end ? a1 : a0,
      e = end ? to : from
    if (hip) {
      const q: [number, number, number][] = [
        [e, mid + s * (half + o.over), low],
        [e, mid - s * (half + o.over), low],
        [end ? r1 : r0, mid, peak],
      ]
      face(flip ? q : q.reverse())
      if (o.near) {
        const f = [at(e, mid + s * (half + o.over), low - 0.12), at(e, mid - s * (half + o.over), low - 0.12), at(e, mid - s * (half + o.over), low + th), at(e, mid + s * (half + o.over), low + th)]
        if (!flip) f.reverse()
        g.quad(f[0], f[1], f[2], f[3], o.trim)
      }
      continue
    }
    // Gable wall, lapped or plain, and the two bargeboards.
    const k = g.pos.length / 3
    const tri: V[] = [at(a, mid + s * half, eave), at(a, mid - s * half, eave), at(a, mid, peak)]
    if (!flip) tri.reverse()
    for (const p of tri) g.vertex(...p, o.skin, o.siding ? 1000.2 : 0, o.siding ? p[1] / 0.19 : 0)
    g.idx.push(k, k + 1, k + 2)
    if (!o.near) continue
    for (const t of [-1, 1]) {
      const b: V[] = [at(e, mid + t * (half + o.over), low - 0.14), at(e, mid, peak - 0.14), at(e, mid, peak + th), at(e, mid + t * (half + o.over), low + th)]
      if ((t * s > 0) !== flip) b.reverse()
      g.quad(b[0], b[1], b[2], b[3], o.trim)
    }
    // A louvred vent under the ridge.
    if (half > 2.6) {
      const v = [at(a + s * 0.04, mid + s * 0.28, peak - 1.25), at(a + s * 0.04, mid - s * 0.28, peak - 1.25), at(a + s * 0.04, mid - s * 0.28, peak - 0.65), at(a + s * 0.04, mid + s * 0.28, peak - 0.65)]
      if (!flip) v.reverse()
      g.quad(v[0], v[1], v[2], v[3], o.trim, 1, 1, 0.6)
    }
  }
}
const joined = (r: Rect, q: Rect, end: 0 | 1, alongX: boolean) => {
  // Does this end of r sit against q across most of its width?
  const e = 0.7
  if (alongX) {
    const x = end ? r.x1 : r.x0
    return x > q.x0 - e && x < q.x1 + e && Math.min(r.z1, q.z1) - Math.max(r.z0, q.z0) > 0.6 * (r.z1 - r.z0)
  }
  const z = end ? r.z1 : r.z0
  return z > q.z0 - e && z < q.z1 + e && Math.min(r.x1, q.x1) - Math.max(r.x0, q.x0) > 0.6 * (r.x1 - r.x0)
}

// Every unnamed building south of the lake, by the kind its plan gives.
export function southExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0, lamps?: Batch) {
  const plan = southOf(b.id)
  if (!plan) return
  const start = g.uv.length
  if (isSouthBlock(b.id)) {
    if (near || b.h >= 30) southBlock(b, g, ground, near, lamps)
  } else if (near) southHouse(b, plan, g, ground, near)
  probeWindows(g, start, probe)
}
export function southLayer(b: Building, ground: Ground, layer: { shops?: Batch; signs?: Batch }) {
  const plan = southOf(b.id)
  if (!plan) return
  if (isSouthBlock(b.id)) southBlockLayer(b, ground, layer)
  else southShop(b, plan, ground, layer)
}
export const southDisplays = (b: Building, shops: Batch, ground: Ground) => southLayer(b, ground, { shops })

export function southHouse(b: Building, plan: South, g: Batch, ground: Ground, near: boolean) {
  const k = kit({ g, ground, near })
  if (plan.kind === 'shop') return parade(k, b, plan)
  const { kind, seed, front } = plan
  const y = ground(...middle(b.p)),
    rnd = random(seed)
  const { parts, out, square } = blocksOf(b.p)
  const size = area(b.p),
    main = parts[0]
  const span = main ? Math.min(main.x1 - main.x0, main.z1 - main.z0) : 0
  const high = plan.top - y
  const guess = (kind === 'house' && high > 7.4 && rnd() < 0.42) || (kind === 'flats' && high > 10.5 && rnd() < 0.6)
  // Where the flight saw the roof, its fall from ridge to eave decides.
  const boxy = !square || (plan.relief < 0 ? guess : plan.relief < 0.75)
  let slope = kind === 'shed' ? 0.3 : plan.relief > 0 ? Math.min(0.85, Math.max(0.2, (plan.relief * 1.25) / (span / 2 || 1))) : 0.34 + 0.34 * rnd()
  const least = kind === 'shed' ? 1.9 : 2.55
  slope = Math.max(0.09, Math.min(slope, (high - least) / (span / 2 || 1), (high * 0.46) / (span / 2 || 1)))
  const eave = boxy ? y + high : y + high - (span / 2) * slope
  const wallHigh = eave - y
  const floors = Math.max(1, Math.round((wallHigh - 0.2) / (kind === 'flats' ? 2.95 : 3.05)))
  const lap = kind === 'shed' ? 1 : boxy ? 0.45 : kind === 'flats' ? 0.3 : 0.7
  const siding = rnd() < lap,
    masonry = !siding && rnd() < (boxy ? 0.2 : 0.75)
  const c = masonry ? pick(brick, seed >>> 4) : boxy && rnd() < 0.5 ? pick([white, char, 0xd6cfbf, 0x6d7678, 0xb5a58c], seed >>> 5) : pick(paints, seed >>> 3)
  const trim = c === paints[0] || c === white ? pick([0xf2efe6, 0x4c5a55, 0x55626b], seed >>> 7) : 0xeeeae0
  const seam = kind !== 'flats' && rnd() < 0.34,
    tile = seam ? pick(metal, seed >>> 9) : pick(shingle, seed >>> 9)
  const deck = kind === 'shed' ? 0.1 : 0.32 + 0.3 * rnd()
  const face = (f: Face, lo: number, hi: number, t = f.m, w = f.length, d = 0) => {
    if (siding) boards(f, c, lo, hi, t, w, d)
    else textured(f, c, t, lo, hi, d, w, masonry)
  }
  const n = b.p.length
  for (let i = 0; i < n; i++) {
    const p = b.p[i],
      q = b.p[(i + 1) % n],
      f = wall(g, p, q, 0)
    if (f.length < 0.05) continue
    const low = Math.min(ground(...p), ground(...q)) - 0.6
    const isFront = i === front && kind === 'house'
    const porch = isFront && f.length > 5.4 && (rnd() < 0.8 || !boxy)
    const pw = porch ? Math.min(f.length * (0.45 + 0.2 * rnd()), 7) : 0,
      p0 = porch ? (seed & 1 ? 0.35 : f.length - pw - 0.35) : 0,
      top = Math.min(eave, y + deck + 2.62)
    g.quad(f.at(0, low, 0.03), f.at(f.length, low, 0.03), f.at(f.length, y + deck, 0.03), f.at(0, y + deck, 0.03), masonry ? c : 0x837d73, 1, 1, 0.75)
    if (porch) {
      if (p0 > 0.4) face(f, y + deck, eave, p0 / 2, p0)
      const rest = f.length - p0 - pw
      if (rest > 0.4) face(f, y + deck, eave, f.length - rest / 2, rest)
      else if (rest > 0) face(f, y + deck, eave, f.length - rest / 2, rest)
      if (p0 <= 0.4) face(f, y + deck, eave, p0 / 2, p0)
      if (eave - top > 0.1) face(f, top, eave, p0 + pw / 2, pw)
      veranda(k, f, p0, pw, y + deck, top, c, trim, face, pick(doors, seed >>> 11), rnd() < 0.5)
    } else face(f, y + deck, eave)
    if (near && kind !== 'shed') {
      // Corner boards.
      if (siding) for (const t of [0.07, f.length - 0.07]) f.plate(trim, t, (y + deck + eave) / 2, 0.035, 0.14, wallHigh - deck)
      if (boxy) f.plate(char, f.m, eave - 0.09, 0.07, f.length + 0.14, 0.2)
    }
    if (kind === 'shed') {
      if (i === front && f.length > 1.8) f.plate(trim, f.m, y + 1.05, 0.03, Math.min(2.4, f.length * 0.6), 2)
      continue
    }
    if (f.length < 1.5) continue
    const wide = boxy ? 1.5 : 0.95,
      step = kind === 'flats' ? 2.9 : boxy ? 3.6 : 3.1
    const m = Math.max(1, Math.floor(f.length / step))
    for (let s = 0; s < floors; s++) {
      const base = y + deck + s * ((wallHigh - deck) / floors)
      const high = Math.min(1.45, (wallHigh - deck) / floors - 1.15)
      if (high < 0.5) continue
      for (let j = 0; j < m; j++) {
        const t = ((j + 0.5) * f.length) / m
        if (porch && s === 0 && t > p0 - 0.6 && t < p0 + pw + 0.6) continue
        if (rnd() < (isFront ? 0.04 : kind === 'flats' ? 0.08 : 0.24)) continue
        const w = Math.min(wide * (rnd() < 0.24 ? 1.9 : 1), f.length / m - 0.5)
        if (w < 0.45) continue
        sash(k, f, t, base + 0.88, w, high, { frame: boxy ? black : trim, cols: w > 1.5 ? 2 : 1, rows: boxy ? 1 : 2, d: 0.02 })
        // Outbreak: a few ground-floor windows are boarded from inside.
        if (near && s === 0 && rnd() < 0.09)
          for (let l = 0; l < 3; l++) f.box(0x9a7a52, t, base + 1.05 + l * 0.42, 0.11, w + 0.4, 0.2, 0.04, 0, 0.06 * (rnd() - 0.5) * 4)
        if (kind === 'flats' && s > 0 && j % 3 === 1) {
          f.box(0x8a857b, t, base - 0.02, 0.55, 2.3, 0.14, 1.1)
          rail(k, f, t - 1.12, t + 1.12, base + 0.05, 1.05, char)
        }
      }
    }
    if ((i === front && !porch) || (kind === 'flats' && i === front)) {
      const t = f.length * (0.35 + 0.3 * rnd())
      f.plate(trim, t, y + deck + 1.08, 0.075, 1.2, 2.24)
      f.plate(pick(doors, seed >>> 11), t, y + deck + 1.03, 0.09, 0.96, 2.06)
      f.box(0x9a948a, t, y + deck / 2 - 0.12, 0.55, 1.7, deck + 0.3, 1.1)
      if (near) f.box(boxy ? char : trim, t, y + deck + 2.45, 0.55, 1.9, 0.1, 1.1, 0.08)
    }
  }
  if (boxy) {
    g.cap(b.p, eave, 0xbab6ad)
    return
  }
  const o = { c: tile, seam, hip: rnd() < (kind === 'flats' ? 0.7 : 0.3), over: kind === 'shed' ? 0.15 : 0.45, trim, skin: masonry ? pick(paints, seed >>> 13) : c, siding: siding || masonry, near }
  parts.forEach((r, i) => {
    const alongX = r.x1 - r.x0 >= r.z1 - r.z0,
      narrow = Math.min(r.x1 - r.x0, r.z1 - r.z0)
    if (i > 0 && narrow < 2.2) {
      const ring = ([[r.x0, r.z0], [r.x0, r.z1], [r.x1, r.z1], [r.x1, r.z0]] as Point[]).map(out)
      g.cap(ring, eave - 0.05, tile)
      return
    }
    // A wing's ridge runs out from the block it leans on.
    let along = alongX
    if (i > 0)
      for (const q of parts.slice(0, i)) {
        if (joined(r, q, 0, true) || joined(r, q, 1, true)) along = narrow < 7 ? true : alongX
        else if (joined(r, q, 0, false) || joined(r, q, 1, false)) along = narrow < 7 ? false : alongX
        else continue
        break
      }
    const others = parts.slice(0, i)
    roofOver(g, out, r, eave, slope, o, [others.some((q) => joined(r, q, 0, along)), others.some((q) => joined(r, q, 1, along))], along)
  })
  // Flat cover under the eaves keeps light from showing where wings meet.
  if (parts.length > 1) g.cap(b.p, eave - 0.06, tile)
  if (near && kind === 'house' && rnd() < 0.3 && size > 90 && main) {
    const [x, z] = out([main.x0 + (main.x1 - main.x0) * 0.32, main.z0 + (main.z1 - main.z0) * 0.62])
    g.box(0x8f5a45, x, y + high - 0.1, z, 0.6, 1.7, 0.85, rnd())
  }
}

// A porch cut into the front of the house. Collision stays on the City
// outline, so it is closed by its rail and a gate across the steps.
function veranda(
  k: Kit,
  f: Face,
  t0: number,
  w: number,
  floor: number,
  top: number,
  c: number,
  trim: number,
  face: (f: Face, lo: number, hi: number, t?: number, w?: number, d?: number) => void,
  door: number,
  brickPiers: boolean
) {
  const deep = 1.7,
    g = k.g,
    t1 = t0 + w
  face(f, floor, top, t0 + w / 2, w, -deep)
  g.quad(f.at(t0, floor, 0.06), f.at(t1, floor, 0.06), f.at(t1, floor, -deep), f.at(t0, floor, -deep), 0x8c8276)
  g.quad(f.at(t0, top, -deep), f.at(t1, top, -deep), f.at(t1, top, 0), f.at(t0, top, 0), 0xc6d6d4, 1, 1, 0.7)
  g.quad(f.at(t0, floor, 0), f.at(t0, floor, -deep), f.at(t0, top, -deep), f.at(t0, top, 0), c, 1, 1, 0.75)
  g.quad(f.at(t1, floor, -deep), f.at(t1, floor, 0), f.at(t1, top, 0), f.at(t1, top, -deep), c, 1, 1, 0.75)
  const step = t0 + w * 0.36
  f.plate(trim, step, floor + 1.08, 0.03 - deep, 1.18, 2.2)
  f.plate(door, step, floor + 1.03, 0.045 - deep, 0.94, 2.04)
  sash(k, f, t0 + w * 0.72, floor + 0.75, Math.min(1.7, w * 0.3), 1.35, { frame: trim, cols: 2, rows: 2, d: 0.03 - deep })
  const n = w > 5 ? 3 : 2
  for (let i = 0; i <= n; i++) {
    const t = t0 + 0.12 + ((w - 0.24) * i) / n
    if (brickPiers) {
      f.box(0x9c6048, t, floor + 0.5, -0.17, 0.42, 1, 0.36)
      f.box(trim, t, (floor + 1 + top) / 2, -0.17, 0.2, top - floor - 1, 0.2)
    } else f.box(trim, t, (floor + top) / 2, -0.12, 0.14, top - floor, 0.14)
  }
  f.box(trim, t0 + w / 2, top - 0.12, -0.12, w, 0.22, 0.16)
  if (!k.near) return
  for (const h of [0.14, 0.86]) f.box(trim, t0 + w / 2, floor + h, -0.1, w, 0.06, 0.06)
  for (let t = t0 + 0.3; t < t1 - 0.1; t += 0.42) f.plate(trim, t, floor + 0.5, -0.08, 0.05, 0.7)
  for (let i = 0; i < 2; i++) {
    const h = (floor - soilAt(k, f, step)) * (1 - i * 0.5)
    if (h > 0.08) f.box(0x9a948a, step, floor - h - 0.02 + h / 2, 0.22 + i * 0.32, 1.3, h, 0.34)
  }
}
const soilAt = (k: Kit, f: Face, t: number) => {
  const [x, , z] = f.at(t, 0, 0.5)
  return k.ground(x, z)
}

// ---- single-storey shops on the busy streets --------------------------
const fascia: { c: number; brick?: boolean; trim: number; tent: number[] }[] = [
  { c: 0xe7e2d6, trim: 0x2f6f73, tent: [0x2f6f73] },
  { c: 0x3d4347, trim: 0xd9a441, tent: [0xd9a441, 0xf0e8d6] },
  { c: 0xa65f47, brick: true, trim: 0xe5dcc8, tent: [0x3c5b49] },
  { c: 0xd9b26a, trim: 0x8a3f2c, tent: [0x8a3f2c, 0xf0e8d6] },
  { c: 0x7fa39b, trim: 0xf0ead9, tent: [0xf0ead9] },
  { c: 0xb79f82, brick: true, trim: 0x3a3d3f, tent: [0x3a3d3f] },
  { c: 0xc9705a, trim: 0xf0ead9, tent: [0xf0ead9, 0x5f8f8c] },
  { c: 0xf0ece2, brick: true, trim: 0x23262a, tent: [0x23262a, 0xf0ece2] },
]
const trades: Sign[] = ['tires', 'market', 'donuts', 'cafe', 'bikes', 'grocery', 'barbecue', 'lease', 'vintage', 'records', 'liquor', 'books']
function parade(k: Kit, b: Building, plan: South) {
  const y = k.ground(...middle(b.p)),
    s = pick(fascia, plan.seed),
    top = Math.max(y + 3.6, plan.top)
  if (!k.shops && !k.signs) shell(k, [b.p, null, top], { c: s.c, brick: s.brick, cope: s.trim, curb: 0.6 })
  const n = b.p.length
  for (let i = 0; i < n; i++) {
    const f = wall(k.g, b.p[i], b.p[(i + 1) % n], 0)
    if (f.length < 3) continue
    const main = i === plan.front
    // Glass on the street and one bay round the corner; the rest is blank.
    const next = i === (plan.front + 1) % n || i === (plan.front + n - 1) % n
    if (!main && !next) {
      if (f.length > 6 && !k.shops && !k.signs) sash(k, f, f.m, y + 1.6, 1.2, 0.8, { frame: char, cols: 2 })
      continue
    }
    const head = Math.min(top - 0.7, y + 3.05)
    if (head - y < 2.2) continue
    const bays = Math.max(1, main ? Math.round((f.length - 0.8) / 3.1) : 1),
      w = main ? (f.length - 0.8) / bays : Math.min(3, f.length - 0.8)
    for (let j = 0; j < bays; j++) {
      const t = 0.4 + w * j
      shopBay(k, f, t + 0.16, t + w - 0.16, head, { kind: (plan.seed >>> 3) % 6, frame: s.trim === 0xf0ead9 ? white : black, door: main && j === (plan.seed >>> 6) % bays, bulkColor: s.trim })
    }
    if (!main) continue
    if (plan.seed & 16) awning(k, f, 0.3, f.length - 0.3, head + 0.35, 1.2, s.tent, 0.6)
    else canopy(k, f, 0.2, f.length - 0.2, head + 0.3, 1.5, s.trim)
    sign(k, f, pick(trades, plan.seed >>> 8), f.m, (head + 0.45 + top) / 2, 0.08, Math.min(f.length * 0.6, 4.4), Math.min(0.75, top - head - 0.6), true)
  }
}
// The same shop for the interior and sign passes.
export function southShop(b: Building, plan: South, ground: Ground, layer: { shops?: Batch; signs?: Batch }) {
  if (plan.kind === 'shop') parade(kit({ ...layer, ground }), b, plan)
}
