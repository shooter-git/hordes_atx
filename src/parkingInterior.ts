import { hash, type Batch, type V } from './mesh'
import type { Ground } from './lavacaDetails'
import { litDeck } from './windowGrid'
import { parkingPoint, type ParkingSite } from './parkingSites'
import {
  court,
  flats,
  turn,
  returnGate,
  upperDrive,
  parkingGrid,
  pierHalf,
  rampWidth,
  rampStart,
  rampEnd,
  gateFloor,
  bottomSill,
  slabThickness,
} from './parkingPlan'

// Restrained finish families. These variations are art direction, not a
// survey of individual paint colours. A garage keeps the same palette at both LODs.
const finishes = [
  // walls, soffit, pavement, fluorescent diffuser, lamp
  [0xb6b1a4, 0x9c9b94, 0x918f86, 0xe5dec5, 0xffe8b1],
  [0xa1a7ac, 0x939da2, 0x888f94, 0xd6e6e7, 0xd5f3ff],
  [0xb1afa9, 0x979a96, 0x888986, 0xe2e4d3, 0xf1ffdf],
  [0xaba69f, 0x98928b, 0x897f78, 0xead5b4, 0xffd49b],
]
const markers = [0xcb663c, 0x328381, 0x72874d, 0xa45150, 0x527ca2, 0xb5833c]
// The police garage is open on every side above a low wall.
export const openBays = '651650'
const dark = 0x353c40,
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
  const seed = hash(p.id) >>> 0
  const [concrete, ceiling, pavement, diffuser, lamp] = finishes[seed % finishes.length]
  const bays = p.id === openBays
  const multi = p.levels > 1,
    left = multi ? edge : -w,
    axis = (w + left) / 2
  const { min, count, pitch, rows, columns } = parkingGrid(p)
  const angle = Math.atan2(p.dx, p.dz),
    entry = gateFloor(p, ground)
  const point = (u: number, v: number, y: number): V => {
    const [x, z] = parkingPoint(p, u, v)
    return [x, y, z]
  }
  function box(c: number, u: number, v: number, y: number, W: number, L: number, Y: number, batch = g) {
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
    g.quad(
      point(u, v, y),
      point(U, V, y),
      point(U, V, Y),
      point(u, v, Y),
      c,
      1,
      1,
      c === concrete ? 0.42 : c === paint ? 0.97 : 0.76
    )
    if (c === concrete) {
      const width = Math.hypot(U - u, V - v)
      g.uv.splice(-8, 8, 11000, y, 11000 + width, y, 11000 + width, Y, 11000, Y)
    }
  }
  // Vertex lighting only. Reuse the same lamp centres as the fixtures,
  // with dark seams at the walls and a soft pool under each diffuser.
  function slab(u: number, v: number, U: number, V: number, y: number, Y = y) {
    if (V <= v || U <= u) return
    if (!near) {
      plane(pavement, u, v, U, V, y, Y)
      plane(ceiling, u, v, U, V, y + h, Y + h, true)
      return
    }
    const cross = [u, ...[left, axis].filter((x) => x > u && x < U), U]
    const sections = [v]
    if (u >= left || !multi) {
      for (let j = 0; j <= count * 2; j += 3) {
        const z = min + j * pitch * 0.5
        if (z > v + 0.02 && z < V - 0.02) sections.push(z)
      }
    }
    sections.push(V)
    for (const underside of [false, true]) {
      const n = cross.length
      for (let j = 0; j < sections.length; j++) {
        const z = sections[j],
          height = y + ((Y - y) * (z - v)) / (V - v) + (underside ? h : 0)
        const lamp = Math.max(0, Math.min(Math.floor(count / 3), Math.round((z - min) / (pitch * 3))))
        const glow = Math.max(0, 1 - Math.abs(z - min - lamp * pitch * 3) / 4.38)
        const ambient = z < 0.01 && y === entry ? 1.04 : z > p.length - 0.1 ? 0.28 : 0.63
        for (let i = 0; i < n; i++) {
          const x = cross[i],
            index = g.pos.length / 3
          const intensity =
            x === axis ? ambient + glow * (underside ? 0.95 : 0.68) : ambient * (underside ? 0.57 : 0.68)
          g.vertex(
            ...point(x, z, height),
            underside ? ceiling : pavement,
            underside ? (bays ? litDeck : 11000) + x + w : 22000 + x,
            z,
            intensity
          )
          if (!i || !j) continue
          const a = index - n - 1,
            b = index - 1,
            d = index - n
          if (underside) g.idx.push(a, d, index, a, index, b)
          else g.idx.push(a, b, index, a, index, d)
        }
      }
    }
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
  for (let k = 0; k < p.levels; k++) {
    const floor = p.base + k * H,
      c = markers[(k + (seed >>> 4)) % markers.length],
      throat = bottomSill(p, entry) + k * H
    slab(-w, 0, w, start, throat, floor)
    if (multi) {
      slab(-w, start, w, front, floor)
      slab(edge, front, w, rear, floor)
      if (p.id === flats) {
        // The Tenth Street drive enters the upper landing at right angles.
        // Enclose the space underneath where there is insufficient headroom.
        slab(-w, rear, turn, p.length, floor)
        if (k === 0) {
          wall(concrete, turn, rear, turn, p.length, floor - 0.18, floor + H)
          wall(concrete, w, rear, turn, rear, floor - 0.18, floor + H)
        } else {
          const ramp = (u: number, v: number, t: number) => point(u, v, upperDrive(p, u) + t)
          function strip(a: number, b: number, t: number, c: number) {
            g.quad(ramp(turn, a, t), ramp(turn, b, t), ramp(w, b, t), ramp(w, a, t), c)
          }
          strip(rear, p.length, 0, pavement)
          // The drive tapers down beside both jambs. Close the exposed
          // concrete edge beneath the upper landing, facing the street.
          const sill = upperDrive(p, w)
          wall(concrete, w, p.length, w, rear, p.base - slabThickness, sill)
          for (const v of [rear + 0.22, p.length - 0.35]) strip(v, v + 0.104, 0.015, yellow)
          plane(ceiling, turn, rear, w, p.length, floor + h, floor + h, true)
          wall(concrete, turn, rear, w, rear, floor - 1.55, floor + 1.09)
          box(0x6a706e, (w + turn) / 2, rear, floor + 1.101, w - turn, 0.16, 0.093)
        }
      } else slab(-w, rear, w, p.length, floor)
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
      if (p.id === flats && s > 0) {
        // The street side has open bays above a low perimeter wall.
        wall(concrete, u, 0, u, rear, Math.min(throat, floor) - 0.27, floor + 0.68)
        wall(concrete, u, 0, u, rear, floor + h - 0.18, floor + H)
      } else if (bays) {
        wall(concrete, u, 0, u, p.length, Math.min(throat, floor) - 0.27, floor + 0.88)
        wall(concrete, u, 0, u, p.length, floor + h - 0.12, floor + H)
        wall(dark, u - s * 0.018, start, u - s * 0.018, p.length, floor, floor + 0.186)
      } else {
        wall(concrete, u, 0, u, p.length, Math.min(throat, floor) - 0.27, Math.max(throat, floor) + H)
        wall(c, u - s * 0.017, start, u - s * 0.017, p.length, floor + 0.982, floor + 1.41)
        wall(dark, u - s * 0.018, start, u - s * 0.018, p.length, floor, floor + 0.186)
      }
      if (k === (p.entryLevel ?? 0)) {
        const end = p.gate + s * p.span * 0.5
        wall(concrete, u, 0.072, end, 0.072, throat - 0.18, throat + (bays ? 0.88 : H))
        if (bays) wall(concrete, u, 0.072, end, 0.072, throat + h - 0.12, throat + H)
        box(yellow, end + s * 0.088, 0.131, throat + 0.714, 0.165, 0.226, 1.425)
      }
    }
    if (k !== (p.entryLevel ?? 0))
      wall(concrete, w, 0.072, -w, 0.072, throat - 0.21, p.id === flats || bays ? throat + 0.89 : throat + H)
    if (bays && k !== (p.entryLevel ?? 0)) wall(concrete, w, 0.072, -w, 0.072, throat + h - 0.12, throat + H)
    if (p.id === court) {
      const e = returnGate(p)!
      const l = e.center - e.half,
        r = e.center + e.half
      g.quad(
        point(l, p.length, floor - slabThickness),
        point(r, p.length, floor - slabThickness),
        point(r, p.length, floor),
        point(l, p.length, floor),
        concrete
      )
      for (const s of [-1, 1]) {
        const edge = e.center + s * e.half
        wall(concrete, s * w, p.length - 0.08, edge, p.length - 0.08, floor - 0.22, floor + H)
        box(yellow, edge + s * 0.108, p.length - 0.134, floor + 0.684, 0.204, 0.222, 1.37)
      }
    } else {
      if (bays) {
        // Only the panel that carries the level number is solid.
        const end = p.length - 0.081
        wall(concrete, -w, end, w, end, floor - 0.18, floor + 0.88)
        wall(concrete, -w, end, w, end, floor + h - 0.12, floor + H)
        wall(concrete, -2, end - 0.01, 2, end - 0.01, floor, floor + H)
      } else {
        wall(concrete, -w, p.length - 0.081, w, p.length - 0.081, floor - 0.18, floor + H)
        wall(c, -w, p.length - 0.104, w, p.length - 0.104, floor + 0.65, floor + 2.13)
      }
      const back = p.length - 0.123
      wall(dark, -1.06, back, 1.06, back, floor + 0.49, floor + 2.23)
      // Facing the far wall, the player's right is negative local u.
      const number = String(p.entryLevel ? p.entryLevel - k : k + 1)
      for (const [i, char] of [...number].entries()) {
        const digit = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111][Number(char)]
        const center = ((number.length - 1) * 0.5 - i) * 0.85 + (char === '1' ? 0.31 : 0)
        for (let j = 0; j < 7; j++)
          if (digit & (1 << j)) {
            const dx = [0, -0.31, -0.31, 0, 0.31, 0.31, 0][j],
              u = center + dx,
              y = floor + [1.96, 1.68, 1.09, 0.794, 1.09, 1.68, 1.39][j]
            const a = dx ? 0.056 : 0.33,
              b = dx ? 0.29 : 0.056
            wall(paint, u - a, back - 0.012, u + a, back - 0.012, y - b, y + b)
          }
      }
    }
    for (const u of columns)
      for (const v of rows) {
        const r = pierHalf,
          base = floor + 0.003
        // Continuous reinforced supports, painted waist band and scuff plate.
        // Skip buried caps to keep the triangle count down.
        for (const [a, b, x, z] of [
          [-r, r, r, r],
          [r, r, r, -r],
          [r, -r, -r, -r],
          [-r, -r, -r, r],
        ]) {
          const strip = (low: number, high: number, tint: number, shade: number) =>
            g.quad(
              point(u + a, v + b, base + low),
              point(u + x, v + z, base + low),
              point(u + x, v + z, base + high),
              point(u + a, v + b, base + high),
              tint,
              1,
              1,
              shade
            )
          if (near) {
            strip(0, 0.28, dark, 0.56)
            strip(0.28, 1.27, concrete, 0.52)
            strip(1.27, 1.62, c, 0.92)
            strip(1.62, h, concrete, 1.16)
          } else strip(0, h, concrete, 0.6)
        }
        if (near) {
          plane(0x5f5e58, u - 0.46, v - 0.46, u + 0.46, v + 0.46, floor + 0.007)
          box(concrete, u, v, floor + h - 0.14, 1.23, 1.23, 0.26)
        }
      }
    for (let j = 0; j <= count; j++) {
      const v = min + j * pitch
      plane(paint, w - 4.58, v, w - 0.23, v + 0.098, floor + 0.017)
      if (w - left > 15) plane(paint, left + 0.22, v, left + 4.81, v + 0.098, floor + 0.017)
      if (near && j < count) {
        const t = v + 1.35
        box(dark, w - 0.751, t, floor + 0.058, 0.168, 1.744, 0.115)
        for (const s of [-1, 1])
          plane(yellow, w - 0.834, t + s * 0.523 - 0.136, w - 0.668, t + s * 0.523 + 0.136, floor + 0.127)
      }
      if (j % 3 === 0) {
        const x = axis
        // Open housing backed against the ceiling. Only the rim and
        // diffuser are exposed. Keep both detail levels in the same batch.
        const top = floor + h,
          bottom = top - 0.168
        for (const side of [-1, 1]) {
          wall(dark, x - 0.93, v + side * 0.15, x + 0.93, v + side * 0.15, bottom, top)
          wall(dark, x + side * 0.93, v - 0.15, x + side * 0.93, v + 0.15, bottom, top)
        }
        plane(diffuser, x - 0.93, v - 0.15, x + 0.93, v + 0.15, floor + h - 0.17, floor + h - 0.17, true)
        plane(
          lamp,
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
