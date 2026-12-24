import * as T from 'three'
import { bankWall, byLamar, crossingAt, crossings, eastBank, eastWall, inLamar, lamarAt, lamarDip, lamarGrade, westBank, westWall } from './lamarPlan'
import { Batch, type V } from './mesh'

// What stands in the North Lamar dip: its walls and their paintings, the
// railway's steel bridge with the path beside the track, and the concrete
// bridge of West Third Street. Plan and levels are surveyed (lamarPlan.ts);
// member sizes and finishes are estimates from dated street photographs. The
// paintings are designs of our own in the colours of the ones there: see
// docs/lamar-underpass.md.
const cast = 0xb3ab9c,
  castShade = 0x8f887b,
  walk = 0xb5afa2,
  coping = 0xc2baa9,
  steel = 0x5b5550,
  steelShade = 0x453f3b,
  rail = 0x3c4042,
  ballast = 0x8a8378,
  tie = 0x5d5146,
  yellow = 0xd2a43a

// The 10 m squares of terrain redrawn at 1 m, so the ground can turn sharply
// behind the walls. One box to a 30 m row.
export const lamarPatches: [number, number, number, number][] = []
const fine = new Set<string>()
const key = (x: number, z: number) => Math.floor(x / 10) + ',' + Math.floor(z / 10)
for (let top = 480; top < 680; top += 30) {
  const xs: number[] = []
  const mark = (s: number, d: number) => {
    const [x, z] = lamarAt(s, d)
    if (z > top - 3 && z < top + 33) xs.push(x)
  }
  for (let s = westWall.from - 3; s <= westWall.to + 3; s += 2) mark(s, westWall.at(s))
  for (let s = eastWall.from; s <= eastWall.to + 3; s += 2) mark(s, eastWall.at(s))
  for (let d = bankWall.from; d <= bankWall.to + 2; d += 2) mark(bankWall.s, d)
  if (!xs.length) continue
  const left = Math.floor((Math.min(...xs) - 4) / 10) * 10,
    right = Math.ceil((Math.max(...xs) + 4) / 10) * 10
  lamarPatches.push([left, top, right, top + 30])
  for (let x = left; x < right; x += 10) for (let z = top; z < top + 30; z += 10) fine.add(key(x, z))
}
export const refineLamar = (x: number, z: number) => {
  for (let i = 0; i <= 30; i += 10) for (let j = 0; j <= 30; j += 10) if (byLamar(x + i, z + j)) return true
  return false
}
/** Soil under the paving. It steps down behind the walls' faces, out of sight. */
export function lamarSoil(x: number, z: number, dem: number, recess: number) {
  const [s, d] = inLamar(x, z),
    behind = 1.55
  let y = lamarGrade(x, z, dem + recess)
  if (s > westWall.from && s < westWall.to && d <= westWall.at(s) && d > westWall.at(s) - behind) y = lamarDip(s)
  else if (s > eastWall.from && s < eastWall.to && d >= eastWall.at(s) && d < eastWall.at(s) + behind) y = lamarDip(s)
  else if (s >= bankWall.s && s < bankWall.s + behind && d >= bankWall.from && d < bankWall.to) y = eastBank(bankWall.s - 1, d)
  // Meet the coarse ground where the fine squares end.
  const fx = x - Math.floor(x / 10) * 10,
    fz = z - Math.floor(z / 10) * 10
  let edge = 9
  for (const [i, j, far] of [[-1, 0, fx], [1, 0, 10 - fx], [0, -1, fz], [0, 1, 10 - fz]] as const)
    if (far < edge && !fine.has(key(x + i * 10, z + j * 10))) edge = far
  return dem + (y - recess - dem) * Math.min(1, edge / 2)
}

const at = (s: number, d: number, y: number): V => {
  const [x, z] = lamarAt(s, d)
  return [x, y, z]
}
/** A piece of deck: t along the street, square to the skewed edge. */
const on = (k: number, t: number, d: number, y: number): V => {
  const [x, z] = crossingAt(crossings[k], t, d)
  return [x, y, z]
}
const stations = (a: number, b: number, step: number) => {
  const n = Math.max(1, Math.ceil((b - a) / step))
  return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n)
}
function bar(g: Batch, a: V, b: V, w: number, h: number, tint: number) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2]
  g.box(tint, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, w, h, Math.hypot(x, y, z) + 0.01, Math.atan2(x, z), -Math.atan2(y, Math.hypot(x, z)))
}
/** Posts and three rails on a run of points along a kerb. */
function railing(g: Batch, run: V[]) {
  run.forEach((p, i) => {
    g.box(rail, p[0], p[1] + 0.5, p[2], 0.07, 1, 0.07)
    if (i) for (const h of [0.35, 0.66, 0.98]) bar(g, [run[i - 1][0], run[i - 1][1] + h, run[i - 1][2]], [p[0], p[1] + h, p[2]], 0.06, 0.06, rail)
  })
}

// One painted panel: a ground colour with hills or water along the foot, and
// a flower or a sun on some. Drawn from the panel's number alone.
const grounds = [0x3f9fb8, 0x4fb0c4, 0x2f7f9f, 0x57b7bd, 0x3a8fae, 0xd9845f, 0x6a6fa8]
const lows = [0x24557c, 0x2d6a6f, 0x8a4a78, 0x3d7f63, 0xc9604f]
const blooms = [0xf0a9a0, 0xf3d27a, 0xe5788d, 0xf4e6d2, 0xf2924e]
function painting(g: Batch, n: number, p: (t: number, h: number, off: number) => V, tall: number) {
  const mix = Math.imul(n + 11, 2654435761) >>> 0
  const pick = (list: number[], shift: number) => list[((mix >>> shift) & 255) % list.length]
  g.quad(p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0), pick(grounds, 3))
  if (tall < 0.9) return
  const low = pick(lows, 9),
    crest = (t: number) => 0.2 + 0.1 * Math.sin(t * Math.PI * 2 + (mix & 7))
  for (let i = 0; i < 6; i++) {
    const [a, b] = [i / 6, (i + 1) / 6]
    g.quad(p(a, 0, 0.012), p(b, 0, 0.012), p(b, crest(b), 0.012), p(a, crest(a), 0.012), low)
  }
  if (tall < 1.8 || mix % 3 === 0) return
  // Petals round a middle, in metres so the flower stays round.
  const cx = 0.3 + ((mix >>> 13) & 15) / 38,
    cy = 0.6,
    r = Math.min(1.15, tall * 0.27),
    petals = 5 + ((mix >>> 18) & 3),
    tint = pick(blooms, 21)
  const q = (x: number, y: number, off: number) => p(cx + x / 4, cy + y / tall, off)
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2 + (mix & 3),
      w = Math.PI / petals
    const ray = (turn: number, far: number) => q(Math.cos(a + turn) * r * far, Math.sin(a + turn) * r * far, 0.022)
    g.quad(q(0, 0, 0.022), ray(-w * 0.8, 0.66), ray(0, 1), ray(w * 0.8, 0.66), tint)
  }
  const hub = Array.from({ length: 6 }, (_, i) => q(Math.cos((i * Math.PI) / 3) * r * 0.26, Math.sin((i * Math.PI) / 3) * r * 0.26, 0.03))
  g.quad(hub[0], hub[1], hub[2], hub[3], 0x6b3f2a)
  g.quad(hub[0], hub[3], hub[4], hub[5], 0x6b3f2a)
}

const under = (s: number, d: number) => crossings.some((c) => s + 0.085 * d > c.from && s + 0.085 * d < c.to)
function sideWall(g: Batch, side: -1 | 1) {
  const wall = side < 0 ? westWall : eastWall,
    bank = (s: number, d: number) => (side < 0 ? westBank(s, Math.min(d, -16)) : eastBank(s, Math.max(d, 8)))
  // Panels end where a bridge begins, so its parapet stands clear of the ends.
  const cuts = [wall.from, ...crossings.flatMap((c) => [c.from, c.to].map((t) => t - 0.085 * wall.at(t))), wall.to]
  for (let k = 1; k < cuts.length; k++) {
    const open = !under((cuts[k - 1] + cuts[k]) / 2, wall.at(cuts[k])),
      row = stations(cuts[k - 1], cuts[k], 4),
      run: V[] = []
    row.forEach((s, i) => {
      const top = (t: number) => bank(t, wall.at(t)) + (open ? 0.42 : -0.05)
      run.push(at(s, wall.at(s) + side * 0.22, top(s)))
      if (!i) return
      const a = row[i - 1],
        S = (t: number) => a + (s - a) * t
      const foot = (t: number) => lamarDip(S(t)) - 0.15
      // Painted left to right as seen from the road.
      const p = (t: number, h: number, off: number) => {
        const q = side > 0 ? 1 - t : t
        return at(S(q), wall.at(S(q)) - side * (0.01 + off), foot(q) + (top(S(q)) - foot(q)) * h)
      }
      painting(g, Math.round(a) + (side > 0 ? 500 : 0), p, top(s) - foot(1))
      // The parapet's back and top, and the paved strip behind it.
      const back = (t: number) => at(t, wall.at(t) + side * 0.45, top(t)),
        low = (t: number) => at(t, wall.at(t) + side * 0.45, bank(t, wall.at(t)) - 0.4)
      if (open) {
        g.quad(at(a, wall.at(a) - side * 0.08, top(a)), at(s, wall.at(s) - side * 0.08, top(s)), back(s), back(a), coping)
        g.quad(low(a), low(s), back(s), back(a), cast)
      }
      const far = (t: number, d: number) => at(t, wall.at(t) + side * d, bank(t, wall.at(t) + side * d) + 0.055)
      if (open) g.quad(far(a, 0.4), far(s, 0.4), far(s, 3.1), far(a, 3.1), walk)
    })
    if (open) railing(g, run.flatMap((p, i) => (i ? [[(p[0] + run[i - 1][0]) / 2, (p[1] + run[i - 1][1]) / 2, (p[2] + run[i - 1][2]) / 2] as V, p] : [p])))
  }
}
/** The wall across the lots where the railway's bank ends. */
function bankEnd(g: Batch) {
  const row = stations(bankWall.from, bankWall.to, 4),
    s = bankWall.s,
    top = (d: number) => eastBank(s + 1, Math.max(8, d)) + 0.3,
    foot = (d: number) => eastBank(s - 1, Math.max(8, d)) - 0.3
  row.forEach((d, i) => {
    if (!i) return
    const a = row[i - 1]
    g.quad(at(s, a, foot(a)), at(s, d, foot(d)), at(s, d, top(d)), at(s, a, top(a)), i % 2 ? cast : 0xaaa293)
    g.quad(at(s, a, top(a)), at(s, d, top(d)), at(s + 0.45, d, top(d)), at(s + 0.45, a, top(a)), coping)
    g.quad(at(s + 0.45, a, top(a) - 0.7), at(s + 0.45, d, top(d) - 0.7), at(s + 0.45, d, top(d)), at(s + 0.45, a, top(a)), cast)
    g.quad(at(s + 0.4, a, top(a) - 0.25), at(s + 0.4, d, top(d) - 0.25), at(s + 3.1, d, top(d) - 0.25), at(s + 3.1, a, top(a) - 0.25), walk)
  })
  railing(g, stations(bankWall.from, bankWall.to, 2.2).map((d) => at(s + 0.22, d, top(d))))
}

const ends = (k: number): [number, number] => {
  const m = (crossings[k].from + crossings[k].to) / 2
  return [westWall.at(m), eastWall.at(m)]
}
function parapets(g: Batch, k: number) {
  const c = crossings[k],
    [a, b] = ends(k)
  for (const t of [c.from + 0.16, c.to - 0.16]) {
    bar(g, on(k, t, a, c.y - 0.05), on(k, t, b, c.y - 0.05), 0.32, 0.95, cast)
    railing(g, stations(a, b, 2.1).map((d) => on(k, t, d, c.y + 0.42)))
  }
}
/** Steel girders and ribs over an arcaded pier. The track keeps north. */
function railBridge(g: Batch) {
  const c = crossings[0],
    [a, b] = ends(0),
    width = c.to - c.from,
    mid = (c.from + c.to) / 2,
    pier = -3.85
  bar(g, on(0, mid, a, c.y - 0.2), on(0, mid, b, c.y - 0.2), width - 0.3, 0.36, steelShade)
  for (const t of stations(c.from + 0.45, c.to - 0.45, 1.8)) bar(g, on(0, t, a, c.y - 0.88), on(0, t, b, c.y - 0.88), 0.32, 1, steel)
  for (const d of stations(a + 0.8, b - 0.8, 1.7)) bar(g, on(0, c.from + 0.4, d, c.y - 0.62), on(0, c.to - 0.4, d, c.y - 0.62), 0.16, 0.5, steelShade)
  // The pier: four posts and round arches between them.
  const foot = lamarDip(mid) - 0.3,
    head = c.y - 1.4,
    posts = [c.from + 0.55, c.from + 3.4, c.to - 3.4, c.to - 0.55],
    turn = Math.atan2(...((p, q) => [q[0] - p[0], q[2] - p[2]] as [number, number])(on(0, c.from, pier, 0), on(0, c.to, pier, 0)))
  for (const t of posts) {
    const [x, , z] = on(0, t, pier, 0)
    g.box(cast, x, (foot + head) / 2, z, 1.05, head - foot, 0.95, turn)
  }
  for (let i = 1; i < posts.length; i++) {
    const [l, r] = [posts[i - 1] + 0.47, posts[i] - 0.47],
      spring = head - 0.7 - (r - l) / 2,
      arch = (q: number) => spring + Math.sqrt(Math.max(0, 1 - (2 * q - 1) ** 2)) * ((r - l) / 2)
    for (let j = 0; j < 8; j++) {
      const [p, q] = [j / 8, (j + 1) / 8].map((v) => 0.5 - 0.5 * Math.cos(Math.PI * v)),
        [s, t] = [l + (r - l) * p, l + (r - l) * q]
      for (const o of [-0.52, 0.52]) g.quad(on(0, s, pier + o, arch(p)), on(0, t, pier + o, arch(q)), on(0, t, pier + o, head), on(0, s, pier + o, head), cast)
      g.quad(on(0, s, pier - 0.52, arch(p)), on(0, t, pier - 0.52, arch(q)), on(0, t, pier + 0.52, arch(q)), on(0, s, pier + 0.52, arch(p)), castShade)
    }
  }
  const beam = [on(0, c.from + 0.02, pier, head + 0.12), on(0, c.to - 0.02, pier, head + 0.12)] as const
  bar(g, beam[0], beam[1], 1.35, 0.3, coping)
  parapets(g, 0)
  // Ballast and track carry on over the banks; the path has its own slab.
  const track = 149.6,
    level = (t: number, d: number) => (d > a && d < b ? c.y : d < 0 ? westBank(t - 0.085 * d, Math.min(-16, d)) : eastBank(t - 0.085 * d, Math.max(8, d)))
  const across = [...stations(-43, a, 3), ...stations(a, b, 3).slice(1), ...stations(b, 43, 3).slice(1)]
  for (let i = 1; i < across.length; i++) {
    const [d, D] = [across[i - 1], across[i]],
      sheet = (t: number, T: number, up: number, tint: number) =>
        g.quad(on(0, t, d, level(t, d) + up), on(0, t, D, level(t, D) + up), on(0, T, D, level(T, D) + up), on(0, T, d, level(T, d) + up), tint)
    const over = d >= a - 0.01 && D <= b + 0.01
    sheet(over ? 146 : 147.7, 151.5, 0.05, ballast)
    if (over) sheet(142.6, 146, 0.045, walk)
    for (const t of [track - 0.75, track + 0.75]) bar(g, on(0, t, d, level(t, d) + 0.17), on(0, t, D, level(t, D) + 0.17), 0.08, 0.13, 0x6f6259)
  }
  for (const d of stations(-42.8, 42.8, 0.72)) bar(g, on(0, track - 1.3, d, level(track, d) + 0.06), on(0, track + 1.3, d, level(track, d) + 0.06), 0.24, 0.12, tie)
}
/** A concrete slab on round columns, with the footway on its south side. */
function thirdBridge(g: Batch, road: Batch) {
  const c = crossings[1],
    [a, b] = ends(1),
    mid = (c.from + c.to) / 2,
    width = c.to - c.from,
    foot = lamarDip(mid) - 0.3
  bar(g, on(1, mid, a, c.y - 0.42), on(1, mid, b, c.y - 0.42), width - 0.2, 0.7, castShade)
  bar(g, on(1, c.from + 0.6, -3.85, c.y - 1.1), on(1, c.to - 0.6, -3.85, c.y - 1.1), 1.1, 0.7, cast)
  for (const t of stations(c.from + 1.3, c.to - 1.3, 3)) {
    const [x, , z] = on(1, t, -3.85, 0)
    g.cyl(cast, x, (foot + c.y - 1.3) / 2, z, 0.42, c.y - 1.3 - foot, 0, 0, 12)
  }
  parapets(g, 1)
  // From one frontage street to the other, over the banks at both ends.
  const row = [-20, a, ...stations(a, b, 4).slice(1), 11],
    level = (t: number, d: number) => (d >= a && d <= b ? c.y : lamarGrade(...crossingAt(c, t, d), c.y))
  for (let i = 1; i < row.length; i++) {
    const [d, D] = [row[i - 1], row[i]]
    const k = road.pos.length / 3
    for (const [t, q] of [[158.3, d], [158.3, D], [166.3, D], [166.3, d]]) {
      const [x, y, z] = on(1, t, q, level(t, q) + 0.073)
      road.vertex(x, y, z, 0xededef, x / 6, z / 6)
    }
    road.idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    if (d < a - 0.01 || D > b + 0.01) continue
    bar(g, on(1, 157.3, d, c.y + 0.1), on(1, 157.3, D, c.y + 0.1), 2, 0.2, walk)
    bar(g, on(1, 166.7, d, c.y + 0.1), on(1, 166.7, D, c.y + 0.1), 0.8, 0.2, walk)
    for (const t of [162.15, 162.45]) {
      const line = (u: number, q: number) => on(1, t + u, q, c.y + 0.09)
      g.quad(line(-0.05, d), line(-0.05, D), line(0.05, D), line(0.05, d), yellow)
    }
  }
}

export function lamarUnderpass(asphalt: T.Material) {
  const g = new Batch(),
    road = new Batch()
  sideWall(g, -1)
  sideWall(g, 1)
  bankEnd(g)
  railBridge(g)
  thirdBridge(g, road)
  const group = new T.Group()
  group.name = 'North Lamar underpass'
  const deck = road.mesh(asphalt)
  deck.castShadow = false
  group.add(g.mesh(), deck)
  return group
}
