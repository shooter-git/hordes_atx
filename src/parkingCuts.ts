import type { Batch, V } from './mesh'
import { parkingSites, type ParkingSite } from './parkingSites'
import type { Ground } from './lavacaDetails'
import {
  approachLength,
  taperWidth,
  returnGate,
  apronGrade,
  bottomSill,
  gateFloor,
  slabThickness,
} from './parkingPlan'

// Use the same boundary for the cut and its replacement slab. Even a
// centimetre of overlap can flicker as the drive pitches toward the street.
const streetCut = 2.2
const returnCut = (side: boolean) => (side ? 1.8 : 2)
const byId = new Map<string, ParkingSite[]>()
for (const site of parkingSites) {
  const key = site.building ?? site.id
  const sites = byId.get(key)
  if (sites) sites.push(site)
  else byId.set(key, [site])
}
export function parkingFor(buildings: ReadonlyArray<{ id: string }>) {
  const sites: ParkingSite[] = []
  for (const { id } of buildings) {
    const p = byId.get(id)
    if (p) sites.push(...p)
  }
  return sites
}

// Retain the four-vertex layout of untouched walls for software occlusion.
// Interpolated fragments contribute to the depth buffer and BVH only.
export type FacadeCuts = { count: number; open: Set<number> }
export function openParking(
  g: Batch,
  sites: ParkingSite[],
  ground: Ground,
  parcel?: number[],
  facade = false
) {
  if (!sites.length || !g.idx.length) return
  const limit = g.pos.length / 3
  const open = facade ? new Set<number>() : undefined
  for (const p of sites) {
    const sill = gateFloor(p, ground),
      h = p.rise - slabThickness
    const w = p.width * 0.5
    const e = returnGate(p)
    if (e) {
      const l = e.center - e.half,
        r = e.center + e.half
      if (e.side)
        cut(
          p,
          w - 0.25,
          w + returnCut(true),
          l,
          r,
          e.sill - 0.28,
          p.base + p.levels * p.rise - slabThickness,
          0
        )
      else cut(p, l, r, p.length - 0.25, p.length + returnCut(false), e.sill - 0.32, e.sill + h, 0)
    }
    cut(p, p.gate - p.span * 0.5, p.gate + p.span * 0.5, -streetCut, 1.2, sill - 0.33, sill + h, 0)
    // Remove interior faces and paving up to the underside of the top
    // slab. The sloped portion must leave the court above a cellar intact.
    const low = bottomSill(p, sill),
      apron = p.apron ?? 3,
      ceiling = p.base + p.levels * p.rise - slabThickness
    cut(
      p,
      -w + 0.13,
      w - 0.13,
      0.11,
      apron,
      p.base - 0.18,
      ceiling + low - p.base,
      (p.base - low) / apron
    )
    cut(p, -w + 0.13, w - 0.13, apron, p.length - 0.13, p.base - 0.18, ceiling, 0)
  }
  if (open?.size) return { count: limit, open }

  function cut(
    p: ParkingSite,
    l: number,
    r: number,
    f: number,
    b: number,
    y: number,
    Y: number,
    slope: number
  ) {
    const { pos, uv, rgb, idx } = g
    const values: [number[], number][] = [
      [pos, 3],
      [uv, 2],
      [rgb, 3],
    ]
    if (parcel) values.push([parcel, 2])
    const distance = (i: number, side: number) => {
      const x = pos[i * 3] - p.x,
        z = pos[i * 3 + 2] - p.z
      if (side < 2) {
        const u = p.dz * x - p.dx * z
        return side === 0 ? u - l : r - u
      }
      const v = p.dx * x + p.dz * z
      if (side < 4) return side === 2 ? v - f : b - v
      return side === 4 ? pos[i * 3 + 1] - y : Y + slope * v - pos[i * 3 + 1]
    }
    const flags = (i: number) => {
      const x = pos[i * 3] - p.x,
        z = pos[i * 3 + 2] - p.z,
        h = pos[i * 3 + 1]
      const u = p.dz * x - p.dx * z,
        v = p.dx * x + p.dz * z
      return (
        (u <= l ? 1 : u >= r ? 2 : 0) |
        (v <= f ? 4 : v >= b ? 8 : 0) |
        (h <= y ? 16 : h >= Y + slope * v ? 32 : 0)
      )
    }
    function cross(i: number, j: number, t: number) {
      if (t < 1e-8) return i
      if (t > 1 - 1e-8) return j
      const n = pos.length / 3
      for (const [a, d] of values)
        for (let k = 0; k < d; k++) a.push(a[i * d + k] + t * (a[j * d + k] - a[i * d + k]))
      return n
    }
    let at = 0
    const trim: number[] = []
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k],
        b = idx[k + 1],
        c = idx[k + 2]
      if (flags(a) & flags(b) & flags(c)) {
        idx[at++] = a
        idx[at++] = b
        idx[at++] = c
        continue
      }
      if (open) for (const i of [a, b, c]) if (i < limit) open.add(i - (i % 4))
      let poly = [a, b, c]
      for (let s = 0; s < 6 && poly.length >= 3; s++) {
        const outside: number[] = [],
          inside: number[] = []
        let j = poly[poly.length - 1],
          e = distance(j, s)
        for (const i of poly) {
          const d = distance(i, s)
          if (d < 0 !== e < 0) {
            const h = cross(i, j, d / (d - e))
            inside.push(h)
            outside.push(h)
          }
          ;(d < 0 ? outside : inside).push(i)
          j = i
          e = d
        }
        for (let t = 2; t < outside.length; t++) {
          const [i, j, h] = [outside[0], outside[t - 1], outside[t]]
          if (i !== j && i !== h && j !== h) trim.push(i, j, h)
        }
        poly = inside
      }
    }
    idx.length = at
    for (const i of trim) idx.push(i)
  }
}

// Set the liner just inside the saw cut. The two jambs extend below
// the sill so an uphill crossfall cannot leave floating corners.
export function parkingMouth(g: Batch, p: ParkingSite, ground: Ground) {
  const a = Math.atan2(p.dx, p.dz),
    y = gateFloor(p, ground),
    h = p.rise - slabThickness
  function box(c: number, u: number, v: number, H: number, w: number, t: number, d: number) {
    g.box(c, p.x + p.dz * u + p.dx * v, y + H, p.z - p.dx * u + p.dz * v, w, t, d, a)
  }
  if (p.id === '484770') {
    // The residential gate is raised above the full drive clearance.
    for (const sign of [-1, 1]) {
      const edge = p.gate + sign * p.span * 0.5
      box(0xb6ac9b, edge + sign * 0.12, -0.14, h * 0.5 - 0.18, 0.24, h + 0.4, 0.574)
      box(0x555551, edge + sign * 0.048, -0.435, h * 0.5, 0.077, h, 0.02)
      box(0x353736, edge + sign * 0.15, -0.446, 0.99, 0.117, 0.21, 0.045)
    }
    box(0xc7bcac, p.gate, -0.12, h + 0.315, p.span + 0.5, 0.63, 0.62)
    box(0x434747, p.gate, -0.438, h + 0.215, p.span, 0.43, 0.025)
    for (let j = 0; j < 5; j++)
      box(0x82827d, p.gate, -0.46, h + 0.047 + j * 0.083, p.span - 0.05, 0.063, 0.042)
  } else {
    for (const s of [-1, 1]) {
      const edge = p.gate + s * p.span * 0.5
      box(0x878580, edge + s * 0.122, -0.143, h * 0.5 - 0.18, 0.26, h + 0.4, 0.574)
      box(0x393d3b, edge + s * 0.12, -0.438, 0.68, 0.242, 1.36, 0.024)
      for (let i = 0; i < 4; i++)
        box(0xe5a32a, edge + s * 0.12, -0.454, 0.25 + i * 0.308, 0.224, 0.156, 0.014)
    }
    box(0x696a66, p.gate, -0.15, h + 0.147, p.span + 0.54, 0.313, 0.599)
    box(0x333937, p.gate, -0.46, h + 0.147, p.span * 0.61, 0.199, 0.04)
    for (let j = -1; j <= 1; j++)
      box(0xeac55d, p.gate + j * p.span * 0.206, -0.486, h + 0.15, p.span * 0.099, 0.081, 0.015)
  }
  const e = returnGate(p)
  const surveyedDrive = e || p.id === '484770'
  // The fitted Nueces drives already receive the approach blend through City.ground.
  // Match the sidewalk lift at the street and the interior slab at the gate.
  const lift = (d: number) => 0.009 + 0.045 * Math.min(d, 1)
  // Blend the flat sill to the terrain across the full opening.
  const at = (u: number, v: number) => {
    const x = p.x + p.dz * u + p.dx * v,
      z = p.z - p.dx * u + p.dz * v
    return [
      x,
      surveyedDrive
        ? ground(x, z) + lift(-v)
        : v < 0
          ? apronGrade(p, u, v, ground(x, z), y) + 0.051
          : y + 0.009,
      z,
    ] as [number, number, number]
  }
  // Crossfall leaves millimetres of daylight between independently
  // triangulated surfaces. Give the three street edges a concrete face
  // down to the bedding. Either side can be higher on the slope.
  function joint(a: V, b: V, c: number) {
    const top = ([x, y, z]: V): V => [x, Math.max(y, ground(x, z) + 0.057), z]
    const A = top(a),
      B = top(b),
      C: V = [b[0], b[1] - 0.14, b[2]],
      D: V = [a[0], a[1] - 0.14, a[2]]
    g.quad(A, B, C, D, c)
    g.quad(B, A, D, C, c)
  }
  if (e) {
    const step = returnCut(e.side) / 8
    const edge = (s: number, d: number): [number, number, number] => {
      // Keep vertices exactly on both slope breaks at the tapered edges.
      const inset = taperWidth * (1 - d / approachLength)
      const t = e.center + (Math.abs(s) === 1 ? e.half * s : ((e.half - inset) * s) / 0.8)
      const u = e.side ? p.width / 2 + d : t,
        v = e.side ? t : p.length + d
      const x = p.x + p.dz * u + p.dx * v,
        z = p.z - p.dx * u + p.dz * v
      return [x, ground(x, z) + lift(d), z]
    }
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 10; i++) {
        const s = i * 0.2 - 1,
          d = j * step
        const A = edge(s, d),
          B = edge(s + 0.2, d),
          C = edge(s + 0.2, d + step),
          D = edge(s, d + step)
        if (i === 0) joint(A, D, 0x938d81)
        if (i === 9) joint(B, C, 0x938d81)
        if (j === 7) joint(C, D, 0x938d81)
        if (e.side) g.quad(A, B, C, D, 0x938d81)
        else g.quad(A, D, C, B, 0x938d81)
      }
  }
  const reach = surveyedDrive ? streetCut : 3.35
  for (let i = 0; i < 8; i++) {
    const l = p.gate + p.span * (i / 8 - 0.5),
      r = l + p.span / 8
    for (let k = 0; k < 4; k++) {
      const a = -reach * (1 - k / 4),
        b = -reach * (1 - (k + 1) / 4)
      const A = at(l, a),
        B = at(l, b),
        C = at(r, b),
        D = at(r, a)
      if (surveyedDrive) {
        if (i === 0) joint(A, B, 0x99958b)
        if (i === 7) joint(C, D, 0x99958b)
        if (k === 0) joint(D, A, 0x99958b)
      }
      g.quad(A, B, C, D, 0x99958b)
    }
  }
}
