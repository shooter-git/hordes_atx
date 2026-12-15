import park from './data/wooldridgePark.json'
import { countyPoint as map, inCounty } from './civicGrade'
import { bandstandMesh } from './bandstand'
import type { Batch, V } from './mesh'
import type { Point } from './world'
export const squareTrees = [...park.crowns, ...park.courthouse].map(
  ([u, v, h, w, node]): [number, number, number, number, number] => [...map(u, v), h, w, node ?? 0]
)
export function replacedTree([x, z]: Point) {
  if (x < -610 || x > -460 || z < 180 || z > 330) return false
  const [u, v] = inCounty(x, z)
  return u > 19 && u < 113 && v > 66 && v < 164
}
export function wooldridge(
  g: Batch,
  night: Batch,
  near: boolean,
  ground: (x: number, z: number) => number
) {
  bandstandMesh(g, near)
  function at(u: number, v: number, h = 0): V {
    const [x, z] = map(u, v)
    return [x, ground(x, z) + h, z]
  }
  diagonalWalk(g, at)
  // Fan the sitting area from an interior point. Keep the edge samples
  // close enough together to follow the hillside.
  const center = [39.17, 76.64]
  for (let j = 0; j < park.seat.length; j++) {
    const a = park.seat[j],
      b = park.seat[(j + 1) % park.seat.length]
    const sample = (i: number, k: number) => {
      const f = (axis: number) =>
        center[axis] + ((a[axis] + ((b[axis] - a[axis]) * i) / 8 - center[axis]) * k) / 10
      return at(f(0), f(1), 0.059)
    }
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 10; k++)
        g.quad(sample(i, k), sample(i + 1, k), sample(i + 1, k + 1), sample(i, k + 1), 0xb7aa91)
  }
  for (let i = 0; i < 7; i++) {
    const u = 108.07 + (i + 0.5) * 0.403,
      h = 31.44 + i * 0.133
    const [x, z] = map(u, 133.58)
    g.box(0xc2b7a7, x, h - 0.308, z, 0.405, 0.677, 5.18, -0.306)
  }
  if (!near) return
  for (const [u, v] of [
    [40.58, 87.9],
    [40.54, 74.15],
  ]) {
    const a = at(u, v)
    const box = (tone: number, y: number, w: number, h: number, d: number, offset: number) =>
      g.box(tone, a[0] - 0.716 * offset, a[1] + y, a[2] + 0.698 * offset, w, h, d, -0.797)
    for (let j = 0; j < 6; j++) box(0x875c3f, 0.49, 2.98, 0.076, 0.07, (j - 2.5) * 0.084)
    for (let j = 0; j < 4; j++) box(0x865f49, 0.626 + j * 0.109, 2.98, 0.082, 0.072, 0.268)
    for (const p of [-1.09, 0, 1.09])
      g.box(0x363935, a[0] + 0.699 * p, a[1] + 0.208, a[2] + 0.714 * p, 0.086, 0.557, 0.491, -0.797)
  }
  for (const [u, v] of [
    [104.42, 134.39],
    [67.74, 158.78],
  ]) {
    g.cyl(0x33443d, ...at(u, v, 0.827), 0.048, 1.81)
    const angle = u > 90 ? Math.PI / 2 : 0
    const [x, y, z] = at(u, v, 1.637)
    g.box(0x303d35, x, y, z, 0.753, 0.855, 0.081, angle - 0.306)
    for (let j = 0; j < 14; j++)
      g.box(
        0x968761,
        x + 0.045 * Math.sin(angle - 0.306),
        y + 0.25 - j * 0.04,
        z + 0.045 * Math.cos(angle - 0.306),
        j % 3 ? 0.573 : 0.437,
        0.009,
        0.011,
        angle - 0.306
      )
  }
  for (const [u, v] of [
    [44.9, 90.8],
    [65.2, 102.27],
    [86.41, 122.64],
    [42.9, 139.9],
    [66.73, 155.92],
  ]) {
    const [x, y, z] = at(u, v)
    g.cyl(0x2b302c, x, y + 2, z, 0.057, 4.02)
    g.cyl(0x3a403e, x, y + 0.264, z, 0.134, 0.596)
    for (let i = 0; i < 10; i++) {
      const a = ((i + 0.5) * Math.PI) / 10
      g.cyl(
        0x282a29,
        x + 0.426 * (1 - Math.cos(a)),
        y + 4 + 0.426 * Math.sin(a),
        z,
        0.034,
        0.145,
        0,
        -a,
        7
      )
    }
    g.cyl(0x282926, x + 0.852, y + 3.935, z, 0.238, 0.143)
    night.oval(0xffcf8f, x + 0.852, y + 3.844, z, 0.205, 0.066, 0.205)
  }
}

export function diagonalWalk(g: Batch, at: (u: number, v: number, h: number) => V) {
  // Sample the same grade along the mapped path, including the flared landing.
  // Interpolate the surveyed turns without changing any control point.
  const route: number[][] = []
  for (let j = 0; j < park.walk.length - 1; j++) {
    const a = park.walk[Math.max(0, j - 1)],
      b = park.walk[j],
      c = park.walk[j + 1],
      d = park.walk[Math.min(j + 2, park.walk.length - 1)]
    for (let i = 0; i < 6; i++) {
      const t = i / 6
      route.push(
        b.map(
          (v, k) =>
            v +
            0.5 *
              t *
              (c[k] -
                a[k] +
                t * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + t * (3 * v - 3 * c[k] + d[k] - a[k])))
        )
      )
    }
  }
  route.push(park.walk.at(-1)!)
  const side = route.map(([u, v], i) => {
    const a = route[Math.max(0, i - 1)],
      b = route[Math.min(route.length - 1, i + 1)]
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    // Turn gradually to meet the straight stair edge as the walk widens.
    const remaining = route.length - 1 - i
    const angle = Math.atan2(dz, dx) * Math.min(1, remaining / 6)
    const radius = 1.17 + 1.42 * Math.max(0, 1 - remaining / 7)
    return [u, v, -Math.sin(angle) * radius, Math.cos(angle) * radius]
  })
  for (let j = 1; j < side.length; j++) {
    const a = side[j - 1],
      b = side[j]
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.62)
    const node = (i: number, s: number) => {
      const f = (k: number) => a[k] + ((b[k] - a[k]) * i) / n
      return at(f(0) + s * f(2), f(1) + s * f(3), 0.037)
    }
    for (let i = 0; i < n; i++)
      for (let k = -2; k < 2; k++) {
        const x = k * 0.5,
          y = x + 0.5
        g.quad(
          node(i, x),
          node(i, y),
          node(i + 1, y),
          node(i + 1, x),
          (i + j) % 4 === 0 ? 0xc6b89e : 0xcfc3ab
        )
      }
  }
}
