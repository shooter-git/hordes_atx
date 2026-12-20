import type { Batch, V } from './mesh'
import type { Ground } from './lavacaDetails'
import { parkingPoint, type ParkingSite } from './parkingSites'
import { rampWidth, rampStart, rampEnd, gateFloor, slabThickness } from './parkingPlan'

const concrete = 0xa8a6a0,
  ceiling = 0x747572,
  dark = 0x3d4345,
  paint = 0xe4dfca,
  yellow = 0xe5a133
// Floor, ceiling and stripe heights follow each sloped panel. The
// mouth stays open into the street scene, including at the far LOD.
export function parkingInterior(
  site: ParkingSite,
  g: Batch,
  light: Batch,
  ground: Ground,
  near: boolean
) {
  const p = site,
    w = p.width / 2,
    H = p.rise,
    h = H - slabThickness,
    edge = -w + rampWidth,
    front = rampStart,
    rear = rampEnd(p),
    start = p.apron ?? 3
  const angle = Math.atan2(p.dx, p.dz),
    entry = gateFloor(p, ground)
  const point = (u: number, v: number, y: number): V => {
    const [x, z] = parkingPoint(p, u, v)
    return [x, y, z]
  }
  function box(
    c: number,
    u: number,
    v: number,
    y: number,
    W: number,
    L: number,
    Y: number,
    batch = g
  ) {
    batch.box(c, ...point(u, v, y), W, Y, L, angle)
  }
  function plane(
    c: number,
    u: number,
    v: number,
    U: number,
    V: number,
    y: number,
    Y = y,
    under = false,
    batch = g
  ) {
    const a = point(u, v, y),
      b = point(u, V, Y),
      d = point(U, v, y),
      e = point(U, V, Y)
    if (under) batch.quad(a, d, e, b, c)
    else batch.quad(a, b, e, d, c)
  }
  function wall(c: number, u: number, v: number, U: number, V: number, y: number, Y: number) {
    // Wind the quads toward the clear aisle, including both portal returns.
    if ((U > u && v > p.length - 1) || (v < 1 && U < u) || (V > v && u < 0)) {
      ;[u, U] = [U, u]
      ;[v, V] = [V, v]
    }
    g.quad(point(u, v, y), point(U, V, y), point(U, V, Y), point(u, v, Y), c)
  }
  function slab(u: number, v: number, U: number, V: number, y: number, Y = y) {
    if (V <= v || U <= u) return
    plane(0x898986, u, v, U, V, y, Y)
    plane(ceiling, u, v, U, V, y + h, Y + h, true)
  }
  function arrow(u: number, v: number, y: number, dir: number, slope = 0) {
    const a = (x: number, z: number) => point(u - dir * x, v + dir * z, y + 0.024 + dir * z * slope)
    g.quad(a(-0.095, -1), a(0.095, -1), a(0.095, 0.19), a(-0.095, 0.19), paint)
    for (const s of [-1, 1]) {
      const l = a(0.526 * s, 0.016),
        r = a(0.315 * s, -0.115),
        t = a(0, 0.817),
        b = a(0, 0.378)
      if (s < 0) g.quad(t, l, r, b, paint)
      else g.quad(t, b, r, l, paint)
    }
  }
  // Painted bay number on the solid end wall. Limit line art to each
  // driver's primary sightline and two contrasting wall stripes.
  const markers = [0xbe703d, 0x44737b, 0x788655, 0x955748, 0x526679]
  for (let k = 0; k < p.levels; k++) {
    const floor = p.base + k * H,
      c = markers[k % markers.length],
      throat = entry + k * H
    const multi = p.levels > 1
    slab(-w, 0, w, start, throat, floor)
    if (multi) {
      slab(-w, start, w, front, floor)
      slab(edge, front, w, rear, floor)
      slab(-w, rear, w, p.length, floor)
      if (k < p.levels - 1) {
        slab(-w, front, edge, rear, floor, floor + H)
        for (const u of [-w + 0.38, edge - 0.41])
          plane(yellow, u, front, u + 0.106, rear, floor + 0.018, floor + H + 0.018)
        arrow(edge - 2.62, (front + rear) * 0.5, floor + H * 0.5, 1, H / (rear - front))
      } else box(dark, edge - rampWidth / 2, front - 0.063, floor + h * 0.5, rampWidth, 0.12, h)
      if (!k) box(dark, edge - rampWidth / 2, rear + 0.063, floor + h * 0.5, rampWidth, 0.12, h)
      box(concrete, edge, (front + rear) / 2, floor + H / 2, 0.24, rear - front, H)
      for (const v of [front, rear]) {
        const t = v === front ? 0.08 : -0.08
        box(dark, edge, v + t, floor + 1.12, 0.269, 0.18, 2.24)
        if (near)
          for (let i = 0; i < 6; i++)
            box(yellow, edge, v + t, floor + 0.206 + i * 0.32, 0.282, 0.194, 0.159)
      }
      arrow(edge + 2.66, (front + rear) * 0.5, floor, -1)
    } else slab(-w, start, w, p.length, floor)
    for (const s of [-1, 1]) {
      const u = (w - 0.081) * s
      wall(concrete, u, 0, u, p.length, Math.min(throat, floor) - 0.27, Math.max(throat, floor) + H)
      wall(c, u - s * 0.017, start, u - s * 0.017, p.length, floor + 0.982, floor + 1.41)
      wall(dark, u - s * 0.018, start, u - s * 0.018, p.length, floor, floor + 0.186)
      if (!k) {
        const end = p.gate + s * p.span * 0.5
        wall(concrete, u, 0.072, end, 0.072, throat - 0.18, throat + H)
        box(yellow, end + s * 0.088, 0.131, throat + 0.714, 0.165, 0.226, 1.425)
      }
    }
    if (k) wall(concrete, w, 0.072, -w, 0.072, throat - 0.21, throat + H)
    wall(concrete, -w, p.length - 0.081, w, p.length - 0.081, floor - 0.18, floor + H)
    wall(c, -w, p.length - 0.104, w, p.length - 0.104, floor + 0.65, floor + 2.13)
    const back = p.length - 0.123
    wall(dark, -1.06, back, 1.06, back, floor + 0.49, floor + 2.23)
    const digit = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111][(k + 1) % 10]
    for (let j = 0; j < 7; j++)
      if (digit & (1 << j)) {
        const u = [0, 0.31, 0.31, 0, -0.31, -0.31, 0][j],
          y = floor + [1.96, 1.68, 1.09, 0.794, 1.09, 1.68, 1.39][j]
        const a = u ? 0.056 : 0.33,
          b = u ? 0.29 : 0.056
        wall(paint, u - a, back - 0.012, u + a, back - 0.012, y - b, y + b)
      }
    const min = Math.max(6, start + 1),
      count = Math.max(1, Math.floor((p.length - 5 - min) / 2.72))
    const left = multi ? edge : -w
    for (let j = 0; j <= count; j++) {
      const v = min + (j * (p.length - 5 - min)) / count
      plane(paint, w - 4.58, v, w - 0.23, v + 0.098, floor + 0.017)
      if (w - left > 15) plane(paint, left + 0.22, v, left + 4.81, v + 0.098, floor + 0.017)
      if (near && j < count) {
        const t = v + 1.35
        box(dark, w - 0.751, t, floor + 0.058, 0.168, 1.744, 0.115)
        for (const s of [-1, 1])
          box(yellow, w - 0.751, t + s * 0.523, floor + 0.12, 0.167, 0.273, 0.016)
      }
      if (j % 3 === 0) {
        const x = (w + left) / 2
        box(0x686a67, x, v, floor + h - 0.088, 1.87, 0.304, 0.154)
        plane(
          0xe3debf,
          x - 0.791,
          v - 0.115,
          x + 0.791,
          v + 0.115,
          floor + h - 0.17,
          floor + h - 0.17,
          true
        )
        plane(
          0xffe7aa,
          x - 0.78,
          v - 0.11,
          x + 0.78,
          v + 0.11,
          floor + h - 0.179,
          floor + h - 0.179,
          true,
          light
        )
        if (near) {
          box(0x777673, x, v + 0.42, floor + h - 0.089, w - left, 0.218, 0.171)
          box(
            0x8d5546,
            x + 1.794,
            v,
            floor + h - 0.104,
            0.087,
            Math.min(7, 2 * (v - start), 2 * (p.length - v)),
            0.097
          )
        }
      }
    }
  }
}
