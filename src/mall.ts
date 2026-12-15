import { approachesOfMall } from './approach'
import { campusPaving, aprons, welchFlight, westMall } from './hallsPlan'
import { universityPoint } from './universityPlan'
import campus from './data/university.json'
import { cx, cz } from './extensionPlan'
import { Batch, type V } from './mesh'
import type { Point } from './world'
import data from './data/gardens.json'
import { littlefield } from './littlefield'

type Ground = (x: number, z: number) => number
const limestone = 0xe2cdb0,
  granite = 0xaa8973,
  metal = 0x395045,
  water = 0x457c77

// Follow the DEM even through the steep drop south of the main building.
// Split the long triangles of the mapped plaza before raising the corners.
function drape(g: Batch, p: Point[], ground: Ground, color: number, h: number, holes: Point[][] = []) {
  const surface = new Batch()
  surface.cap(p, 0, color, holes)
  const points = holes.length ? p.concat(...holes) : p
  function triangle(a: Point, b: Point, c: Point) {
    const v = [a, b, c]
    const lengths = v.map(([x, z], i) => Math.hypot(x - v[(i + 1) % 3][0], z - v[(i + 1) % 3][1]))
    const longest = Math.max(...lengths)
    if (longest > 6) {
      const i = lengths.indexOf(longest)
      const e = v[i],
        f = v[(i + 1) % 3],
        third = v[(i + 2) % 3]
      const mid: Point = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2]
      triangle(e, mid, third)
      triangle(mid, f, third)
      return
    }
    const offset = g.pos.length / 3
    for (const [x, z] of v) g.vertex(x, ground(x, z) + h, z, color)
    g.idx.push(offset, offset + 1, offset + 2)
  }
  for (let j = 0; j < surface.idx.length; j += 3)
    triangle(points[surface.idx[j]], points[surface.idx[j + 1]], points[surface.idx[j + 2]])
}

function roundPool(g: Batch, ground: Ground, [x, z]: Point) {
  const y = ground(x, z)
  g.cyl(granite, x, y + 0.13, z, 3.1, 0.67, 0, 0, 32)
  g.cyl(limestone, x, y + 0.5, z, 3.19, 0.21, 0, 0, 32)
  g.cyl(water, x, y + 0.612, z, 2.88, 0.05, 0, 0, 32)
  g.cyl(0x907969, x, y + 1.14, z, 0.28, 1.18)
  g.cyl(0xbb9c7d, x, y + 1.78, z, 1.19, 0.19, 0, 0, 24)
  g.cyl(metal, x, y + 2.12, z, 0.148, 0.62)
  for (let j = 0; j < 12; j++) {
    const a = (Math.PI * j) / 6
    g.cyl(0xb9d0c5, x + Math.cos(a) * 1.14, y + 1.17, z + Math.sin(a) * 1.14, 0.035, 1.18, 0, 0, 6)
  }
}
export function gardenPaths(g: Batch, grass: Batch, ground: Ground) {
  drape(
    g,
    campus.plaza.p.map(([x, z]) => universityPoint(x, z)),
    ground,
    0xc7ae91,
    0.115
  )
  // Continue the narrow central path with a landing across all seven
  // doors so the two side lawns terminate short of the stone thresholds.
  for (let k = -7; k < 7; k++) {
    const x = k * 2.74 - 0.41
    const p = [
      [x, 27.65],
      [x, 32.48],
      [x + 2.74, 32.48],
      [x + 2.74, 27.65],
    ]
    drape(
      g,
      p.map(([a, b]) => universityPoint(a, b)),
      ground,
      k % 2 ? 0xd4be9e : 0xceb89b,
      0.15
    )
  }
  drape(g, westMall, ground, 0xc5a484, 0.108)
  // The entrance terrace runs up the eastern side of the old library.
  drape(
    g,
    [
      [-68.17, 47],
      [-60.78, 47],
      [-60.77, 94.19],
      [-67.62, 94.2],
    ].map(([a, b]) => universityPoint(a, b)),
    ground,
    0xcdb699,
    0.118
  )
  drape(g, data.main as Point[], ground, 0xcdb092, 0.101)
  drape(grass, data.lawn as Point[], ground, 0x688039, 0.076)
  for (const apron of aprons) drape(g, apron, ground, 0xcdb392, 0.085)
  for (const { p, holes } of campusPaving) drape(g, p, ground, 0xddc09e, 0.078, holes)
  // Split the 37 cm change over the mapped flight into broad treads.
  // Follow the lateral fall of the terrain on each side.
  const [[sx, sz], [ex, ez]] = welchFlight
  const run = Math.hypot(ex - sx, ez - sz)
  const atStep = (tread: number, k: number, r: number): V => {
    const x = sx + ((ex - sx) * k) / 5 - ((ez - sz) * r) / run
    const z = sz + ((ez - sz) * k) / 5 + ((ex - sx) * r) / run
    const v = sx + ((ex - sx) * (tread + 0.5)) / 5 - ((ez - sz) * r) / run
    const w = sz + ((ez - sz) * (tread + 0.5)) / 5 + ((ex - sx) * r) / run
    return [x, ground(v, w) + 0.077, z]
  }
  for (let i = 0; i < 5; i++) {
    const a = atStep(i, i, -1.2),
      b = atStep(i, i, 1.2)
    const d = atStep(i, i + 1, -1.2),
      c = atStep(i, i + 1, 1.2)
    g.quad(a, b, c, d, i % 2 ? 0xd7c3a9 : 0xcbb99f)
    g.quad(d, c, [c[0], c[1] - 0.157, c[2]], [d[0], d[1] - 0.157, d[2]], 0x886f52)
  }
  const joined = new Set(data.junction.used)
  for (const [faces, color] of [
    [data.junction.stone, 0xdac1a0],
    [data.junction.brick, 0x98593e],
  ] as const)
    for (const face of faces) drape(g, face as Point[], ground, color, 0.088)
  for (const [i, path] of data.paths.entries()) {
    if (joined.has(i)) continue
    // The Great Walk has its own checkerboard surface and borders.
    if (path.id === 25795452) continue
    const p = path.paving ?? path.p
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1],
        [X, Z] = p[i],
        l = Math.hypot(X - x, Z - z)
      if (l < 0.05) continue
      const u = (X - x) / l,
        v = (Z - z) / l,
        n = Math.ceil(l / 2.7)
      function at(t: number, d: number): V {
        const a = x + t * u + d * v,
          b = z + t * v - d * u
        // Bury the last strip under the stone terrace at the ring.
        // An exposed second face casts narrow bands on the paving.
        const h = Math.hypot(a - cx, b - cz) < 22.15 ? 0.008 : 0.061 + (path.id % 13) * 0.002
        return [a, ground(a, b) + h, b]
      }
      for (let j = 0; j < n; j++) {
        const a = (j * l) / n - 0.03,
          b = ((j + 1) * l) / n + 0.03,
          w = path.w / 2
        g.quad(at(a, -w), at(b, -w), at(b, w), at(a, w), z < -800 ? 0xddc09e : 0xb5a990)
        if (path.w > 3)
          for (const side of [-1, 1])
            g.quad(
              at(a, side * w),
              at(a, side * (w + 0.19)),
              at(b, side * (w + 0.19)),
              at(b, side * w),
              0x97583b
            )
      }
    }
  }
  approachesOfMall(g, grass, ground)
  for (const id of ['1512783792', '1512783793'] as const)
    drape(grass, data.approach[id].p.slice(0, -1) as Point[], ground, 0x657a3d, 0.044)
  littlefield(g, ground)
  for (const p of data.fountains) roundPool(g, ground, p as Point)
}
