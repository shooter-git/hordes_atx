import type { Batch, V } from './mesh'
import type { Point, Road } from './world'
import { avenue, inAvenue } from './avenuePlan'
import { north, south, apron, overlook, piers, spanHeight, spanPolygon } from './butlerPlan'

const steel = 0x889197,
  shade = 0x4a565b
const Y = spanHeight + 0.038
function world(p: Point, h: number): V {
  const [x, z] = avenue(...p)
  return [x, Y + h, z]
}

// Cut the last strip of each approach squarely against the apron.
// Use the same cap for every lateral subdivision of the path.
export function trailLanding(r: Road, i: number) {
  if (!r.foot || r.bridge !== undefined) return
  const [x, z] = r.p[0]
  const west = x === -562.6 && z === 1277.2 && i === r.p.length - 1
  const east = x === -449.6 && z === 1356.2 && i === 1
  if (!west && !east) return
  const [l, h] = west ? [north[0], south[0]] : [apron[1], apron[2]]
  return {
    west,
    point: (side: number): V => {
      const t = 0.5 - side / r.w
      return world([l[0] + t * (h[0] - l[0]), l[1] + t * (h[1] - l[1])], 0)
    },
  }
}

export function butlerSpan(g: Batch, light: Batch) {
  const start = g.pos.length / 3
  g.cap(spanPolygon, Y, 0xbfb9a7)
  const slab = g.pos.length / 3
  for (const point of piers) {
    const [x, z] = avenue(...point)
    g.cyl(0x89897d, x, (Y - 1.2) / 2, z, 0.42, Y + 0.1, 0, 0, 14)
    g.cyl(0x77786e, x, Y - 0.66, z, 0.67, 0.25, 0, 0, 14)
  }
  // Galvanized webs and a row of lit pickets following each curved
  // panel. The observed seaward diagonals alternate in direction.
  function edge(line: Point[], diagonal: boolean, rail = true) {
    for (let i = 1; i < line.length; i++) {
      const [x, z] = avenue(...line[i - 1]),
        [X, Z] = avenue(...line[i])
      const len = Math.hypot(X - x, Z - z),
        yaw = Math.atan2(X - x, Z - z)
      const u = (X - x) / len,
        v = (Z - z) / len
      const bar = (m: Batch, c: number, y: number, w: number, h: number) =>
        m.box(c, (x + X) / 2, Y + y, (z + Z) / 2, w, h, len + 0.014, yaw)
      bar(g, 0x988f80, -0.115, 0.115, 0.224)
      bar(g, shade, -0.393, 0.115, 0.333)
      for (const y of [-0.24, -0.56]) bar(g, steel, y, 0.22, 0.043)
      if (!rail) continue
      bar(g, 0x757d7d, 0.052, 0.14, 0.104)
      bar(g, steel, 0.158, 0.06, 0.053)
      bar(g, 0x9ba4a4, 1.217, 0.072, 0.065)
      bar(light, 0xffc26b, 1.248, 0.086, 0.029)
      bar(g, 0xb6bbbb, 1.31, 0.119, 0.097)
      const panels = Math.max(1, Math.round(len / 1.72))
      const n = Math.max(2, Math.round(len / panels / 0.121))
      const pitch = len / (panels * n)
      for (let j = 0; j < panels * n; j++) {
        const post = j % n === 0
        const a = pitch * j
        if (post) {
          g.box(steel, x + a * u, Y + 0.65, z + a * v, 0.078, 1.26, 0.064, yaw)
          g.box(shade, x + a * u, Y + 0.113, z + a * v, 0.143, 0.056, 0.145, yaw)
        } else {
          const tilt = diagonal ? (j % 2 ? 0.051 : -0.051) : 0
          g.box(steel, x + a * u, Y + 0.691, z + a * v, 0.022, 1.057, 0.019, yaw, tilt)
        }
      }
      if (i === line.length - 1) g.box(steel, X, Y + 0.65, Z, 0.078, 1.26, 0.064, yaw)
    }
  }
  edge(north, false)
  edge(south, true)
  edge(overlook, true)
  edge(apron.slice(0, 2), false, false)
  // Use the adjacent concrete panel boundaries for the transverse
  // joints. Keep them level with the walking surface.
  for (let i = 1; i < south.length - 1; i += 2) {
    const b = south[i],
      a = north.reduce((best, q) =>
        Math.hypot(q[0] - b[0], q[1] - b[1]) < Math.hypot(best[0] - b[0], best[1] - b[1]) ? q : best
      )
    const [x, z] = avenue(...a),
      [X, Z] = avenue(...b)
    const yaw = Math.atan2(X - x, Z - z),
      len = Math.hypot(X - x, Z - z)
    g.box(shade, (x + X) / 2, Y - 0.4, (z + Z) / 2, 0.118, 0.29, len - 0.18, yaw)
  }
  // Encode a local position on the shared city material. UVs are per
  // triangle, so rail spill stops exactly at the edge of the casting.
  for (let i = start; i < g.pos.length / 3; i++) {
    const [u, v] = inAvenue(g.pos[3 * i], g.pos[3 * i + 2])
    if (i < slab) {
      g.uv[2 * i] = 9600 + u
      g.uv[2 * i + 1] = v - 1400
    } else {
      g.uv[2 * i] = 9850 + u
      g.uv[2 * i + 1] = g.pos[3 * i + 1] - Y
    }
  }
}
