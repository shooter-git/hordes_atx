import { avenue } from './avenuePlan'
import type { Batch, V } from './mesh'
type Grade = (x: number, z: number) => number
type Row = [u: number, v: number, U: number, V: number]
const tarmac = 0xbfbcb7,
  apron = 0xd0c7b7
function point(ground: Grade, u: number, v: number, h: number): V {
  const [x, z] = avenue(u, v)
  return [x, ground(x, z) + h, z]
}

// Each band interpolates two surveyed edges. Neighbours use the same
// stations so a change of pitch across the alley leaves no open seam.
function band(g: Batch, ground: Grade, a: Row, b: Row, n: number, m: number, color: number, h = 0.063) {
  const start = g.pos.length / 3
  for (let j = 0; j <= m; j++) {
    const t = j / m,
      left = a[0] + (b[0] - a[0]) * t,
      right = a[2] + (b[2] - a[2]) * t,
      near = a[1] + (b[1] - a[1]) * t,
      far = a[3] + (b[3] - a[3]) * t
    for (let i = 0; i <= n; i++) {
      const [x, y, z] = point(ground, left + ((right - left) * i) / n, near + ((far - near) * i) / n, h)
      g.vertex(x, y, z, color, x / 6, z / 6)
      if (j && i) {
        const d = start + j * (n + 1) + i,
          c = d - 1,
          k = d - n - 1
        g.idx.push(k - 1, c, k, c, d, k)
      }
    }
  }
}
export function secondLotRoad(asphalt: Batch, ground: Grade) {
  const strip = (a: Row, b: Row, n: number, m: number, c = tarmac) => band(asphalt, ground, a, b, n, m, c)
  // City 690609. The northern neck lines up with the lowered slabs on
  // Third. Separate last four metres at the east to follow the dogleg.
  const north = [
    [-159.57, 1121.15],
    [-109.57, 1121.52],
    [-104.69, 1121.56],
    [-101.6, 1121.58],
    [-95.76, 1121.63],
    [-60.58, 1121.6],
    [-56.52, 1121.6],
  ]
  const seam = [
    [-159.47, 1142.14],
    [-109.57, 1142.18],
    [-104.69, 1142.19],
    [-101.6, 1142.23],
    [-95.76, 1142.32],
    [-60.46, 1142.97],
    [-56.32, 1143.06],
  ]
  const south = [
    [-159.44, 1147.39],
    [-109.57, 1147.21],
    [-104.69, 1147.2],
    [-101.6, 1147.19],
    [-95.76, 1147.18],
    [-60.22, 1147.13],
    [-56.32, 1147.13],
  ]
  const end = [
    [-159.83, 1149.3],
    [-109.54, 1149.66],
    [-104.69, 1150.63],
    [-101.6, 1150.66],
    [-95.76, 1150.73],
    [-60.19, 1151.07],
    [-56.32, 1151.07],
  ]
  const sections = [22, 3, 2, 3, 15, 2]
  function row(a: number[][], i: number): Row {
    return [a[i][0], a[i][1], a[i + 1][0], a[i + 1][1]]
  }
  for (let i = 0; i < sections.length; i++) {
    const n = sections[i],
      a = row(north, i),
      b = row(seam, i),
      c = row(south, i)
    strip([a[0], 1118.64, a[2], 1118.64], a, n, 1, i === 3 ? tarmac : apron)
    strip(a, b, n, 10)
    strip(b, c, n, 3, i === 5 ? apron : tarmac)
    if (i !== 1) strip(c, row(end, i), n, 2, apron)
  }
  // The outer flares and the pedestrian crossings belong to the curb
  // mesh. Overlap only their low inner lips with straight asphalt.
  strip([-162.49, 1142.39, -159.47, 1142.14], [-162.25, 1147.44, -159.44, 1147.39], 2, 3)
  // City 521437. Approach the southbound outlet on the survey axis.
  // Keep the warehouse-side apron distinct from the sloping drive.
  const outlet: Row = [-108.66, 1211.79, -104.81, 1211.45]
  const start = row(south, 1)
  const juncture: Row = [-109.54, 1149.66, -104.695, 1149.66]
  const sidewalk: Row = [-108.75, 1206.32, -104.8, 1206.32]
  strip(start, juncture, 3, 2)
  strip(juncture, sidewalk, 3, 27)
  strip(sidewalk, outlet, 3, 3)
  strip([-111.14, 1149.648, -109.54, 1149.66], [-111.54, 1206.32, -108.75, 1206.32], 1, 27, apron)
}

function divider(g: Batch, ground: Grade, u: number, v: number, d: number, color: number) {
  for (let j = 0; j < 3; j++) {
    const p = (x: number, k: number) => point(ground, u + x, v + d * (k / 3), 0.084)
    g.quad(p(-0.047, j), p(-0.047, j + 1), p(0.047, j + 1), p(0.047, j), color)
  }
}
function stop(g: Batch, ground: Grade, u: number, v: number, i: number) {
  // Tapered aggregate stops at the low line of returns in the north row.
  const p = (x: number, s: number, h: number) => point(ground, u + x, v + s, h + 0.058)
  const c = [0x98958b, 0xb1aa9d, 0xaba69b, 0xb4afa5][i % 4]
  for (const sign of [-1, 1]) {
    const d = 0.126 * sign,
      e = 0.073 * sign
    g.quad(p(-0.851, d, -0.026), p(0.851, d, -0.026), p(0.793, e, 0.141), p(-0.793, e, 0.141), c)
    g.quad(
      p(0.851 * sign, -0.126, -0.026),
      p(0.851 * sign, 0.126, -0.026),
      p(0.793 * sign, 0.073, 0.141),
      p(0.793 * sign, -0.073, 0.141),
      0x89857d
    )
  }
  g.quad(
    p(-0.793, -0.073, 0.141),
    p(-0.793, 0.073, 0.141),
    p(0.793, 0.073, 0.141),
    p(0.793, -0.073, 0.141),
    c
  )
}
function bays(g: Batch, ground: Grade) {
  // Fit to survey returns on the west. East strips use a similar
  // module with wider gaps around the through links.
  for (const [start, count, pitch, north] of [
    [-159.02, 20, 2.75, 1],
    [-95.31, 14, 2.739, 1],
    [-158.07, 3, 2.79, 0],
    [-141.34, 12, 2.79, 0],
    [-95.04, 13, 2.69, 0],
  ]) {
    for (let i = 0; i <= count; i++) {
      const u = start + pitch * i,
        v = north ? 1122.31 + 0.0059 * (u + 159) : 1140.81 + 0.003 * (u + 159)
      divider(
        g,
        ground,
        u,
        v,
        north ? 5.46 : -5.22,
        [0xcbc8bb, 0xb0ae9f, 0xbeb9a9, 0xd5cfbe, 0xbbb7ad][(i + count) % 5]
      )
      if (north && i < count) stop(g, ground, u + pitch * 0.5, v + 0.451, i)
    }
  }
}

// The City walk has three strips: the shop apron, a clear centre
// band and a curbside furnishing zone. Only finish the first two here.
function promenade(g: Batch, ground: Grade) {
  for (const [left, right, front, n] of [
    [-160.22, -111.59, 1205.08, 21],
    [-104.69, -61.63, 1205.989, 19],
  ]) {
    const span = (right - left) / n
    for (let i = 0; i < n; i++) {
      const x = left + span * i,
        X = x + span
      const line = (u: number) => 1209.93 + 0.0089 * (u + 151)
      const back = (u: number) => front + (u - left) * 0.0076
      const at = (u: number, v: number, h: number) => point(ground, u, v, h)
      const p = (u: number, d: number, h: number) => at(u, line(u) + d, h)
      const tint = [0xb8b2a6, 0xbcb6ab, 0xbab5ab, 0xbab4a8][(i + n) % 4]
      // Joint widths include the shaded bevel. Keep the paint above the
      // surveyed grade and below the existing curb lip.
      for (const u of [x, X]) {
        const a = g.pos.length / 3
        for (const [v, h, c] of [
          [back(u), 0.119, tint],
          [(back(u) + line(u)) * 0.5, 0.131, tint],
          [line(u) - 0.101, 0.138, tint],
          [line(u), 0.14, 0x827e73],
          [line(u) + 0.081, 0.14, 0xc9c3b8],
          [line(u) + 2.204, 0.151, 0xc3bdaf],
          [line(u) + 2.28, 0.152, 0x8a8175],
          [line(u) + 2.331, 0.086, 0x948f83],
        ]) {
          const [a1, y, b] = at(u, v, h)
          g.vertex(a1, y, b, c)
        }
        if (u === X)
          for (let j = 0; j < 7; j++) {
            const t = a + j
            g.idx.push(t - 8, t - 7, t, t, t - 7, t + 1)
          }
      }
      g.quad(
        p(x, 0, 0.147),
        p(x, 2.24, 0.159),
        p(x + 0.027, 2.24, 0.159),
        p(x + 0.027, 0, 0.147),
        0x817c73
      )
      const b = back(x)
      g.quad(
        at(x, b, 0.124),
        p(x, -0.124, 0.145),
        p(x + 0.024, -0.124, 0.145),
        at(x + 0.024, b, 0.124),
        0x968e81
      )
    }
  }
}
function cafe(g: Batch, ground: Grade) {
  // Silver café chairs and pale two-tops below the paired transoms.
  // The central doorway rails and the band south of the awning stay open.
  for (const u of [-102.19, -94.26]) {
    const v = 1207.39 + 0.0076 * (u + 104.79)
    const [x, y, z] = point(ground, u, v, 0.134)
    const metal = 0x899399
    g.cyl(metal, x, y + 0.356, z, 0.061, 0.727, 0, 0, 8)
    g.cyl(0x666b6d, x, y + 0.048, z, 0.247, 0.066, 0, 0, 10)
    g.cyl(0xd8d8ce, x, y + 0.749, z, 0.382, 0.056, 0, 0, 16)
    for (const s of [-1, 1]) {
      const t = u + s * 0.648
      function local(a: number, b: number, h: number): V {
        const [x, z] = avenue(t + s * a, v + b)
        return [x, y + h, z]
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          g.box(
            metal,
            ...local(0.179 * a, 0.161 * b, 0.216),
            0.033,
            0.46,
            0.036,
            -0.306,
            0,
            0.091 * a * s
          )
        }
      g.box(0xadb6b9, ...local(0, 0, 0.464), 0.423, 0.046, 0.409, -0.306)
      for (const b of [-1, 1])
        g.box(metal, ...local(0.211, b * 0.183, 0.641), 0.033, 0.436, 0.035, -0.306, 0, -0.142 * s)
      g.box(0xb1b8b7, ...local(0.239, 0, 0.851), 0.041, 0.044, 0.398, -0.306)
      g.box(metal, ...local(0.224, 0, 0.68), 0.026, 0.312, 0.153, -0.306, 0, -0.142 * s)
    }
  }
}

export function secondLot(g: Batch, light: Batch, ground: Grade) {
  bays(g, ground)
  promenade(g, ground)
  cafe(g, ground)
  // Small recessed pools of warm light along the warehouse soffit.
  // This is the near emissive batch. Street lighting is independent.
  for (let i = 0; i < 8; i++) {
    const u = -160.23 + (i + 0.5) * 6.129,
      v = 1207.46 + 0.0084 * (u + 160.23)
    const [x, z] = avenue(u, v)
    g.box(0x393c3d, x, 17.737, z, 0.492, 0.115, 0.252, -0.306)
    const p = (a: number, b: number): V => {
      const [x, z] = avenue(u + a, v + b)
      return [x, 17.671, z]
    }
    light.quad(p(-0.191, -0.09), p(0.191, -0.09), p(0.191, 0.09), p(-0.191, 0.09), 0xffdeb0)
  }
}
