import { ShapeUtils, Vector2 } from 'three'
import { type Batch, type V } from './mesh'
import { equipment, halls, type Hall, isHall, points, passageHeight } from './hallsPlan'
import { universityPoint } from './universityPlan'
import type { Building } from './world'
import { wall } from './corridor'
import { windowBand } from './windowGrid'
import { isClay, roofTone } from './roofTones'
import { tint } from './uptownKit'

const cream = 0xecd8b6,
  stone = 0xd6b993,
  dark = 0x624836,
  walnut = 0x77432a,
  glass = 0x37505c,
  iron = 0x35302b
type Face = ReturnType<typeof wall>
type Grade = (x: number, z: number) => number

function smoothRoof(g: Batch, part: Hall, y: number, shades: number[]) {
  const top = y + part.h
  if (!part.sheets.length) {
    g.cap(part.ring, top, part.style === 'flawn' ? 0xafa99b : 0x968b7c)
    return
  }
  for (const sheet of part.sheets) {
    const vertices = sheet.p.map(([u, v]) => new Vector2(u, v))
    const start = g.pos.length / 3
    const span = (i: number) =>
      Math.max(...part.p.map((p) => p[i])) - Math.min(...part.p.map((p) => p[i]))
    const horizontal = span(0) > span(1) === sheet.face < 2
    const clay = shades[sheet.face]
    for (const [x, z, h] of sheet.p) {
      const [u, v] = universityPoint(x, z)
      g.vertex(u, y + h, v, clay, 7100 + (horizontal ? x : z) / 0.245, (h - part.h) / 0.164)
    }
    for (const [a, b, c] of ShapeUtils.triangulateShape(vertices, []))
      g.idx.push(start + a, start + c, start + b)
    // Close the vertical ends of gables and every setback where an inclined
    // sheet meets the cut edge of the City outline.
    for (let i = 0; i < sheet.p.length; i++) {
      const [x, z, h] = sheet.p[i],
        [xx, zz, hh] = sheet.p[(i + 1) % sheet.p.length]
      if (Math.max(h, hh) < part.h - part.rise + 0.002) continue
      const [u, v] = universityPoint(x, z),
        [U, V] = universityPoint(xx, zz)
      const onWall = part.p.some(([a, b], k) => {
        const [c, d] = part.p[(k + 1) % part.p.length]
        const ex = c - a,
          ez = d - b
        const t = Math.max(
          0,
          Math.min(1, (((x + xx) * 0.5 - a) * ex + ((z + zz) * 0.5 - b) * ez) / (ex * ex + ez * ez))
        )
        return Math.hypot(a + ex * t - (x + xx) * 0.5, b + ez * t - (z + zz) * 0.5) < 0.002
      })
      if (onWall)
        g.quad([u, top - part.rise, v], [U, top - part.rise, V], [U, y + hh, V], [u, y + h, v], stone)
    }
  }
}

function arch(f: Face, u: number, lo: number, spring: number, r: number, d: number, rails: boolean) {
  const { at, box, plate, g } = f
  plate(dark, u, (lo + spring) / 2, d, 2 * r, spring - lo)
  plate(glass, u, (lo + spring) / 2, d + 0.045, 2 * r - 0.21, spring - lo - 0.19)
  windowBand(g, 1, 1, Math.round(u * 4))
  for (let k = 0; k < 18; k++) {
    const arc = (j: number, radius: number, w: number): V =>
      at(u + radius * Math.cos((j * Math.PI) / 18), spring + radius * Math.sin((j * Math.PI) / 18), w)
    g.quad(
      arc(k, r, d + 0.05),
      arc(k + 1, r, d + 0.05),
      at(u, spring, d + 0.05),
      at(u, spring, d + 0.05),
      glass
    )
    g.quad(
      arc(k, r, d + 0.21),
      arc(k + 1, r, d + 0.21),
      arc(k + 1, r + 0.28, d + 0.21),
      arc(k, r + 0.28, d + 0.21),
      k % 2 ? cream : stone
    )
    g.quad(
      arc(k, r, d + 0.04),
      arc(k, r, d + 0.21),
      arc(k + 1, r, d + 0.21),
      arc(k + 1, r, d + 0.04),
      0x916c47
    )
    if (k % 3 === 0) {
      const a = (k * Math.PI) / 18
      const beam = (v: number, t: number) =>
        at(u + v * Math.cos(a) - t * Math.sin(a), spring + v * Math.sin(a) + t * Math.cos(a), d + 0.102)
      g.quad(beam(0, -0.034), beam(r, -0.034), beam(r, 0.034), beam(0, 0.034), dark)
    }
  }
  const height = spring - lo
  for (const sign of [-1, 1]) {
    box(cream, u + sign * (r + 0.135), lo + height / 2, d + 0.12, 0.275, height, 0.31)
    box(stone, u + sign * (r + 0.135), spring, d + 0.14, 0.55, 0.28, 0.43)
    plate(iron, u + sign * r * 0.34, lo + height / 2, d + 0.106, 0.082, height)
  }
  for (const h of [spring, spring - height * 0.34, spring - height * 0.67])
    plate(dark, u, h, d + 0.12, 2 * r, 0.084)
  box(cream, u, lo, d + 0.13, r * 2 + 0.86, 0.25, 0.42)
  if (rails) {
    box(iron, u, lo + 0.98, d + 0.42, 2 * r + 0.5, 0.087, 0.084)
    for (let j = -7; j <= 7; j++) plate(iron, u + (j * r) / 7, lo + 0.5, d + 0.42, 0.05, 0.94)
  }
}

function library(f: Face) {
  const { length: L, m, plate, box, at, g } = f
  const spacing = L / 7.4
  for (let i = -3; i <= 3; i++) {
    const x = m + spacing * i
    arch(f, x, 5.21, 7.84, 1.865, 0.18, true)
    if (i !== 0) {
      for (const s of [-1, 1]) {
        plate(dark, x + s * 0.708, 2.63, 0.071, 1.23, 2.17)
        plate(glass, x + s * 0.708, 2.62, 0.106, 1.08, 1.96)
        box(iron, x + s * 0.708, 2.62, 0.148, 0.06, 2.07, 0.056)
        box(iron, x + s * 0.708, 2.88, 0.142, 1.1, 0.076, 0.061)
      }
      box(cream, x, 3.93, 0.089, 3.38, 0.33, 0.29)
      box(stone, x, 1.46, 0.116, 3.25, 0.24, 0.265)
    }
  }
  for (let k = 0; k <= 7; k++) {
    const x = m + spacing * (k - 3.5)
    box(stone, x, 7.43, 0.115, 0.89, 4.82, 0.364)
    for (const h of [5.53, 9.02]) box(cream, x, h, 0.193, 1.21, 0.34, 0.57)
    const theta = -Math.atan2(at(1, 0, 0)[2] - at(0, 0, 0)[2], at(1, 0, 0)[0] - at(0, 0, 0)[0])
    for (const [r, d, tint] of [
      [0.61, 0.324, cream],
      [0.47, 0.38, 0x9b6e41],
      [0.28, 0.432, 0x486465],
    ]) {
      g.oval(tint, ...at(x, 9.81, d), r, r, 0.072, 0, theta)
    }
  }
  for (const [h, t] of [
    [4.48, 0.28],
    [4.92, 0.23],
    [10.77, 0.4],
    [12.15, 0.42],
  ])
    box(cream, m, h, 0.185, L + 0.35, t, 0.54)
  for (let i = 0; i < 34; i++) {
    const x = ((i + 0.5) * L) / 34
    box(walnut, x, 11.74, 0.57, 0.22, 0.3, 1.29)
    box(dark, x, 11.47, 0.39, 0.18, 0.21, 1.06, -0.49)
    box(0xc29350, x, 11.74, 1.204, 0.15, 0.16, 0.092)
  }
  box(0x844829, m, 12.35, 0.48, L + 0.94, 0.285, 1.87)
  entrance(f, 3.66)
}

function entrance(f: Face, height: number) {
  const { m, plate, box } = f
  plate(dark, m, height * 0.5, 0.084, 3.8, height)
  for (const s of [-1, 1]) {
    const u = m + s * 0.802
    plate(walnut, u, height * 0.42, 0.124, 1.55, height * 0.84)
    for (let k = 0; k < 3; k++)
      plate(k === 2 ? glass : dark, u, height * (0.17 + k * 0.242), 0.159, 1.23, height * 0.194)
    box(0xc09356, m + s * 0.202, 1.55, 0.21, 0.056, 0.62, 0.118)
    box(cream, m + s * 2.13, height * 0.52, 0.129, 0.61, height * 1.1, 0.32)
    for (const h of [0.44, height * 0.87]) box(stone, m + s * 2.13, h, 0.16, 0.82, 0.36, 0.38)
  }
  box(cream, m, height + 0.26, 0.145, 5.08, 0.47, 0.374)
  box(stone, m, height + 0.56, 0.198, 5.55, 0.145, 0.492)
}

function facade(f: Face, part: Hall, edge: number, base: number, lo: number, h: number, near: boolean) {
  const { g, length: L, m, box, plate } = f
  const { levels: n, style } = part
  const contemporary = ['flawn', 'science', 'portal', 'chem', 'passage', 'octagon'].includes(style)
  const onCourt = part.key === '507353'
  const tint =
    style === 'stage' || style === 'theater'
      ? 0xab7852
      : contemporary
        ? 0xd8c5aa
        : style === 'hogg'
          ? 0xcca273
          : style === 'library'
            ? 0xe2c9a8
            : 0xdbc19a
  plate(tint, m, (h + lo) / 2, 0, L, h - lo)
  const u = 3000,
    v = (h - lo) / 0.53
  g.uv.splice(-8, 8, u, -v, u + L / 1.23, -v, u + L / 1.23, 0, u, 0)
  if (!part.outside.includes(edge) || L < 1.2 || !near) return
  box(cream, m, h - 0.39, 0.08, L + 0.081, 0.37, 0.51)
  box(dark, m, h - 0.68, 0.078, L, 0.158, 0.35)
  if (style === 'library' && edge === 1) {
    library(f)
    return
  }
  const front = style === 'auditorium' && edge === 3
  if (front) {
    for (const a of [-1, 0, 1]) {
      const x = m + a * 5.27
      arch(f, x, 0.32, 5.79, 1.84, 0.102, false)
      box(0x85663e, x, 9.5, 0.2, 1.67, 1.63, 0.32)
      box(cream, x, 9.5, 0.38, 1.23, 1.26, 0.16, 0, Math.PI / 4)
      box(0x9a4031, x, 9.5, 0.489, 0.67, 0.67, 0.16, 0, Math.PI / 4)
    }
    for (let j = 0; j < 14; j++) box(stone, ((j + 0.5) * L) / 14, 12.71, 0.193, 0.52, 0.73, 0.51)
    return
  }
  if (L < 2.62 || style === 'stage') return
  const school = style === 'garrison' || style === 'painter' || style === 'hogg'
  const pitch = contemporary ? 3.02 : school ? 3.33 : style === 'gebauer' ? 4.18 : 3.71
  const count = Math.max(1, Math.round((L - 1.02) / pitch))
  const bay = (L - 0.78) / count
  const first = part.bridge ? passageHeight : Math.min(base, h - 2.4)
  const rise = (h - 0.75 - first) / n
  const entranceFace =
    (style === 'science' && edge === 24) ||
    (style === 'welch' && edge === 12) ||
    (style === 'garrison' && edge === 5) ||
    (style === 'lab' && L > 60 && edge === 1) ||
    (style === 'hogg' && edge === 1) ||
    (style === 'gebauer' && edge === 14) ||
    (style === 'flawn' && edge === 1) ||
    (style === 'painter' && L > 45 && edge === 4)
  const framed = style === 'flawn' || style === 'hogg' || style === 'science'
  for (let j = 0; j < n; j++) {
    const y = first + (j + 0.515) * rise
    const width = bay * (framed ? 0.77 : school ? 0.52 : 0.6)
    const height = rise * (contemporary ? 0.74 : 0.62)
    if (j > 0 && (framed || j === n - 1)) box(cream, m, first + j * rise + 0.13, 0.091, L, 0.202, 0.31)
    for (let k = 0; k < count; k++) {
      const x = 0.39 + bay * (k + 0.5)
      if (entranceFace && j === 0 && Math.abs(x - m) < 2.6) continue
      if (school && j === n - 1 && L < 33 && bay > 2.9) {
        arch(f, x, y - height * 0.51, y + 0.29, Math.min(bay * 0.31, 1.08), 0.079, false)
        continue
      }
      plate(0x765d43, x, y, 0.042, width + 0.28, height + 0.26)
      plate((k + j * 3) % 5 ? glass : 0x465b60, x, y, 0.092, width, height)
      windowBand(g, 1, j, k + edge * 53)
      plate(0x695846, x, y, 0.14, 0.071, height)
      plate(0x695846, x, y + 0.124 * height, 0.145, width, 0.073)
      if (!contemporary) plate(0x806545, x, y - 0.2 * height, 0.14, width, 0.067)
      if (!framed) {
        plate(stone, x, y - height / 2 - 0.137, 0.237, width + 0.47, 0.163)
        const a = x - width / 2 - 0.235,
          b = x + width / 2 + 0.235,
          top = y - height / 2 - 0.055
        g.quad(f.at(a, top, 0), f.at(a, top, 0.237), f.at(b, top, 0.237), f.at(b, top, 0), cream)
        plate(cream, x, y + height / 2 + 0.2, 0.062, width + 0.48, 0.18)
      }
    }
  }
  if (framed || school)
    for (let k = 0; k <= count; k++) {
      const x = 0.39 + k * bay
      box(framed ? cream : stone, x, (h + first) / 2, 0.069, framed ? 0.31 : 0.245, h - first, 0.36)
    }
  if (entranceFace) {
    const [a, b, c] = f.at(0, first, 0),
      [d, , e] = f.at(L, first, 0)
    const threshold = wall(g, [a, c], [d, e], b)
    entrance(threshold, Math.min(rise - 0.29, 4.44))
  }
  if (!contemporary && !onCourt && L > 6 && style !== 'stage')
    for (let k = 0; k < Math.floor(L / 1.19); k++)
      plate(dark, ((k + 0.5) * L) / Math.floor(L / 1.19), h - 0.282, 0.353, 0.178, 0.226)
}

function roofDetails(g: Batch, id: string, y: number) {
  for (const roof of equipment) {
    const painter = roof.way < 1549749279
    if (id !== (painter ? '466687' : '699570')) continue
    const ring = points(roof.p)
    if (roof.way === 1549503208) {
      const [x, z] = universityPoint(52.293, -131.242)
      g.cyl(0x577166, x, y + 22.5, z, 3.74, 1, 0, 0, 40)
      g.cyl(dark, x, y + 22.95, z, 3.87, 0.134, 0, 0, 40)
      for (let i = 0; i < 40; i++) {
        const p = (j: number, t: number): V => {
          const theta = (j * Math.PI) / 20,
            phi = (t * Math.PI) / 20
          return [
            x + 3.71 * Math.cos(phi) * Math.cos(theta),
            y + 23 + 3 * Math.sin(phi),
            z + 3.71 * Math.cos(phi) * Math.sin(theta),
          ]
        }
        for (let k = 0; k < 10; k++)
          g.quad(p(i, k), p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), i % 4 === 0 ? 0x526861 : 0x74877a)
      }
      for (const s of [-1, 1]) g.box(0x536661, x + s * 0.34, y + 25.906, z, 0.22, 0.18, 2.84)
      continue
    }
    const bottom = painter ? 15.86 : 18.3
    for (let i = 0; i < ring.length; i++) {
      const f = wall(g, ring[i], ring[(i + 1) % ring.length], y)
      f.plate(painter ? 0xa88764 : 0xc5b292, f.m, (bottom + roof.h) / 2, 0, f.length, roof.h - bottom)
      for (let j = 0; j < 4; j++)
        f.plate(0x615647, f.m, roof.h - 0.25 - j * 0.14, 0.05, f.length * 0.89, 0.073)
    }
    g.cap(ring, y + roof.h, painter ? 0x607771 : 0x958e7e)
  }
}

export function academicHall(b: Building, g: Batch, y: number, grade: Grade, near: boolean) {
  if (!isHall(b.id)) return false
  const own = roofTone(b.id),
    shades = own !== undefined && isClay(b.id) ? [0.97, 1.08, 0.92, 1.12].map((k) => tint(own, k)) : [0x8a5140, 0x9b5f4b, 0x82493a, 0xa06451]
  for (const part of halls) {
    if (b.id !== part.key) continue
    // Battle Hall sits over three metres uphill of the center of the
    // combined footprint. Anchor its arcade at the eastern threshold.
    const datum = part.style === 'library' ? grade(...universityPoint(-67.85, 71.65)) + 0.073 : y
    smoothRoof(g, part, datum, shades)
    const p = part.ring
    if (part.bridge) {
      g.cap([...p].reverse(), y + passageHeight, 0x967965)
      if (near)
        for (let i = 0; i < 6; i++) {
          const [x, z] = universityPoint(118.88, -71.13 - i * 3.22)
          g.box(0x544a3e, x, y + passageHeight - 0.125, z, 7.04, 0.25, 0.33, -0.086)
          g.box(cream, x, y + passageHeight - 0.26, z, 2.7, 0.053, 0.235, -0.086)
        }
    }
    for (let i = 0; i < p.length; i++) {
      const a = p[i],
        d = p[(i + 1) % p.length],
        f = wall(g, a, d, datum)
      const base = grade((a[0] + d[0]) / 2, (a[1] + d[1]) / 2) - datum + 0.079
      const low = Math.min(grade(...a), grade(...d), base + datum) - datum
      const bottom = part.bridge ? passageHeight : Math.min(-1, low - 0.75)
      facade(f, part, i, base, bottom, part.h - part.rise, near)
    }
  }
  if (b.id === '466687' || b.id === '699570') roofDetails(g, b.id, y)
  return true
}
