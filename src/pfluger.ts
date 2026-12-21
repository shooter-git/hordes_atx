import type { Batch, V } from './mesh'

type Point = [number, number, number, number]
type Track = { id: string; points: Point[] }

// Stations are measured along the horizontal projection. Heights stay on
// the survey line even where two complete turns occupy the same map cell.
type Station = ReturnType<ReturnType<typeof route>['at']>
function route({ id, points }: Track) {
  const length = [0]
  for (let i = 1; i < points.length; i++) {
    const [x, z] = points[i - 1]
    length.push(length[i - 1] + Math.hypot(points[i][0] - x, points[i][1] - z))
  }
  const total = length[length.length - 1]
  function sample(s: number): Point {
    s = Math.max(0, Math.min(total, s))
    let i = 1
    while (i < length.length - 1 && length[i] < s) i++
    const a = points[i - 1],
      b = points[i],
      t = (s - length[i - 1]) / (length[i] - length[i - 1] || 1)
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
      a[3] + (b[3] - a[3]) * t,
    ]
  }
  const stairs = id === 'stairs',
    spiral = id === 'spiral'
  function at(s: number) {
    const [x, z, y, width] = sample(s)
    // One transverse plane per station joins the full section, including
    // both flanges of the curved edge girders and each rail cap.
    const reach = stairs ? 0.53 : spiral ? 1.25 : 2.32
    const [a, b] = sample(s - reach),
      [A, B] = sample(s + reach)
    const l = Math.hypot(A - a, B - b) || 1,
      dx = (A - a) / l,
      dz = (B - b) / l
    const w = width * 0.5
    const p = (
      offset: number,
      h: number,
      along = s === 0 && (id === 'main' || id === 'south')
        ? -0.015
        : s === total && (id === 'main' || stairs || spiral)
          ? 0.015
          : 0
    ): V => [x - dz * offset + dx * along, y + 0.018 + h, z + dx * offset + dz * along]
    return { s, x, z, y, p, w, angle: Math.atan2(dx, dz) }
  }
  return { at, total, id, points, length, stairs, spiral }
}
type Route = ReturnType<typeof route>

// Clip rail runs at the actual branch margins. This leaves a continuous
// walkable fork at each end of the crossing, including the stair landing.
function overlaps([x, y, z]: V, path: Route) {
  for (let i = 1; i < path.points.length; i++) {
    const [a, b, h, w] = path.points[i - 1],
      [A, B, H, W] = path.points[i]
    const dx = A - a,
      dz = B - b,
      l = dx * dx + dz * dz
    if (!l) continue
    const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / l))
    if (Math.abs(y - h - t * (H - h)) > 1.02) continue
    if ((x - a - t * dx) ** 2 + (z - b - t * dz) ** 2 < ((w + t * (W - w)) * 0.5) ** 2) return true
  }
  return false
}

const iron = 0x515450,
  zinc = 0x969e9c,
  silver = 0xc2c7bd,
  lip = 0xd3c7af
const floor = 0xc0b5a1,
  shade = 0x827a70,
  girder = 0x7e4f38,
  flange = 0x55372a

function underside(g: Batch, path: Route, a: Station, b: Station) {
  const thin = path.spiral || path.stairs,
    north = path.id === 'main' && a.z < 958
  const depth = thin ? 0.29 : north ? 1.16 : 1.04
  const run = (side: number, offset: number, y: number) => {
    const edge = (p: Station) => p.p((p.w - offset) * side, y)
    return [edge(a), edge(b)]
  }
  g.quad(a.p(-a.w, -0.21), b.p(-b.w, -0.21), b.p(b.w, -0.21), a.p(a.w, -0.21), shade)
  for (const side of [-1, 1]) {
    const [l, r] = run(side, 0, -0.21)
    g.quad(l, r, b.p(b.w * side, 0), a.p(a.w * side, 0), lip)
    const inset = thin ? 0.27 : 0.57
    const [x, z] = run(side, inset, -0.21)
    const [u, v] = run(side, inset, -depth)
    const [U, V] = run(side, inset - 0.124, -depth)
    g.quad(u, v, z, x, girder)
    g.quad(u, v, V, U, flange)
  }
  if (!thin && path.id === 'main' && a.z > 958) {
    g.quad(a.p(0, -depth), b.p(0, -depth), b.p(0, -0.21), a.p(0, -0.21), flange)
  }
}

function deck(g: Batch, path: Route, a: Station, b: Station, index: number) {
  underside(g, path, a, b)
  // Flat treads follow the simulation ramp. Quantize the rise, leaving
  // the semicircular landing smooth and level between the two flights.
  const n = path.stairs ? Math.max(1, Math.ceil(Math.abs(a.y - b.y) / 0.155)) : 1
  let left = a
  for (let i = 1; i <= n; i++) {
    const right = i === n ? b : path.at(a.s + ((b.s - a.s) * i) / n)
    const lipRise = path.stairs ? (right.y - left.y) / 2 : 0
    const l = left.p(-left.w, lipRise),
      r = left.p(left.w, lipRise)
    const L = right.p(-right.w, -lipRise),
      R = right.p(right.w, -lipRise)
    if (path.spiral || path.stairs) {
      g.quad(l, r, R, L, path.stairs ? 0xc2ad94 : [0xc37e5c, 0xc88161, 0xc98261, 0xc88562][index % 4])
    } else {
      // The original bridge has a buff center and red margins. The
      // extension is a narrower uninterrupted concrete walk.
      const extension = path.id === 'main' && a.z < 958
      const width = (q: Station) => (extension ? q.w : Math.min(q.w * 0.72, 2.12))
      const deckPoint = (q: Station, side: number) => q.p(side * width(q), 0)
      g.quad(
        deckPoint(a, -1),
        deckPoint(a, 1),
        deckPoint(b, 1),
        deckPoint(b, -1),
        extension ? floor : index % 3 ? 0xcfa475 : 0xcfa679
      )
      if (!extension)
        for (const side of [-1, 1]) {
          const band = (q: Station) => q.p(side * Math.min(q.w, 3.68), 0)
          g.quad(
            deckPoint(a, side),
            band(a),
            band(b),
            deckPoint(b, side),
            index % 4 ? 0xb97458 : 0xbc7659
          )
          if (a.w > 3.68 || b.w > 3.68)
            g.quad(band(a), a.p(side * a.w, 0), b.p(side * b.w, 0), band(b), floor)
        }
    }
    if (Math.abs(lipRise) > 0.0001) {
      g.quad(l, r, left.p(left.w, 0), left.p(-left.w, 0), shade)
      g.quad(L, R, right.p(right.w, 0), right.p(-right.w, 0), shade)
      for (const side of [-1, 1])
        g.quad(
          left.p(side * left.w, lipRise),
          right.p(side * right.w, -lipRise),
          right.p(side * right.w, -0.12),
          left.p(side * left.w, -0.12),
          lip
        )
    }
    left = right
  }
  if (!path.stairs && !path.spiral && index % 2 === 0) {
    const q = path.at(a.s + 0.024)
    g.quad(a.p(-a.w, 0.006), a.p(a.w, 0.006), q.p(q.w, 0.006), q.p(-q.w, 0.006), 0x837967)
  }
}

function rail(
  g: Batch,
  a: Station,
  b: Station,
  side: number,
  top: number,
  wood: boolean,
  first: boolean,
  last: boolean,
  endRise = 0
) {
  const at = (q: Station, d: number, h: number) =>
    q.p(side * (q.w - 0.07 + d), h + (q === b && h > 1.1 ? endRise : 0))
  function panel(color: number, d: number, h: number, D: number, H: number) {
    g.quad(at(a, d, h), at(b, d, h), at(b, D, H), at(a, D, H), color)
  }
  const spiral = top > 1.4
  const curb = spiral ? 0.38 : 0.149
  const face = spiral && side > 0 ? 0x4d7470 : 0xa9afac
  const end = (q: Station, offset: number, h: number, t: number) =>
    q.p(side * (q.w - 0.07 + offset), h, t)
  panel(spiral ? 0x9b7156 : shade, -0.144, -0.008, -0.144, curb)
  panel(spiral ? 0xccac87 : lip, -0.144, curb, 0.07, curb)
  panel(0xa59886, 0.07, curb, 0.07, 0)
  if (wood) {
    panel(0x4e3426, -0.026, curb, -0.026, top - 0.09)
    for (let j = 0; j < 12; j++) {
      const base = curb + j * 0.095
      const inset = j > 9 ? 0.094 - (j - 9) ** 2 * 0.014 : 0.094
      panel([0x966244, 0x815038, 0x9c6745, 0x875437][j % 4], -inset, base, -inset, base + 0.088)
      panel(0x6e4731, 0.048, base, 0.048, base + 0.088)
      panel(0xad7a51, -inset, base + 0.088, 0.048, base + 0.088)
    }
    panel(0x946345, -0.038, top - 0.071, 0.05, top)
    return
  }
  // Paired faces give each narrow picket a readable edge when seen
  // along a tangent, including on the two superposed arcs.
  const run = b.s - a.s
  const count = Math.max(1, Math.round(run / (spiral ? 0.151 : 0.121)))
  const lower = curb + 0.085,
    upper = spiral ? top - 0.042 : top - 0.323
  panel(iron, -0.015, lower - 0.045, -0.015, lower)
  if (!spiral) panel(face, -0.023, upper, -0.023, upper + 0.046)
  const blend = (h: number, f: number, d: number): V => {
    const p = at(a, d, h),
      q = at(b, d, h)
    return [p[0] + f * (q[0] - p[0]), p[1] + f * (q[1] - p[1]), p[2] + f * (q[2] - p[2])]
  }
  for (let i = 1; i < count; i++) {
    const f = i / count,
      t = f + 0.022 / run
    g.quad(
      blend(lower, f, -0.014),
      blend(lower, t, -0.014),
      blend(upper, t, -0.014),
      blend(upper, f, -0.014),
      face
    )
    g.quad(
      blend(lower, t, -0.014),
      blend(lower, t, 0.012),
      blend(upper, t, 0.012),
      blend(upper, t, -0.014),
      zinc
    )
  }
  panel(face, -0.051, top - 0.044, -0.051, top)
  panel(silver, -0.051, top, 0.046, top)
  panel(zinc, 0.046, top, 0.046, top - 0.044)
  panel(iron, -0.051, top - 0.044, 0.046, top - 0.044)
  if (!spiral) {
    panel(silver, -0.145, 1.068, -0.101, 1.068)
    panel(zinc, -0.145, 1.022, -0.145, 1.068)
  }
  function post(q: Station) {
    const rise = q === b ? endRise : 0
    const p = (d: number, h: number, t: number) => end(q, d, h, t)
    const h = top - 0.04 + rise
    g.quad(
      p(-0.041, curb, -0.034),
      p(-0.041, curb, 0.034),
      p(-0.041, h, 0.034),
      p(-0.041, h, -0.034),
      face
    )
    for (const t of [-0.034, 0.034])
      g.quad(p(-0.041, curb, t), p(0.04, curb, t), p(0.04, h, t), p(-0.041, h, t), zinc)
    if (!spiral) g.box(zinc, ...p(-0.08, 1.017, 0), 0.127, 0.035, 0.042, q.angle)
  }
  post(a)
  if (last || (first && run < 0.1)) post(b)
}

// Lamp clusters 3.7–3.9 m above the 2017 deck returns.
const spiralPoles = [14.75, 22.5, 30.12, 37.75, 46.12, 53.56, 61.75, 69, 76.88]
function poleSites(id: string, side: number) {
  if (id === 'spiral' && side < 0) return spiralPoles
  if (id === 'main')
    return side < 0
      ? [14.5, 42.9, 54.5, 66.1, 77.5, 89.1, 102, 114.2, 148.5, 160.6, 172.9, 185, 195.5, 205.9, 217]
      : [93, 105.9, 151.9, 165, 174.8]
  if (id === 'east' && side > 0) return [4.2, 16.4, 27.1, 37]
  if (id === 'south' && side > 0) return [9.5, 31.1, 51.5, 63.2]
  return []
}
function standard(g: Batch, lights: Batch, q: Station, side: number, spiral: boolean) {
  const [x, y, z] = q.p(side * (q.w + (spiral ? 0.54 : 0.14)), 0)
  function cone(a: number, r: number, b: number, R: number, color: number) {
    const v = (i: number, h: number, w: number): V => [
      x + w * Math.cos((i * Math.PI) / 5),
      y + h,
      z + w * Math.sin((i * Math.PI) / 5),
    ]
    for (let i = 0; i < 10; i++) g.quad(v(i, a, r), v(i + 1, a, r), v(i + 1, b, R), v(i, b, R), color)
  }
  const r = spiral ? 0.31 : 0.185
  g.cyl(0x8c9594, x, y + 0.47, z, r, 1.62, 0, 0, 10)
  cone(1.28, r, 1.63, 0.069, silver)
  g.cyl(0x878d8b, x, y + 2.46, z, 0.061, 1.72, 0, 0, 8)
  g.cyl(iron, x, y + 3.27, z, 0.115, 0.058, 0, 0, 10)
  g.cyl(0xe6e1cc, x, y + 3.397, z, 0.126, 0.206, 0, 0, 10)
  lights.cyl(0xffcf88, x, y + 3.397, z, 0.129, 0.18, 0, 0, 10)
  cone(3.5, 0.13, 3.55, 0.41, silver)
  cone(3.55, 0.41, 3.705, 0.11, 0x747c79)
  g.cyl(iron, x, y + 3.73, z, 0.111, 0.052, 0, 0, 10)
  cone(3.756, 0.11, 3.838, 0.001, 0x96674f)
}

function railings(
  g: Batch,
  lights: Batch,
  path: Route,
  stations: Station[],
  others: Route[],
  rim: Map<string, Station>
) {
  // Leave the crossing trail unobstructed at both lower approaches.
  const stop = path.total - (path.stairs ? 2.5 : path.spiral ? 2.85 : 0)
  for (const side of [-1, 1]) {
    const exposed = (q: Station) =>
      q.s <= stop && !others.some((other) => overlaps(q.p((q.w - 0.07) * side, 0), other))
    const clear = stations.map(exposed)
    function trim(a: Station, b: Station) {
      let outside = a,
        inside = b
      for (let j = 0; j < 6; j++) {
        const q = path.at((outside.s + inside.s) * 0.5)
        if (exposed(q)) outside = q
        else inside = q
      }
      return outside
    }
    for (let i = 1; i < stations.length; i++) {
      if (!clear[i - 1] && !clear[i]) continue
      const u = stations[i - 1],
        v = stations[i]
      const a = clear[i - 1] ? u : trim(v, u),
        b = clear[i] ? v : trim(u, v)
      if (b.s - a.s < 0.035) continue
      if (path.spiral && a.s < 8 && !rim.has('spiral' + side)) rim.set('spiral' + side, a)
      if (((path.id === 'tie' && side < 0) || (path.id === 'east' && side > 0)) && b.s > path.total - 7)
        rim.set('arm' + side, b)
      const north = path.id === 'main' && a.z < 960
      const h = path.spiral ? 1.46 : north ? 1.36 : 1.303
      rail(g, a, b, side, h, north, i === 1 || !clear[i - 1], i === stations.length - 1 || !clear[i])
    }
    for (const s of poleSites(path.id, side)) {
      const q = path.at(s)
      if (exposed(q)) standard(g, lights, q, side, path.spiral)
    }
    // The extension has sixteen directional fixtures on each rail.
    if (path.id === 'main') {
      for (let i = 0; i < 16; i++) {
        const q = path.at(path.total - 41.5 - i * 3.49)
        if (q.z < 959 && exposed(q)) lamp(q, side, 1.36)
      }
    }
  }
  function lamp(q: Station, s: number, h: number) {
    const p = (d: number, y: number, t: number) => q.p(s * (q.w - d), h + y, t)
    g.box(iron, ...p(0.158, -0.69, 0), 0.067, 0.25, 0.1, q.angle)
    lights.quad(
      p(0.194, -0.779, -0.031),
      p(0.194, -0.779, 0.031),
      p(0.194, -0.601, 0.031),
      p(0.194, -0.601, -0.031),
      0xffd69a
    )
  }
}

// Three skew sections meet at the eastern lookout. Close the two outside
// corners of the deck and carry the caps up to the taller spiral rail.
function lookout(g: Batch, paths: Route[], rim: Map<string, Station>) {
  const hub = paths.find((p) => p.spiral)?.at(0)
  if (!hub) return
  for (const side of [-1, 1]) {
    const a = rim.get('arm' + side),
      b = rim.get('spiral' + side)
    if (!a || !b) continue
    const p = (q: Station, h: number) => q.p(q.w * side, h)
    const [x, , z] = p(a, 0),
      [X, , Z] = p(b, 0)
    if (Math.hypot(x - X, z - Z) > 6) continue
    const i = g.pos.length / 3
    for (const q of [hub.p(0, 0), p(a, 0), p(b, 0)]) g.vertex(...q, floor)
    for (const q of [hub.p(0, -0.21), p(a, -0.21), p(b, -0.21)]) g.vertex(...q, shade)
    g.idx.push(i, i + 1, i + 2, i + 3, i + 5, i + 4)
    g.quad(p(a, 0), p(b, 0), p(b, -0.21), p(a, -0.21), lip)
    rail(g, a, b, side, 1.303, false, false, false, 0.157)
  }
}

function piers(g: Batch, path: Route, stations: Station[]) {
  const supports =
    path.id === 'main'
      ? [
          [-1610, 1106],
          [-1579, 1085],
          [-1556, 1066],
          [-1534, 1035],
          [-1514, 1005],
          [-1497, 973],
          [-1493, 959],
        ]
      : path.id === 'east'
        ? [[-1486, 978]]
        : path.id === 'south'
          ? [[-1563, 1094]]
          : []
  for (const [x, z] of supports) {
    const distance = (q: Station) => (q.x - x) ** 2 + (q.z - z) ** 2
    const q = stations.reduce((a, b) => (distance(a) < distance(b) ? a : b))
    if (distance(q) > 6 * 6) continue
    // Paired blades splay out to the cap beam. A recessed vertical
    // band on each face follows the shaft through the bend.
    const foot = Math.min(1.64, q.w * 0.41)
    const beam = q.w * 0.9
    g.box(0x837c6d, ...q.p(0, -0.64 - q.y), foot * 2 + 1.63, 2.08, 2.02, q.angle)
    g.box(0xb9af9b, ...q.p(0, -1.415), beam * 2, 0.81, 1.73, q.angle)
    for (const side of [-1, 1]) {
      const blade = (t: number, edge: number, facing: number) => {
        const radius = foot + (beam - 0.75 - foot) * t * t
        const width = 0.485 + 0.206 * t ** 3
        const y = 0.38 - q.y + (q.y - 2.16) * t
        return q.p(side * (radius + edge * width), y, facing)
      }
      for (let i = 0; i < 5; i++) {
        const a = i / 5,
          b = (i + 1) / 5
        for (const edge of [-1, 1]) {
          g.quad(
            blade(a, edge, -0.74),
            blade(b, edge, -0.74),
            blade(b, edge, 0.74),
            blade(a, edge, 0.74),
            edge < 0 ? 0x968e80 : 0xbcb19e
          )
          const face = 0.74 * edge
          const reveal = 0.701 * edge
          for (const rim of [-1, 1])
            g.quad(
              blade(a, rim, face),
              blade(a, 0.26 * rim, reveal),
              blade(b, 0.26 * rim, reveal),
              blade(b, rim, face),
              0xaca492
            )
          g.quad(
            blade(a, -0.26, reveal),
            blade(a, 0.26, reveal),
            blade(b, 0.26, reveal),
            blade(b, -0.26, reveal),
            0x948d81
          )
        }
      }
    }
  }
  if (path.spiral) {
    // Cantilever the outer turn from columns on the inside of the loop.
    for (const s of [22.5, 30.12, 46.12, 58, 69, 84]) {
      if (s > path.total) continue
      const q = path.at(s),
        inset = -q.w - 0.54
      const [x, y, z] = q.p(inset, -0.31)
      g.cyl(0xa59883, x, y / 2 - 0.5, z, 0.31, y + 1, 0, 0, 8)
      for (const t of [s, s + 77.15]) {
        if (t > path.total - 10) continue
        const r = path.at(t)
        if (Math.hypot(r.x - q.x, r.z - q.z) > 1.45) continue
        g.box(iron, ...q.p(inset / 2, r.y - q.y - 0.412), -inset + 0.56, 0.269, 0.466, q.angle)
      }
    }
  }
}

// The four planted runs and two groups of seats follow class 1 returns
// either side of the crossing. Their shapes and planting are estimates.
function overlooks(g: Batch, path: Route, join: number) {
  const iron = 0x25403c,
    edge = 0x48615b,
    cap = 0xd4b894
  // Station distances measured from the southwest approach, adjusted
  // for the south fork in case its approach is resampled.
  const sample = (s: number) => path.at(join + s - 91)
  const margin = (q: Station, side: number, inset: number, h: number) => q.p((q.w - inset) * side, h)
  function planter(side: number, start: number, end: number) {
    const count = 7
    const section = (i: number) => sample(start + ((end - start) * i) / count)
    for (let i = 0; i < count; i++) {
      const a = section(i),
        b = section(i + 1)
      function panel(u: number, y: number, v: number, h: number, color: number) {
        g.quad(
          margin(a, side, u, y),
          margin(b, side, u, y),
          margin(b, side, v, h),
          margin(a, side, v, h),
          color
        )
      }
      panel(0.34, -0.02, 0.34, 0.46, 0x918e83)
      panel(1.19, 0.46, 1.19, -0.02, 0xaca897)
      panel(1.24, 0.487, 1.24, 0.35, 0xc3a77f)
      panel(0.29, 0.487, 1.24, 0.487, cap)
      panel(0.43, 0.492, 1.1, 0.492, 0x514235)
      // Recessed vertical strips in the concrete below the stone coping.
      for (let r = 0; r < 4; r++) {
        const u = section(i + (r + 0.3) / 4),
          v = section(i + (r + 0.3) / 4 + 0.034)
        g.quad(
          margin(u, side, 1.199, 0.04),
          margin(v, side, 1.199, 0.04),
          margin(v, side, 1.199, 0.347),
          margin(u, side, 1.199, 0.347),
          0x858279
        )
      }
      const seed = i * 1.91 + side * start
      for (let k = 0; k < 2; k++) {
        const plant = section(i + 0.25 + k * 0.5)
        const h = 0.186 + 0.097 * Math.sin(seed + k * 0.85)
        g.oval(
          k ? 0x586c30 : 0x74803e,
          ...margin(plant, side, 0.81 + 0.117 * Math.sin(seed + k * 3), 0.485 + h * 0.35),
          0.417,
          h,
          0.571,
          0,
          plant.angle,
          0,
          true
        )
      }
      // Small sprays of pointed leaves break up the clipped shrubs.
      if (i % 2 === 0) {
        const q = section(i + 0.47)
        for (let j = 0; j < 9; j++) {
          const theta = j * 2.4 + seed
          const height = 0.289 + 0.138 * Math.sin(theta * 3)
          const dx = Math.cos(theta),
            dz = Math.sin(theta)
          const n = g.pos.length / 3
          const at = (u: number, y: number, t: number) => q.p((q.w - 0.8) * side + u, y, t)
          g.vertex(...at(-dz * 0.072, 0.498, dx * 0.072), 0x435929)
          g.vertex(...at(dz * 0.072, 0.498, -dx * 0.072), 0x67813d)
          g.vertex(...at(dx * 0.345, 0.51 + height, dz * 0.345), 0xa3b16a)
          g.idx.push(n, n + 1, n + 2)
        }
      }
    }
    for (const q of [section(0), section(count)]) {
      const p = (d: number, y: number) => margin(q, side, d, y)
      g.quad(p(0.34, 0), p(1.19, 0), p(1.19, 0.35), p(0.34, 0.35), 0x998f7a)
      g.quad(p(0.29, 0.35), p(1.24, 0.35), p(1.24, 0.487), p(0.29, 0.487), 0xc8af8b)
    }
  }
  planter(1, 93.85, 105.42)
  planter(-1, 103.35, 113.91)
  planter(1, 140.64, 151.48)
  planter(-1, 160.98, 172.36)

  function bench(q: Station, side: number) {
    const d = Math.min(q.w * 0.346, 1.82)
    const at = (u: number, y: number, t: number) => q.p(side * (q.w - d + u), y, t)
    // Curved cast ends with flared feet, lifted arm, and slatted back.
    for (const t of [-0.915, 0.915]) {
      const strips = [
        [-0.235, 0.003],
        [-0.163, 0.373],
        [-0.21, 0.865],
        [-0.15, 0.661],
        [0.185, 0.676],
        [0.249, 0.63],
        [0.176, 0.388],
        [0.262, 0.003],
      ]
      for (let i = 1; i < strips.length; i++) {
        const [u, h] = strips[i - 1],
          [v, y] = strips[i]
        g.quad(at(u, h, t - 0.035), at(u, h, t + 0.035), at(v, y, t + 0.035), at(v, y, t - 0.035), edge)
        const scale = 0.027 / Math.hypot(u - v, h - y)
        const x = (h - y) * scale,
          z = (v - u) * scale
        g.quad(at(u - x, h - z, t), at(u + x, h + z, t), at(v + x, y + z, t), at(v - x, y - z, t), iron)
      }
      g.box(iron, ...at(0, 0.375, t), 0.545, 0.071, 0.085, q.angle)
    }
    for (let j = 0; j < 5; j++) {
      const u = j * 0.107 - 0.245
      g.quad(
        at(u, 0.424, -1),
        at(u + 0.098, 0.424, -1),
        at(u + 0.098, 0.424, 1),
        at(u, 0.424, 1),
        j % 2 ? iron : 0x1e3632
      )
    }
    g.box(iron, ...at(0.255, 0.398, 0), 0.065, 0.077, 2.013, q.angle)
    for (let j = 0; j < 23; j++) {
      const t = (j - 11) * 0.087
      g.quad(
        at(-0.201, 0.41, t - 0.032),
        at(-0.277, 0.876, t - 0.032),
        at(-0.277, 0.876, t + 0.032),
        at(-0.201, 0.41, t + 0.032),
        j % 2 ? iron : 0x203431
      )
    }
    g.box(edge, ...at(-0.271, 0.882, 0), 0.075, 0.056, 2.019, q.angle)
  }
  for (const [side, start, end] of [
    [1, 111.74, 123.23],
    [-1, 142.18, 154.04],
  ]) {
    // A pale concrete apron under each pair of benches, with dark joints.
    for (let i = 0; i < 6; i++) {
      const t = start + ((end - start) * i) / 6
      const a = sample(t),
        b = sample(t + (end - start) / 6 - 0.032)
      const p = (q: Station, d: number) => margin(q, side, d, 0.019)
      const depth = (q: Station) => Math.min(q.w * 0.46, 2.903)
      g.quad(p(a, 0.26), p(b, 0.26), p(b, depth(b)), p(a, depth(a)), i % 2 ? 0xbcb6a0 : 0xc1baa7)
    }
    for (const shift of [-1.25, 1.25]) bench(sample((start + end) / 2 + shift), side)
    const q = sample(start + 1.2),
      [x, y, z] = margin(q, side, 1.04, 0)
    g.cyl(iron, x, y + 0.432, z, 0.273, 0.81, 0, 0, 10)
    g.cyl(edge, x, y + 0.848, z, 0.319, 0.083, 0, 0, 12)
    g.cyl(0x161e1c, x, y + 0.897, z, 0.253, 0.021, 0, 0, 10)
  }
}

export function pflugerBridge(g: Batch, lights: Batch, tracks: Track[]) {
  const rim = new Map<string, Station>()
  const paths = tracks.filter((t) => t.points.length > 1).map(route)
  for (const path of paths) {
    const others = paths.filter((t) => t !== path)
    const knots = [0]
    for (let i = 1; i < path.points.length - 1; i++) {
      const p = path.points[i]
      const join = others.some((t) =>
        t.points.some((q) => q[0] === p[0] && q[1] === p[1] && q[2] === p[2])
      )
      if (join || path.stairs) knots.push(path.length[i])
      if (join && path.id === 'main' && p[1] > 1040) overlooks(g, path, path.length[i])
    }
    knots.push(path.total)
    const stations = [path.at(0)]
    const spacing = path.stairs ? 1.58 : path.spiral ? 1.94 : 2.94
    for (let i = 1; i < knots.length; i++) {
      const lo = knots[i - 1],
        len = knots[i] - lo
      const n = Math.ceil(len / spacing)
      for (let j = 1; j <= n; j++) {
        const q = path.at(lo + (len * j) / n)
        deck(g, path, stations[stations.length - 1], q, stations.length)
        stations.push(q)
      }
    }
    railings(g, lights, path, stations, others, rim)
    piers(g, path, stations)
  }
  lookout(g, paths, rim)
}
