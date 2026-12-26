import * as T from 'three'
import { type CreekStreet, creekStreets, girth } from './creekStreets'
import { Batch, type V } from './mesh'

// What carries the streets over the creeks: a slab on girders between two
// abutments, footways, rails, and walls along the approaches. The street
// renderer lays asphalt, kerbs and paint on top. Plan and levels are measured
// (creekStreets.ts). Girders, piers and rails are estimates, one plain kind for
// all but the three streets seen in photographs: see docs/creek-streets.md.
const cast = 0xb8b1a3,
  castShade = 0x938c80,
  walk = 0xbab5aa,
  dark = 0x4b4f50,
  white = 0xd9d8d0,
  metal = 0xaeb3b2,
  tan = 0xc2b49c

// The 10 m squares of terrain under the raised streets, redrawn at 1 m so that
// no slope comes up through the asphalt. One box to a 10 m row.
export const creekPatches: [number, number, number, number][] = []
const fine = new Set<string>()
for (const c of creekStreets) {
  if (!c.bridged || c.row.piers) continue
  const rows = new Map<number, [number, number]>()
  for (let s = c.from; s <= c.to; s += 1)
    for (let d = c.left; d <= c.right; d += 1) {
      const [x, z] = c.at(s, d),
        k = Math.floor(z / 10),
        i = Math.floor(x / 10),
        old = rows.get(k)
      rows.set(k, old ? [Math.min(old[0], i), Math.max(old[1], i)] : [i, i])
    }
  for (const [k, [a, b]] of rows) {
    // A square belongs to one patch only.
    let from = a
    for (let i = a; i <= b + 1; i++) {
      const id = i + ',' + k
      if (i <= b && !fine.has(id)) {
        fine.add(id)
        continue
      }
      if (i > from) creekPatches.push([from * 10, k * 10, i * 10, k * 10 + 10])
      from = i + 1
    }
  }
}
export const refineCreek = (x: number, z: number) => {
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (fine.has(Math.floor(x / 10) + i + ',' + (Math.floor(z / 10) + j))) return true
  return false
}
/** Soil kept out of the slab and the asphalt, a metre in from the walls. */
export function creekSoil(x: number, z: number, dem: number) {
  let y = dem
  for (const c of creekStreets) {
    if (!c.bridged || !c.near(x, z)) continue
    const s = c.along(x, z),
      d = c.across(x, z)
    if (s < c.from || s > c.to || d < c.left + 0.4 || d > c.right - 0.4) continue
    y = Math.min(y, c.height(s, d) - (c.over(s, d) ? 1 : 0.33))
  }
  return y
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

/** East Third over Waller Creek kept its old rail, seen in photographs of August 2026. */
const balusters = (c: CreekStreet) => c.name === 'E 3RD ST'
function balustrade(g: Batch, c: CreekStreet, side: number) {
  const edge = side ? c.right - 0.15 : c.left + 0.15,
    at = (s: number, h: number): V => {
      const [x, z] = c.at(s, edge)
      return [x, c.height(s, edge) + h, z]
    },
    row = stations(c.start(edge), c.stop(edge), 2.9)
  for (let i = 0; i < row.length; i++) {
    const [p, q] = [at(row[Math.max(0, i - 1)], 0), at(row[Math.min(row.length - 1, i + 1)], 0)],
      turn = Math.atan2(q[0] - p[0], q[2] - p[2])
    g.box(tan, ...at(row[i], 0.58), 0.34, 1.22, 0.42, turn)
    if (!i) continue
    const [a, b] = [row[i - 1], row[i]]
    bar(g, at(a, 0.06), at(b, 0.06), 0.36, 0.6, tan)
    bar(g, at(a, 1.05), at(b, 1.05), 0.32, 0.22, tan)
    for (const s of stations(a + 0.42, b - 0.42, 0.34)) g.box(tan, ...at(s, 0.65), 0.15, 0.6, 0.15, turn)
  }
}

function draw(g: Batch, c: CreekStreet, taken: (x: number, z: number) => boolean) {
  const at = (s: number, d: number, h: number): V => {
    const [x, z] = c.at(s, d)
    return [x, c.height(s, d) + h, z]
  }
  // The outer face of the fill, down into the bank, and the footway on it.
  for (const side of [0, 1]) {
    const out = side ? 1 : -1,
      edge = side ? c.right : c.left,
      wall = c.walls[side],
      row = stations(c.from, c.to, 3)
    for (let i = 1; i < row.length; i++) {
      const [a, b] = [row[i - 1], row[i]],
        m = (a + b) / 2
      if (wall && b > wall[0] && a < wall[1] && !(c.bridged && a > c.start(edge) && b < c.stop(edge)))
        bar(g, at(a, edge - out * 0.17, -c.clear / 2 - 0.9), at(b, edge - out * 0.17, -c.clear / 2 - 0.9), 0.34, c.clear + 1.9, cast)
      const inner = (s: number) => c.middle(s) + out * (c.kerb + 0.35),
        width = (edge - (inner(a) + inner(b)) / 2) * out
      if (side === c.row.bare || width < 0.5 || !wall || b < wall[0] || a > wall[1] || !c.rails[side] || taken(...c.at(m, (edge + inner(m)) / 2))) continue
      bar(g, at(a, (edge + inner(a)) / 2, 0.03), at(b, (edge + inner(b)) / 2, 0.03), width, 0.23, walk)
    }
  }
  if (!c.bridged) return
  // The slab and its girders, cut to the slant of the abutments.
  const lines = stations(c.left + 0.5, c.right - 0.5, 2.1)
  for (const d of lines) {
    const row = stations(c.start(d) - 0.3, c.stop(d) + 0.3, 8),
      wide = (c.right - c.left - 1) / (lines.length - 1)
    for (let i = 1; i < row.length; i++) {
      bar(g, at(row[i - 1], d, -0.26), at(row[i], d, -0.26), wide + 0.02, 0.34, castShade)
      if (c.clear > 2.6) bar(g, at(row[i - 1], d, -0.66), at(row[i], d, -0.66), 0.5, 0.5, castShade)
    }
  }
  const middle = (c.left + c.right) / 2,
    long = c.stop(middle) - c.start(middle),
    deep = c.clear + 1.4
  // Abutments, and a row of piers under each longer span.
  const n = Math.round(long / 13)
  for (let k = 0; k <= n; k++) {
    const f = k / n,
      s = (d: number) => c.start(d) + (c.stop(d) - c.start(d)) * f
    if (k === 0 || k === n) {
      const back = k ? 0.35 : -0.35
      bar(g, at(s(c.left) + back, c.left, -deep / 2 - 0.12), at(s(c.right) + back, c.right, -deep / 2 - 0.12), 0.8, deep, cast)
    } else if (c.passable) {
      if (balusters(c)) {
        // Broad columns with arms, each like a T.
        const arms = Math.max(2, Math.round((c.right - c.left) / 6.5)),
          wide = (c.right - c.left) / arms
        for (let j = 0; j < arms; j++) {
          const d = c.left + wide * (j + 0.5)
          bar(g, at(s(d - wide * 0.42), d - wide * 0.42, -0.86), at(s(d + wide * 0.42), d + wide * 0.42, -0.86), 0.85, 0.42, tan)
          bar(g, at(s(d - wide * 0.27), d - wide * 0.27, -1.2), at(s(d + wide * 0.27), d + wide * 0.27, -1.2), 0.85, 0.34, tan)
          const [x, y, z] = at(s(d), d, -1.3 - deep / 2),
            [u, , v] = at(s(d + 1), d + 1, 0)
          g.box(tan, x, y, z, 0.8, deep, 1.35, Math.atan2(u - x, v - z))
        }
        continue
      }
      bar(g, at(s(c.left), c.left + 0.4, -0.95), at(s(c.right), c.right - 0.4, -0.95), 0.8, 0.55, cast)
      for (const d of stations(c.left + 1.4, c.right - 1.4, 4.5)) {
        const [x, y, z] = at(s(d), d, -0.9 - deep / 2)
        g.cyl(cast, x, y, z, 0.36, deep, 0, 0, 10)
      }
    }
  }
  // Kerb beams and rails along both edges.
  for (const side of [0, 1]) {
    if (!c.rails[side]) continue
    if (balusters(c)) {
      balustrade(g, c, side)
      continue
    }
    const edge = side ? c.right - 0.15 : c.left + 0.15,
      a = c.start(edge),
      b = c.stop(edge),
      tint = c.name === 'E 8TH ST' ? white : dark,
      row = stations(a, b, 2.4)
    for (let i = 0; i < row.length; i++) {
      g.box(tint, ...at(row[i], edge, 0.72), 0.07, 0.95, 0.07, 0)
      if (!i) continue
      bar(g, at(row[i - 1], edge, 0.02), at(row[i], edge, 0.02), 0.32, 0.5, cast)
      for (const h of [0.5, 0.84, 1.18]) bar(g, at(row[i - 1], edge, h), at(row[i], edge, h), 0.06, 0.06, tint)
    }
  }
}

/**
 * West Fifteenth's viaduct: girders on rows of round columns, paved slopes at
 * its ends and two tubes for a rail, as street photographs show it.
 */
function viaduct(g: Batch, c: CreekStreet, ground: (x: number, z: number) => number) {
  const at = (s: number, d: number, h: number): V => {
    const [x, z] = c.at(s, d)
    return [x, c.height(s, d) + h, z]
  }
  const from = (d: number) => c.start(d) - 0.3,
    to = (d: number) => c.stop(d) + 0.3,
    cuts = [c.start(0), ...c.row.piers!, c.stop(0)],
    wide = c.right - c.left
  // The slab in lengths of eight metres, the girders from pier to pier.
  for (const d of stations(c.left + wide / 8, c.right - wide / 8, wide / 4)) {
    const row = stations(from(d), to(d), 8)
    for (let i = 1; i < row.length; i++) bar(g, at(row[i - 1], d, -0.2), at(row[i], d, -0.2), wide / 4 + 0.02, 0.3, castShade)
  }
  for (const d of stations(c.left + 0.75, c.right - 0.75, 2.56)) {
    const outer = Math.abs(d) > wide / 2 - 1
    for (let i = 1; i < cuts.length; i++) {
      const a = i === 1 ? from(d) : cuts[i - 1],
        b = i === cuts.length - 1 ? to(d) : cuts[i]
      bar(g, at(a, d, -0.85), at(b, d, -0.85), 0.42, 1, outer ? cast : castShade)
      // The flange along the foot.
      bar(g, at(a, d, -1.28), at(b, d, -1.28), 0.66, 0.16, outer ? cast : castShade)
    }
  }
  // Frames between the girders at the thirds of each span.
  for (let i = 1; i < cuts.length; i++)
    for (const f of [1 / 3, 2 / 3]) {
      const s = cuts[i - 1] + (cuts[i] - cuts[i - 1]) * f
      bar(g, at(s, c.left + 0.8, -0.8), at(s, c.right - 0.8, -0.8), 0.22, 0.6, castShade)
    }
  for (const s of c.row.piers!) bar(g, at(s, c.left + 0.5, -1.75), at(s, c.right - 0.5, -1.75), 0.95, 0.8, cast)
  for (const [s, d] of c.columns) {
    const [x, y, z] = at(s, d, -2.1),
      foot = ground(x, z) - 0.4
    g.cyl(cast, x, (y + foot) / 2, z, girth, y - foot, 0, 0, 12)
  }
  // Abutments, and the slope of concrete that runs down from under each.
  for (const [end, way] of [
    [(d: number) => c.start(d), 1],
    [(d: number) => c.stop(d), -1],
  ] as const) {
    bar(g, at(end(c.left) - way * 0.35, c.left, -1.6), at(end(c.right) - way * 0.35, c.right, -1.6), 0.8, 3, cast)
    const lay = (a: number, d: number): V => {
      const [x, z] = c.at(end(d) + way * a, d)
      return [x, Math.min(ground(x, z) + 0.07, c.height(end(d), d) - 1.5), z]
    }
    const across = stations(c.left - 0.6, c.right + 0.6, 2.5),
      down = stations(0, 11, 1.4)
    for (let i = 1; i < down.length; i++)
      for (let j = 1; j < across.length; j++) {
        const q = [lay(down[i - 1], across[j - 1]), lay(down[i], across[j - 1]), lay(down[i], across[j]), lay(down[i - 1], across[j])] as const
        if (way > 0) g.quad(q[0], q[3], q[2], q[1], 0xcfcabd)
        else g.quad(q[0], q[1], q[2], q[3], 0xcfcabd)
      }
  }
  // A concrete kerb with two tubes above it.
  for (const side of [0, 1]) {
    const edge = side ? c.right - 0.15 : c.left + 0.15,
      row = stations(c.start(edge) - 1, c.stop(edge) + 1, 2.6)
    for (let i = 0; i < row.length; i++) {
      g.box(metal, ...at(row[i], edge, 0.66), 0.09, 0.62, 0.12, 0)
      if (!i) continue
      bar(g, at(row[i - 1], edge, 0.06), at(row[i], edge, 0.06), 0.34, 0.72, cast)
      for (const h of [0.68, 0.95]) bar(g, at(row[i - 1], edge, h), at(row[i], edge, h), 0.09, 0.09, metal)
    }
  }
}

/** Every bridge, one group for each so that only those near are drawn. */
export function creekStreetBridges(taken: (x: number, z: number) => boolean, ground: (x: number, z: number) => number) {
  return creekStreets.map((c) => {
    const g = new Batch()
    if (c.row.piers) viaduct(g, c, ground)
    else draw(g, c, taken)
    const group = new T.Group()
    group.name = 'Creek bridge ' + c.name
    if (g.pos.length) group.add(g.mesh())
    return group
  })
}
