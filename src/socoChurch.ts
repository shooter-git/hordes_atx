import { wall } from './frontage'
import type { Building, Point } from './world'
import { shops, type socoPlates } from './socoPlan'
import { avenue } from './avenuePlan'
import * as K from './southKit'
import { at, box, plank, rod, sashes, shell, shopRow, sign, type Kit } from './southKit'

type Model = (k: Kit, p: ReturnType<typeof socoPlates>, b: Building) => void
const metal = 0xb3a78f,
  brick = 0x7d4c39

// 1511 South Congress: a tall metal A-frame of 1950s vintage on low brick
// walls. The west gable is pale panel with a slot cross, and the timber
// purlins show under its raking edge. Ridge 53.2 and eaves 39.6 are surveyed.
export const church: Model = (k, p) => {
  const [u, U, v, V, eave, ridge] = [-29.9, 15.6, 3066.5, 3089.2, 38.9, 53.2]
  const m = (v + V) / 2
  shell(k, [p[0][0], null, eave], { c: brick, brick: true, curb: 0 })
  shell(k, p[1], { c: 0x9a7c60, brick: true, curb: 0 })
  shell(k, p[2], { c: 0x9a7c60, brick: true })
  shell(k, p[3], { c: 0x9a7c60, brick: true })
  shell(k, p[4], { c: 0x9a7c60, brick: true, cope: 0xd8d2c2 })
  K.pitched(k, p[1][0], { eave: 37.8, ridge: 41, axis: 'v', over: 0.8, c: 0x8fb0b8, seam: true }, { c: 0x9a7c60, brick: true })
  const w = K.west(k, u, v, V),
    fellow = K.west(k, -3.15, 3036.4, 3059)
  shopRow(k, w, 8.6, 14.1, 2, 38.2, { kind: 7, frame: 0x4a3322, bulk: 0.06, doors: [0, 1] })
  sashes(k, fellow, 6, 35.6, 1.7, 1.3, { cols: 3, frame: 0xd8d2c2 })
  sashes(k, K.south(k, -29, 2, V + 0.03), 6, 36.4, 2.2, 1.2, { cols: 4, frame: 0x4a3322 })
  sashes(k, K.north(k, -29, 1, v - 0.03), 6, 36.2, 2.2, 1.2, { cols: 4, frame: 0x4a3322 })
  sashes(k, K.west(k, 2.15, 3089.2, 3113.9), 6, 36.6, 1.7, 1.4, { cols: 3, frame: 0xd8d2c2 })
  // Notice board on the lawn, turned to the northbound lanes.
  sign(k, K.south(k, -36.5, -32.5, 3090.4), 'church', 2, 36.7, 0.14, 2.6, 1.7)
  sign(k, K.north(k, -36.5, -32.5, 3090), 'church', 2, 36.7, 0.14, 2.6, 1.7)
  if (k.shops || k.signs) return
  box(k, brick, -34.5, 3090.2, 35.6, 3.1, 0.7, 0.55)
  box(k, 0x5a4636, -34.5, 3090.2, 36.7, 2.8, 1.9, 0.24)
  const reach = u - 2.6,
    end = U + 0.7,
    spread = 1.25,
    slope = (ridge - eave) / (m - v)
  const low = eave - spread * slope
  for (const s of [-1, 1]) {
    // Standing seams run up the slope.
    const n = k.near ? 6 : 1
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n
      const y = (f: number) => low + (ridge + 0.1 - low) * f,
        q = (f: number) => m + s * (m - v + spread) * (1 - f)
      k.g.quad(at(reach, q(a), y(a)), at(end, q(a), y(a)), at(end, q(b), y(b)), at(reach, q(b), y(b)), metal)
      k.g.uv.splice(-8, 8, 1000, 0.5, 1000 + (end - reach) / 0.42, 0.5, 1000 + (end - reach) / 0.42, 0.5, 1000, 0.5)
    }
    const edge = at(reach, m + s * (m - v + spread), low),
      top = at(reach, m, ridge + 0.1)
    rod(k.g, 0x6d4a34, edge, top, 0.16)
    rod(k.g, 0x6d4a34, at(end, m + s * (m - v + spread), low), at(end, m, ridge + 0.1), 0.12)
    // Purlin ends under the raking eave.
    if (k.near)
      for (let i = 1; i < 14; i++) {
        const f = i / 14,
          y = low + (ridge - low) * f - 0.22,
          q = m + s * (m - v + spread) * (1 - f)
        box(k, 0x9b6540, u - 1.25, q, y, 2.6, 0.3, 0.14)
      }
  }
  // Panelled gable set back under the overhang, cross slot at the centre.
  for (const [x, tone] of [[u + 0.05, 0xd9cdb4], [U, 0x9a7c60]] as const) {
    const g = x < 0 ? K.west(k, x, v, V) : K.east(k, x, v, V)
    const rows = k.near ? 9 : 1
    for (let i = 0; i < rows; i++) {
      const a = eave + ((ridge - eave) * i) / rows,
        b = eave + ((ridge - eave) * (i + 1)) / rows,
        half = (y: number) => ((ridge - y) / (ridge - eave)) * (m - v)
      k.g.quad(g.at(g.m - half(a), a, 0.02), g.at(g.m + half(a), a, 0.02), g.at(g.m + half(b), b, 0.02), g.at(g.m - half(b), b, 0.02), tone, 1, 1, 0.94 + 0.06 * (i % 2))
    }
    if (x > 0) continue
    plank(k, g, 0x4b4238, g.m, eave + 3.6, eave + 9.4, 0.24, 0.06)
    plank(k, g, 0x4b4238, g.m, eave + 7, eave + 7.24, 1.7, 0.06)
    // The skirt roof across the front, over the doors.
    k.g.quad(g.at(0, eave - 0.35, 2.1), g.at(g.length, eave - 0.35, 2.1), g.at(g.length - 1.1, eave + 1.5, 0.05), g.at(1.1, eave + 1.5, 0.05), 0xc4b79d)
    plank(k, g, 0x6d4a34, g.m, eave - 0.6, eave - 0.32, g.length, 2.1)
  }
}

// The trailer court on the Elizabeth corner: two food trailers, a counter and
// three star-shaped shade sails on masts.
export const trailers: Model = (k, p, b) => {
  const [ring, , top] = p[0]
  const c = b.id === shops.stall ? 0xc65a3a : 0xe9e9e4
  const n = ring.length
  if (!k.shops && !k.signs) {
    for (let i = 0; i < n; i++) {
      const f = side(k, ring[i], ring[(i + 1) % n])
      const lo = top - 2.5
      f.plate(c, f.m, top - 1.05, 0, f.length, 2.1)
      f.plate(0x8f9698, f.m, lo + 0.5, 0.012, f.length, 0.22)
      f.plate(0x2c2f31, f.m, lo + 0.2, -0.12, f.length - 0.3, 0.42)
    }
    k.g.cap(ring, top, 0xdedfda)
  }
  let long = 0
  for (let i = 0; i < n; i++) if (dist(ring[i], ring[(i + 1) % n]) > dist(ring[long], ring[(long + 1) % n]) + 0.05) long = i
  const f = side(k, ring[long], ring[(long + 1) % n])
  if (!k.shops && !k.signs) {
    f.plate(0x23282b, f.m, top - 0.95, 0.03, 2.9, 0.95)
    f.box(0xa7aaa8, f.m, top - 1.48, 0.22, 3.1, 0.05, 0.44)
    if (k.lamps) K.onto(k.lamps, f).plate(0xffd08a, f.m, top - 0.6, 0.05, 2.6, 0.12)
  }
  K.awning(k, f, f.m - 1.7, f.m + 1.7, top - 0.2, 1.5, b.id === shops.stall ? [0x2f5d3f, 0xf2eee2] : [0xd8622f, 0xf2eee2], 0.5)
  sign(k, f, b.id === shops.stall ? 'juice' : 'tacos', f.length * 0.5, top + 0.4, 0.06, 2.6, 0.6)
  if (b.id !== shops.trailer2 || k.shops || k.signs) return
  for (const [u, v, r] of [[-20.6, 3045.6, 5.2], [-19.4, 3054.4, 4.6], [-27, 3035.4, 4.4]]) {
    const y = k.ground(...avenue(u, v))
    box(k, 0x6b6f70, u, v, y + 2.1, 0.12, 4.2, 0.12)
    const s = k.g.pos.length / 3
    k.g.vertex(...at(u, v, y + 4.3), 0xf4f1e8)
    for (let i = 0; i <= 10; i++) {
      const a = (i * Math.PI) / 5,
        q = i % 2 ? r * 0.52 : r,
        h = i % 2 ? 3.15 : 2.5
      k.g.vertex(...at(u + q * Math.cos(a), v + q * Math.sin(a), y + h), i % 2 ? 0xe4dfd2 : 0xfbf9f2)
      if (i) k.g.idx.push(s, s + i, s + i + 1)
      if (!(i % 2) && i < 10) rod(k.g, 0x8d8f8d, at(u + q * Math.cos(a), v + q * Math.sin(a), y + h), at(u + (q + 0.9) * Math.cos(a), v + (q + 0.9) * Math.sin(a), y + 0.05), 0.015)
    }
    if (!k.near) continue
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + u,
        X = u + 2.1 * Math.cos(a),
        Z = v + 2.1 * Math.sin(a),
        h = k.ground(...avenue(X, Z))
      box(k, 0xa07a4f, X, Z, h + 0.74, 1.8, 0.06, 0.75, a)
      for (const d of [-0.62, 0.62]) box(k, 0x8b6a45, X + d * Math.sin(a), Z - d * Math.cos(a), h + 0.44, 1.8, 0.05, 0.26, a)
      box(k, 0x5d4a38, X, Z, h + 0.36, 0.1, 0.72, 0.7, a)
    }
  }
}
const side = (k: Kit, a: Point, b: Point) => wall(k.g, a, b, 0)
const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1])
