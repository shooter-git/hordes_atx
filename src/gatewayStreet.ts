import { avenue } from './avenuePlan'
import { along } from './secondStreet'
import type { Batch, V } from './mesh'
import layout from './data/firstStreet.json'

type Ground = (x: number, z: number) => number
const white = 0xe3e0d4
const ramp = (v: number) => Math.max(0, Math.min(1, (v - 1240) / 8))

// Through lanes bend east as two new southbound turn lanes open.
// At the north end the bicycle tracks are inside the road edge.
// At the south end they are above and behind the curb.
export function firstMarkings(g: Batch, ground: Ground) {
  function point(u: number, v: number, y: number): V {
    const [x, z] = avenue(u, v)
    return [x, ground(x, z) + y, z]
  }
  function band(v: number, V: number, u: number, U: number, w: number, c = white, y = 0.112, Y = y) {
    g.quad(
      point(u - w / 2, v, y),
      point(U - w / 2, V, Y),
      point(U + w / 2, V, Y),
      point(u + w / 2, v, y),
      c
    )
  }
  for (let v = 1230; v < 1314; v++) {
    const V = v + 1
    const center = along(layout.yellow, v),
      next = along(layout.yellow, V)
    for (const s of [-1, 1]) {
      const line = s < 0 ? layout.trackWest : layout.trackEast
      const l = along(line, v),
        r = along(line, V)
      const y = 0.104 + 0.102 * ramp(v),
        Y = 0.104 + 0.102 * ramp(V)
      band(v, V, l, r, 2.286, v >= 1254 ? 0x986956 : 0x686865, y, Y)
      if (v < 1255)
        for (const offset of [-1.065, 1.065])
          band(v, V, l + offset, r + offset, 0.098, white, y + 0.01, Y + 0.01)
      if (v > 1232 && v < 1312) band(v, V, center + s * 0.108, next + s * 0.108, 0.109, 0xdaad4d)
      // Green blocks are broken at the ends of the crosswalk.
      if (v === 1230 || v === 1232 || v === 1311 || v === 1313)
        band(v, V, l, r, 2.05, 0x366b53, y + 0.014, Y + 0.014)
    }
    if ((v - 1230) % 9 < 3) {
      band(v, V, center + 2.93, next + 2.93, 0.112)
      band(v, V, center - 3, next - 3, 0.112)
      if (v >= 1259) band(v, V, center - 5.95, next - 5.95, 0.112)
      if (v >= 1274) band(v, V, center - 8.91, next - 8.91, 0.112)
    }
    if (v > 1255 && v < 1273 && v % 2 === 0) {
      const right = along(layout.trackEast, v) - 1.32
      if (right - center > 6.55) band(v, v + 0.53, center + 6.16, right, 0.135)
    }
  }
  // Fit the inside edge of every joint against the full 7½-foot
  // clear width, including the two short transition pieces.
  for (const s of [-1, 1]) {
    const line = s < 0 ? layout.trackWest : layout.trackEast
    for (const [[u, v], [U, V]] of s < 0 ? layout.barrierWest : layout.barrierEast) {
      const L = Math.abs(v - V),
        n = Math.ceil(L / 1.5)
      const at = (i: number) => {
        const t = i / n,
          b = v + (V - v) * t
        const a = s * Math.min(s * (u + (U - u) * t), s * along(line, b) - 1.39)
        return [a, b]
      }
      for (const k of [0, n]) {
        const [a, b] = at(k)
        g.cyl(0xbbb4a8, ...point(a, b, 0.178), 0.222, 0.208, 0, 0, 10)
      }
      for (let i = 0; i < n; i++) {
        const [a, b] = at(i),
          [A, B] = at(i + 1)
        const x = (a + A) / 2,
          z = (b + B) / 2
        const d = Math.hypot(A - a, B - b),
          angle = -0.306 + Math.atan((A - a) / (B - b))
        const k = g.pos.length
        g.box(0x918d84, ...point(x, z, 0.169), 0.457, 0.195, d - 0.018, angle)
        g.box(0xbeb9ad, ...point(x, z, 0.269), 0.399, 0.036, d - 0.036, angle)
        const base = point(x, z, 0)[1]
        for (let j = k; j < g.pos.length; j += 3) g.pos[j + 1] += ground(g.pos[j], g.pos[j + 2]) - base
      }
    }
  }
  // The two added turn lanes are outside the through pair.
  for (const s of [-1, 1]) {
    const x = s === 1 ? -37.43 : -46.3
    band(1299, 1305, x, x, 0.226)
    band(1304.8, 1305.05, x, x + s * 0.75, 0.263)
    band(1304.96, 1305.06, x + s * 0.72, x + s * 0.98, 0.94)
    band(1304.42, 1305.08, x + s * 0.63, x + s * 1.28, 0.244)
    band(1305.08, 1305.74, x + s * 1.28, x + s * 0.63, 0.244)
  }
}

import paving from './data/gatewayPaving.json'

// City planimetric edges, sampled in rows. Share the same slope at
// every vertex of adjoining strips, including the loading loop.
export function gatewayPaving(id: string, road: Batch, g: Batch, ground: Ground) {
  function pt(u: number, v: number, h: number): V {
    const [x, z] = avenue(u, v)
    return [x, ground(x, z) + h, z]
  }
  function patch(ring: number[][], h: number, color = 0xededef) {
    const target = color === 0xededef ? road : g
    const rows = Array.from(new Set(ring.map((p) => p[1]))).sort((a, b) => a - b)
    for (let i = 1; i < rows.length; i++) {
      const low = rows[i - 1],
        high = rows[i],
        mid = (low + high) / 2
      const edges = ring
        .flatMap(([x, z], j) => {
          const [X, Z] = ring[(j + 1) % ring.length]
          return z < mid === Z < mid ? [] : [(v: number) => x + ((X - x) * (v - z)) / (Z - z)]
        })
        .sort((a, b) => a(mid) - b(mid))
      for (let j = 0; j < edges.length; j += 2) {
        const l = edges[j],
          r = edges[j + 1]
        const n = Math.ceil((high - low) / 1.8)
        for (let k = 0; k < n; k++) {
          const a = low + (k * (high - low)) / n,
            b = low + ((k + 1) * (high - low)) / n
          const m = Math.max(1, Math.ceil(Math.max(r(a) - l(a), r(b) - l(b)) / 3))
          const point = (t: number, v: number) => {
            const u = l(v) + ((r(v) - l(v)) * t) / m
            const p = pt(u, v, h)
            target.vertex(...p, color, p[0] / 6, p[2] / 6)
          }
          for (let t = 0; t <= m; t++) {
            const s = target.pos.length / 3
            point(t, a)
            point(t, b)
            if (t && r(a) - l(a) > 0.0001) target.idx.push(s - 2, s + 1, s)
            if (t && r(b) - l(b) > 0.0001) target.idx.push(s - 2, s - 1, s + 1)
          }
        }
      }
    }
  }
  function curbstone(ring: number[][], closed: boolean) {
    for (let j = 0; j < ring.length - (closed ? 0 : 1); j++) {
      const [u, v] = ring[j],
        [U, V] = ring[(j + 1) % ring.length]
      const d = Math.hypot(U - u, V - v),
        n = Math.ceil(d / 1.9)
      for (let i = 0; i < n; i++) {
        const x = u + ((U - u) * (i + 0.5)) / n,
          z = v + ((V - v) * (i + 0.5)) / n
        const k = g.pos.length
        g.box(0xbfb9ad, ...pt(x, z, 0.112), 0.194, 0.19, d / n + 0.004, Math.atan2(U - u, V - v) - 0.306)
        const y = pt(x, z, 0)[1]
        for (let m = k; m < g.pos.length; m += 3) g.pos[m + 1] += ground(g.pos[m], g.pos[m + 2]) - y
      }
    }
  }
  if (id === '462758') {
    patch(paving[710224], 0.106, 0x99968e)
    for (let u = -9; u <= 42; u += 3) {
      const a = u < 0 ? 1342 : 1343.84,
        b = u > 21 ? 1352.32 : 1350.51
      patch(
        [
          [u, a],
          [u, b],
          [u + 0.029, b],
          [u + 0.029, a],
        ],
        0.114,
        0x696761
      )
    }
    return
  }
  if (id === '527480') {
    for (const key of [497908, 735754, 599543, 474974, 726014] as const) patch(paving[key], 0.097)
    // Parallel rows along the public approach and the diagonal side.
    for (let u = 48; u < 77; u += 2.72)
      patch(
        [
          [u, 1235.3],
          [u, 1240.51],
          [u + 0.091, 1240.51],
          [u + 0.091, 1235.3],
        ],
        0.12,
        white
      )
    for (let u = 41; u < 75; u += 2.69) {
      const end = 1257.63 + Math.min(8.93, Math.max(0, u - 56) * 0.988) + Math.min(0, u - 46)
      patch(
        [
          [u, end - 4.79],
          [u, end],
          [u + 0.09, end],
          [u + 0.09, end - 4.79],
        ],
        0.121,
        white
      )
    }
    return
  }
  for (const key of [479446, 559220, 584479, 664510, 595909, 724925, 552969, 630853] as const)
    patch(paving[key], 0.094)
  patch(
    [
      [-123, 1318],
      [-121.14, 1314.71],
      [-105, 1314.71],
      [-104.13, 1318],
    ],
    0.094,
    0x88847f
  )
  patch(
    [
      [-61, 1341.44],
      [-61, 1347.21],
      [-48.4, 1353.7],
      [-47.8, 1346.75],
    ],
    0.093
  )
  // Trail landing under the southwest end of the crossing (662958).
  patch(
    [
      [-62, 1346.78],
      [-62, 1353.9],
      [-56.5, 1355.8],
      [-56.5, 1349.2],
    ],
    0.028,
    0xbeb29d
  )
  const island = paving[706973]
  patch(island, 0.191, 0xb4ad9f)
  curbstone(island, true)
  curbstone(
    [
      [-148.23, 1337.26],
      [-130.4, 1338.23],
      [-111.86, 1340.48],
      [-98.92, 1341.23],
      [-81.03, 1341.97],
      [-69.67, 1344.13],
      [-60.9, 1347.26],
      [-48.4, 1353.7],
    ],
    false
  )
  // Short zebra from the trail to the refuge, across the curved slip lane.
  for (let i = 0; i < 6; i++) {
    const u = -58.73 - 0.381 * i,
      v = 1343.04 + 0.839 * i
    patch(
      [
        [u, v],
        [u - 0.212, v + 0.467],
        [u + 2.445, v + 1.671],
        [u + 2.658, v + 1.205],
      ],
      0.13,
      white
    )
  }
}
