import { isGone } from './nowPlan'
import type { Batch, V } from './mesh'
import { raw } from './column'
import { parkingPoint, parkingSites, type ParkingSite } from './parkingSites'
import type { Ground } from './lavacaDetails'
import { openBays } from './parkingInterior'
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
/** Drives surveyed one by one, whose paving was cut to their own edges. */
const fitted = (p: ParkingSite) => !!returnGate(p) || p.id === '484770'
/** How far the closing slopes along a drive run out for each metre they go down. */
const flare = 1.5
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
    if (p && !isGone(id)) sites.push(...p)
  }
  return sites
}

// Runs of 64 neighbouring triangles, each with its bounds. A garage meets a
// few of the hundreds in a block, so a cut passes over the rest unread.
const runLength = 192
type Runs = { ends: number[]; boxes: number[] }
function runsOf(g: Batch, from = 0, runs: Runs = { ends: [], boxes: [] }) {
  const pos = raw(g.pos),
    idx = raw(g.idx),
    count = g.idx.length
  for (let k = from; k < count; k += runLength) {
    const end = Math.min(count, k + runLength)
    let l = Infinity,
      r = -Infinity,
      y = Infinity,
      Y = -Infinity,
      f = Infinity,
      b = -Infinity
    for (let j = k; j < end; j++) {
      const i = idx[j] * 3,
        X = pos[i],
        h = pos[i + 1],
        Z = pos[i + 2]
      if (X < l) l = X
      if (X > r) r = X
      if (h < y) y = h
      if (h > Y) Y = h
      if (Z < f) f = Z
      if (Z > b) b = Z
    }
    runs.ends.push(end)
    runs.boxes.push(l, r, y, Y, f, b)
  }
  return runs
}

// Retain the four-vertex layout of untouched walls for software occlusion.
// Interpolated fragments contribute to the depth buffer and BVH only.
// `open` names each cut wall by its first vertex, with the garages behind its
// holes. Their walls are solid, so such a wall still hides what lies beyond
// them. An empty list is a hole one sees the city through.
export type FacadeCuts = { count: number; open: Map<number, ParkingSite[]> }
/** Closed all round but for its gate. */
export const sealed = (p: ParkingSite) => p.id !== openBays && !returnGate(p)
export function openParking(
  g: Batch,
  sites: ParkingSite[],
  ground: Ground,
  parcel?: number[],
  facade = false
) {
  if (!sites.length || !g.idx.length) return
  const limit = g.pos.length / 3
  let runs = runsOf(g)
  const open = facade ? new Map<number, ParkingSite[]>() : undefined
  // Which wall a new corner belongs to.
  const walls: number[] = []
  const wallOf = (i: number) => (i < limit ? i - (i % 4) : walls[i - limit])
  function pierce(i: number, p: ParkingSite, shut: boolean) {
    const wall = wallOf(i),
      behind = open!.get(wall)
    if (!shut || (behind && !behind.length)) open!.set(wall, [])
    else if (!behind) open!.set(wall, [p])
    else if (!behind.includes(p)) behind.push(p)
  }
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
    cut(p, p.gate - p.span * 0.5, p.gate + p.span * 0.5, -streetCut, 1.2, sill - 0.33, sill + h, 0, !facade)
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
    slope: number,
    edged = false
  ) {
    const { uv, rgb } = g
    let pos = raw(g.pos)
    const idx = raw(g.idx)
    // The flags below for a whole run: its nearest corner to each plane, by
    // the same sums, so rounding can't tell the two apart.
    const spans = (a: number, m: number, M: number, b: number, n: number, N: number) => {
      const A = a * m,
        B = a * M,
        C = b * n,
        D = b * N
      return [Math.min(A, B) + Math.min(C, D), Math.max(A, B) + Math.max(C, D)]
    }
    const clear = (o: number) => {
      const box = runs.boxes
      const x = box[o] - p.x,
        X = box[o + 1] - p.x,
        z = box[o + 4] - p.z,
        Z = box[o + 5] - p.z
      const [u, U] = spans(p.dz, x, X, -p.dx, z, Z)
      if (U <= l || u >= r) return true
      const [v, V] = spans(p.dx, x, X, p.dz, z, Z)
      return (
        V <= f ||
        v >= b ||
        box[o + 3] <= y ||
        (box[o + 2] > y && box[o + 2] >= Y + Math.max(slope * v, slope * V))
      )
    }
    let first = 0
    while (first < runs.ends.length && clear(first * 6)) first++
    if (first === runs.ends.length) return
    const values: [number[], number][] = [
      [g.pos, 3],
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
    const { x: px, z: pz, dx, dz } = p
    const flags = (i: number) => {
      const x = pos[i * 3] - px,
        z = pos[i * 3 + 2] - pz,
        h = pos[i * 3 + 1]
      const u = dz * x - dx * z,
        v = dx * x + dz * z
      return (
        (u <= l ? 1 : u >= r ? 2 : 0) |
        (v <= f ? 4 : v >= b ? 8 : 0) |
        (h <= y ? 16 : h >= Y + slope * v ? 32 : 0)
      )
    }
    // Through a hole in the front one looks into the garage. A fin that
    // stands out from it can be looked past.
    const fronts = (i: number) => {
      const at = (q: number) => {
        const x = pos[q * 3] - px,
          z = pos[q * 3 + 2] - pz
        return [dz * x - dx * z, dx * x + dz * z]
      }
      const [u, v] = at(i),
        [U, V] = at(i + 1)
      if (Math.abs(U - u) < Math.abs(V - v)) return false
      return [l, r].every((e) => v + ((V - v) * (Math.max(Math.min(u, U), Math.min(Math.max(u, U), e)) - u)) / (U - u) > -1)
    }
    function cross(i: number, j: number, t: number) {
      if (t < 1e-8) return i
      if (t > 1 - 1e-8) return j
      const n = g.pos.length / 3
      for (const [list, d] of values) {
        const a = raw(list)
        for (let k = 0; k < d; k++) list.push(a[i * d + k] + t * (a[j * d + k] - a[i * d + k]))
      }
      if (open) walls.push(wallOf(i))
      pos = raw(g.pos)
      return n
    }
    let at = first && runs.ends[first - 1]
    const trim: number[] = []
    // Untouched runs keep their bounds; a run that lost triangles is only
    // smaller than its own.
    const kept: Runs = { ends: runs.ends.slice(0, first), boxes: runs.boxes.slice(0, first * 6) }
    const close = (run: number) => {
      kept.ends.push(at)
      for (let j = 0; j < 6; j++) kept.boxes.push(runs.boxes[run * 6 + j])
    }
    for (let run = first; run < runs.ends.length; run++) {
      const from = run && runs.ends[run - 1],
        end = runs.ends[run]
      if (run > first && clear(run * 6)) {
        if (at === from) at = end
        else for (let k = from; k < end; k++) idx[at++] = idx[k]
      } else split(from, end)
      close(run)
    }
    g.idx.length = at
    for (let k = 0; k < trim.length; k += 3) g.triangle(trim[k], trim[k + 1], trim[k + 2])
    runs = trim.length ? runsOf(g, at, kept) : kept

    function split(from: number, end: number) {
      for (let k = from; k < end; k += 3) {
        const a = idx[k],
          b = idx[k + 1],
          c = idx[k + 2]
        if (flags(a) & flags(b) & flags(c)) {
          idx[at++] = a
          idx[at++] = b
          idx[at++] = c
          continue
        }
        if (open) pierce(a, p, sealed(p) && (f > 0 || fronts(wallOf(a))))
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
        if (edged && poly.length >= 3) kerb(poly)
      }
    }
    // Paving beside the drive can lie a hand higher than the drive does. Where
    // a level piece was sawn off, what is left of it slopes down into the
    // drive: an upright face would stay in shade and draw a dark line.
    function kerb(poly: number[]) {
      const [a, b, c] = poly.map((i) => i * 3),
        area =
          (pos[b + 2] - pos[a + 2]) * (pos[c] - pos[a]) - (pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]),
        rise = Math.max(...poly.map((i) => pos[i * 3 + 1])) - Math.min(...poly.map((i) => pos[i * 3 + 1]))
      if (area < 1e-6 || rise > 0.6) return
      poly.forEach((i, k) => {
        const j = poly[(k + 1) % poly.length]
        const side = [0, 1, 2].find((side) => Math.abs(distance(i, side)) < 1e-4 && Math.abs(distance(j, side)) < 1e-4)
        if (side === undefined) return
        // The end towards the street faces the garage, and keeps upright, as
        // do a ledge on the wall over the pavement and the paving at a drive
        // that was fitted to it.
        const paved = !fitted(p) && Math.abs(pos[i * 3 + 1] - ground(pos[i * 3], pos[i * 3 + 2])) < 0.2
        const out = paved ? [flare, -flare, 0][side] : 0,
          shade = out ? 1 : 0.82
        const n = g.pos.length / 3
        for (const [q, drop] of [[i, 0], [j, 0], [j, 0.3], [i, 0.3]]) {
          g.pos.push(pos[q * 3] + dz * drop * out, pos[q * 3 + 1] - drop, pos[q * 3 + 2] - dx * drop * out)
          uv.push(uv[q * 2], uv[q * 2 + 1])
          rgb.push(rgb[q * 3] * shade, rgb[q * 3 + 1] * shade, rgb[q * 3 + 2] * shade)
        }
        pos = raw(g.pos)
        // Turned to the drive, as the piece that was taken away looks up.
        trim.push(n, n + 1, n + 2, n, n + 2, n + 3)
      })
    }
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
  const surveyedDrive = fitted(p)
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
  function joint(a: V, b: V, c: number, proud = true) {
    const top = ([x, y, z]: V): V => [x, proud ? Math.max(y, ground(x, z) + 0.057) : y, z]
    const A = top(a),
      B = top(b),
      C: V = [b[0], b[1] - 0.34, b[2]],
      D: V = [a[0], a[1] - 0.34, a[2]]
    g.quad(A, B, C, D, c)
    g.quad(B, A, D, C, c)
  }
  // In front of a gate the paving has a slope of its own where it was cut.
  // This one starts at the drive and runs out sideways under the paving. Any
  // higher, or upright, and it shows as a dark line.
  function shoulder(a: V, b: V, side: number, c: number) {
    const out = side * 0.34 * flare
    const foot = ([x, y, z]: V): V => [x + p.dz * out, y - 0.34, z - p.dx * out]
    g.quad(a, b, foot(b), foot(a), c)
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
  // Beyond the cut a fitted drive has still to meet the street. Its last row
  // dips under the slabs, which lie whole there, and ends in one clean line.
  // On the one bank steeper than any street the lawn lies over most of it, and
  // it runs on until it shows.
  const bank =
    !surveyedDrive &&
    [-0.5, 0.5].some((k) => Math.abs(ground(...parkingPoint(p, p.gate + k * p.span, -3)) - y) > 1.2)
  const rows = surveyedDrive || bank ? 4 : 3,
    reach = bank ? 3.35 : streetCut,
    toe = reach + 0.75
  for (let i = 0; i < 8; i++) {
    const l = p.gate + p.span * (i / 8 - 0.5),
      r = l + p.span / 8
    if (!surveyedDrive) {
      const under = (u: number): V => {
        const [x, , z] = at(u, -toe)
        return [x, ground(x, z) - 0.08, z]
      }
      g.quad(under(l), at(l, -reach), at(r, -reach), under(r), 0x99958b)
    }
    for (let k = 0; k < rows; k++) {
      const a = -reach * (1 - k / rows),
        b = -reach * (1 - (k + 1) / rows)
      const A = at(l, a),
        B = at(l, b),
        C = at(r, b),
        D = at(r, a)
      if (i === 0) shoulder(B, A, -1, 0x99958b)
      if (i === 7) shoulder(D, C, 1, 0x99958b)
      // Here the paving was cut to the drive's own end: nothing may lie under it.
      if (k === 0 && surveyedDrive) joint(D, A, 0x99958b, false)
      g.quad(A, B, C, D, 0x99958b)
    }
  }
}
