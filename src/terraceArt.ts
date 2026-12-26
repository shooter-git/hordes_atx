import { drape } from './eastAvenueGround'
import { wall } from './frontage'
import type { Batch, V } from './mesh'
import { dice, flight, legend, stow, tube } from './springsKit'
import type { File } from './unionArt'
import { stair, stairY, terrace, treads } from './unionPlan'
import { upright } from './worksArt'

// The edge of the old power plant's plaza over Walter Seaholm Drive: the shut
// gate of the garage below it, the planters on its wall and the stair at its
// southern end. The wall itself is drawn with the railway's (src/unionArt.ts).
// Seen in the City's aerial of January 2025 and street photographs of 2019:
// docs/union-pacific.md.
const cast = 0x9c988f,
  cope = 0xa39f96,
  dark = 0x1c1f20,
  slat = 0x33383a,
  yellow = 0xd2a42c,
  blue = 0x2d6f9c,
  steel = 0x8d9193,
  soil = 0x43382e,
  slab = 0xb8b2a5,
  brick = 0x94604f,
  plum = 0x3a2f3b

const at = (s: number, d: number, y: number): V => {
  const [x, z] = stair.at(s, d)
  return [x, y, z]
}
const heading = -Math.atan2(stair.u[1], stair.u[0])
const planter = (g: Batch, s0: number, s1: number, d0: number, d1: number, near: boolean) => {
  const [s, d] = [(s0 + s1) / 2, (d0 + d1) / 2]
  g.box(cope, ...at(s, d, terrace.y + 0.2), s1 - s0, 0.5, d1 - d0, heading)
  g.box(soil, ...at(s, d, terrace.y + 0.45), s1 - s0 - 0.24, 0.06, d1 - d0 - 0.24, heading)
  // The leaves over it are shrubs of the cell's own planting: terraceBrush().
  g.box(plum, ...at(s, d, terrace.y + (near ? 0.52 : 0.6)), s1 - s0 - 0.3, near ? 0.16 : 0.34, d1 - d0 - 0.3, heading)
}
/** What grows in the planters, some of it hanging over the edge. */
export function terraceBrush(planting: { shrub(at: V, radius: number, height: number): void }) {
  const row = (from: number, to: number, spot: (t: number, k: number) => V, step: number) => {
    for (let t = from, k = 0; t < to; t += step, k++) {
      const r = 0.34 + 0.16 * dice(k, from, 2)
      planting.shrub(spot(t, k), r, r * (0.95 + 0.5 * dice(k, to, 5)))
    }
  }
  const jog = (k: number) => 0.3 * (dice(k, 71) - 0.5)
  row(terrace.from + 0.9, -0.4, (s, k) => at(s, -0.95 + jog(k), terrace.y + 0.42), 0.68)
  row(terrace.from + 1.3, -0.8, (s, k) => at(s, 0.14, terrace.cap - 0.3 - 0.4 * dice(k, 13) ** 2), 0.8)
  row(0.6, terrace.end - 0.8, (s, k) => at(s, -terrace.wide - 0.95 + jog(k), terrace.y + 0.42), 0.68)
  row(terrace.wide + 1.7, 7.4, (d, k) => at(terrace.end - 0.95 + jog(k), -d, terrace.y + 0.42), 0.68)
}

/**
 * The walk along the foot of the wall, from the houses to the stair, and the
 * plaza: slabs along the edge and before the plant, red brick between the houses.
 */
export function terracePaving(x: number, z: number, walk: Batch, bare: (x: number, z: number) => number) {
  const cell = (n: number) => Math.floor(n / 240)
  if (cell(x) !== cell(stair.a[0]) || cell(z) !== cell(stair.a[1])) return
  const lay = (s0: number, s1: number, d0: number, d1: number, c: number, fine: number, y?: number) => {
    const ring = ([[s0, d0], [s0, d1], [s1, d1], [s1, d0]] as const).map(([s, d]) => stair.at(s, d))
    for (const q of y === undefined ? drape(ring, 2.5) : [ring]) {
      const from = walk.pos.length / 3
      q.forEach(([a, b], i) => {
        const [s, d] = stair.of(a, b)
        walk.vertex(a, y ?? bare(a, b) + 0.072, b, c, s * 0.72 * fine, d * 0.53 * fine)
        if (i > 1) walk.triangle(from, from + i - 1, from + i)
      })
    }
  }
  const y = terrace.y + 0.075
  lay(terrace.from, -0.1, 0.03, 3.4, slab, 1)
  lay(terrace.from + 0.1, 0, -5, -1.5, slab, 1, y)
  lay(-17.6, 0, -12.2, -5, slab, 1, y)
  lay(-33.4, -17.6, -16.4, -5, brick, 2.4, y)
}

export function terraceWork(file: File) {
  file(...stair.at(-14, 0), (g, _, near, bare) => {
    const face = wall(g, stair.at(terrace.from, 0.02), stair.at(0, 0.02), 0),
      /** Along the wall as one reads it from the street. */
      t = (s: number) => s - terrace.from,
      street = (s: number) => bare(...stair.at(s, 1.2))
    // The gate of the garage, shut, below a bar for tall cars.
    const [a, b] = [-13.5, -4.5],
      foot = Math.min(street(a), street(b)) - 0.3,
      head = 10.35
    stow(g)
    face.plate(dark, t((a + b) / 2), (foot + head) / 2, 0.03, b - a, head - foot)
    if (near) for (let y = foot + 0.35; y < head - 0.1; y += 0.24) face.plate(slat, t((a + b) / 2), y, 0.045, b - a - 0.16, 0.15)
    for (const s of [a, b]) face.box(cast, t(s), (foot + head) / 2, 0.1, 0.4, head - foot, 0.26)
    face.box(cast, t((a + b) / 2), head + 0.12, 0.1, b - a + 0.4, 0.28, 0.26)
    face.box(yellow, t((a + b) / 2), head - 0.42, 0.45, b - a - 1.4, 0.16, 0.16)
    if (near) for (const s of [a + 1.2, b - 1.2]) tube(g, face.at(t(s), head - 0.36, 0.45), face.at(t(s), head + 0.1, 0.24), 0.03, steel)
    // Joints of the formwork.
    if (near) for (let s = terrace.from + 3.4; s < -1; s += 3.4) if (s < a - 0.4 || s > b + 0.4) face.plate(0x7f7a6f, t(s), (street(s) + terrace.cap) / 2 - 0.4, 0.012, 0.035, terrace.cap - street(s))
    // The garage's sign.
    const [p, q] = [-32.6, -25.4],
      y = (street(p) + street(q)) / 2 + 0.25
    face.box(blue, t((p + q) / 2), y + 1, 0.2, q - p, 2, 0.14)
    stow(g)
    legend(face, 'PARKING GARAGE', t((p + q) / 2), y + 0.85, 0.29, 0.62, 0xe8ecec, 6.2)
    legend(face, 'SEAHOLM', t((p + q) / 2), y + 2.32, 0.2, 0.56, 0x3fa0bd, 5)
    // On top, purple heart in long planters.
    planter(g, terrace.from + 0.4, -0.15, -1.5, -0.46, near)
    planter(g, 0.15, terrace.end - 0.46, -terrace.wide - 1.5, -terrace.wide - 0.46, near)
    planter(g, terrace.end - 1.5, terrace.end - 0.46, -7.6, -terrace.wide - 1.6, near)
  })
  file(...stair.at(6, 0), (g, _, near, bare) => {
    const { wide } = terrace,
      half = wide / 2,
      ends = treads.map(([s, y]) => [...stair.at(s, -half), y] as const)
    for (let i = 1; i < treads.length; i++) {
      const [[s, y], [e, Y]] = [treads[i - 1], treads[i]]
      stow(g)
      if (!near || y - Y < 0.1) g.quad(at(e, 0, Y), at(e, -wide, Y), at(s, -wide, y), at(s, 0, y), cope)
      else flight(g, [ends[i - 1], ends[i]], half, cope, 0x8b8579)
      // The low wall beside it, with a rail on each hand.
      const low = [s, e].map((v) => bare(...stair.at(v, 0.9)) - 0.4)
      upright(g, stair.at(s, 0.2), stair.at(e, 0.2), low[0], low[1], y + 0.35, Y + 0.35, cast, 0.96)
      upright(g, stair.at(e, 0), stair.at(s, 0), Y - 0.6, y - 0.6, Y + 0.35, y + 0.35, cast, 0.9)
      stow(g)
      g.quad(at(e, 0.2, Y + 0.35), at(e, 0, Y + 0.35), at(s, 0, y + 0.35), at(s, 0.2, y + 0.35), cope)
      if (near) for (const d of [0.1, -wide + 0.12]) {
        tube(g, at(s, d, y + 1), at(e, d, Y + 1), 0.05, steel)
        for (const v of [s + 0.1, (s + e) / 2]) tube(g, at(v, d, stairY(v)), at(v, d, stairY(v) + 1), 0.045, steel)
      }
    }
    const [s, y] = treads[treads.length - 1],
      low = bare(...stair.at(s, 0.9)) - 0.4
    upright(g, stair.at(s, 0.2), stair.at(s, 0), low, low, y + 0.35, y + 0.35, cast, 0.92)
  })
}
