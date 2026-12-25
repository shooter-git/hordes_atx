import { avenue, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
export const row = '525784',
  corner = '714215'
export const isWestSixthHillEast = (id: string) => id === row || id === corner

// W Seventh turns 0.58 degrees against the avenue frame.
export const slope = 0.0102
const C = Math.cos(slope),
  S = Math.sin(slope)
export function officePoint(u: number, v: number): Point {
  return avenue(
    -789.28 + (u + 789.28) * C - (v - 687.96) * S,
    687.96 + (u + 789.28) * S + (v - 687.96) * C
  )
}
type Stage = {
  id: string
  u: number
  v: number
  dx: number
  dz: number
  w: number
  d: number
  n: number
  y: number
  top: number
  landing: number
}
function threshold(u: number, side: number, w: number, n: number, y: number, top: number): Stage {
  const landing = 1.047,
    v = (side > 0 ? 700 : 687.96) + side * landing
  const [x, z] = inAvenue(...officePoint(u, v))
  return { id: row, u: x, v: z, dx: -side * S, dz: side * C, w, d: 0.29 * n, n, y, top, landing }
}
// The angled front door sits behind the independently surveyed canopy.
// Preserve the walk from Sixth to Rio Grande under its outer edge.
const angle = Math.atan2(4.1, 4.05),
  dx = Math.cos(angle),
  dz = Math.sin(angle)
export const entry: Stage = {
  id: corner,
  u: -731.07 + dx * 3.09,
  v: 760.515 + dz * 3.09,
  dx,
  dz,
  w: 2.14,
  d: 1.49,
  n: 5,
  y: 14.56,
  top: 15.265,
  landing: 3.09,
}
export const terrace: Stage = {
  id: corner,
  u: -744.21,
  v: 765.74,
  dx: 0,
  dz: 1,
  w: 1.98,
  n: 5,
  d: 1.19,
  y: 14.135,
  top: 15.08,
  landing: 4.405,
}
export const stages = [
  threshold(-782, -1, 1.96, 4, 14.52, 15.19),
  threshold(-763, -1, 2.01, 2, 15.16, 15.51),
  threshold(-760.3, 1, 1.76, 6, 14.37, 15.45),
  threshold(-738.79, 1, 1.91, 4, 15.19, 15.89),
  terrace,
  entry,
]
export const stagePoint = (q: Stage, t: number, d: number) =>
  avenue(q.u + t * q.dz + d * q.dx, q.v - t * q.dx + d * q.dz)
export const stageY = (q: Stage, i: number) => q.top - ((q.top - q.y) * i) / q.n
export const cornerPoint = (t: number, d: number) => stagePoint(entry, t, d)
export const along = (q: Stage, t: number, d: number, T: number, D: number) => [
  stagePoint(q, t, d),
  stagePoint(q, t, D),
  stagePoint(q, T, D),
  stagePoint(q, T, d),
]
export function westSixthHillEastWalk(x: number, z: number, h: number) {
  const [u, v] = inAvenue(x, z)
  if (u < -785 || u > -726 || v < 684 || v > 768 || (v > 705 && v < 758)) return h
  if (u >= -746.57 && u <= -733.46 && v >= 761.335 && v <= 765.74) return terrace.top
  for (const q of stages) {
    const a = u - q.u,
      b = v - q.v,
      t = a * q.dz - b * q.dx,
      d = a * q.dx + b * q.dz
    if (Math.abs(t) <= q.w / 2 && d >= -q.landing - 0.03 && d <= q.d)
      return Math.max(h, stageY(q, Math.max(0, Math.min(q.n - 1, Math.floor((d * q.n) / q.d)))))
  }
  return h
}

type Bounds = [number, number, number, number]
export const rect = ([w, n, e, s]: Bounds, office = false) => {
  const p = office ? officePoint : avenue
  return [p(w, n), p(w, s), p(e, s), p(e, n)]
}
export const plant: [Bounds, number][] = [
  [[-779.18, 695.06, -776.82, 697.06], 20.887],
  [[-767.71, 694.41, -765.04, 696.59], 21.191],
  [[-759.23, 694.01, -757.07, 696.42], 21.207],
  [[-757.11, 695.52, -755.62, 697.23], 21.17],
  [[-749.99, 693.45, -748.06, 695.12], 21.043],
  [[-739.79, 695.61, -737.43, 697.31], 21.204],
]
export const seams = [-770.61, -750.91]
export const coping: [Bounds, number][] = [
  [[-789.31, 687.93, -733.79, 688.16], 20.423],
  [[-789.31, 699.79, -733.79, 700.03], 20.394],
  [[-789.31, 688.16, -789.07, 699.79], 20.411],
  [[-734.05, 688.16, -733.79, 699.79], 20.429],
  ...seams.map((u): [Bounds, number] => [[u - 0.07, 688.16, u + 0.07, 699.79], 20.214]),
]
export const rowY = 19.978
export const oldRidge = -732.69,
  westRake = -748.187
// The western roof and steep gable form two independent heights over
// the lower perimeter. Each break in this section gets a collision band.
export const back: [Bounds, number][] = [
  [[-753.68, 726.61, -744.12, 744.71], 22.586],
  [[-753.65, 744.71, -748.13, 758.03], 22.108],
  [[-752.11, 758.03, -748.13, 761.311], 22.221],
  [[-744.12, 727.43, -733.33, 731.83], 21.266],
  [[-744.12, 731.83, -732.65, 743.01], 19.84],
]
// Eave caps above the recessed upper windows. The front balcony roof
// projects over the terrace while the gable faces the side street.
export const verge: [Bounds, number][] = [
  [[-753.68, 726.411, -743.921, 744.71], 22.596],
  [[-748.13, 761.309, -732.47, 761.645], 22.342],
]
export const projection = 0.22
export const section: Point[] = [
  [743.01, 21.312],
  [748.21, 21.863],
  [748.66, 22.724],
  [752.49, 23.658],
  [756.7, 22.622],
  [761.31, 22.333],
]
// Set collision widths at the center of each beveled sign course.
export const signEdge = (i: number) => Math.min(1.744, 0.434 + Math.min(i, 14 - i) * 0.304)
export const marquee = Array.from({ length: 14 }, (_, i) => {
  const y = 17.114 + i * 0.241
  return { y, w: (signEdge(i) + signEdge(i + 1)) / 2 }
})
export const barBase = 18.736
export const canopies = (b: Building) => {
  const p = b.p
  return [
    [p[18], p[19], p[20], p[21]],
    [p[15], p[16], p[17], p[18], avenue(-733.13, 761.36)],
  ]
}
export const plan = (b: Building) => {
  const p = b.p
  return [...p.slice(0, 16), avenue(-733.13, 761.36), p[18], ...p.slice(21)]
}
export function westSixthHillEastPlates(b: Building): Plates {
  const out: Plates = []
  if (b.id === row) {
    out.push([b.p, null, rowY])
    for (const [r, y] of [...coping, ...plant]) out.push([rect(r, true), rowY - 0.02, y])
  } else if (b.id === corner) {
    out.push([plan(b), null, barBase])
    for (const p of canopies(b)) out.push([p, 18.369, 18.774])
    for (const [r, y] of back) out.push([rect(r), barBase - 0.01, y])
    for (const [r, y] of verge) out.push([rect(r), y - 0.131, y])
    for (let i = 1; i < section.length; i++) {
      const [n, y] = section[i - 1],
        [s, Y] = section[i]
      const count = Math.ceil(Math.abs(Y - y) / 0.268)
      for (let j = 0; j < count; j++) {
        out.push([
          rect([
            westRake,
            n + ((s - n) * j) / count,
            oldRidge + projection,
            n + ((s - n) * (j + 1)) / count,
          ]),
          barBase - 0.01,
          y + ((Y - y) * (j + 0.5)) / count,
        ])
      }
    }
    for (const [i, { y, w }] of marquee.entries()) {
      if (i >= 7) out.push([along(entry, -w, 2.18, w, 2.424), 17.114 + (13 - i) * 0.241, y + 0.241])
    }
  }
  return out
}

export const columns: Point[] = [
  [-741.27, 765.74],
  [-737.81, 765.74],
  [-733.46, 765.74],
].map(([u, v]) => avenue(u, v))
export const returns: [Point, Point][] = [
  [avenue(-746.57, 765.74), avenue(-745.2, 765.74)],
  [avenue(-743.22, 765.74), avenue(-733.46, 765.74)],
  [avenue(-733.46, 765.74), avenue(-733.46, 761.36)],
]
export function westSixthHillEastPosts(b: Building) {
  const out: { x: number; z: number; r: number }[] = []
  function put([x, z]: Point, r: number) {
    out.push({ x, z, r })
  }
  function line([x, z]: Point, [X, Z]: Point) {
    const count = Math.ceil(Math.hypot(X - x, Z - z) / 0.271)
    for (let i = 0; i <= count; i++) put([x + ((X - x) * i) / count, z + ((Z - z) * i) / count], 0.057)
  }
  for (const q of stages)
    if (q.id === b.id)
      for (const s of [-1, 1])
        line(
          stagePoint(q, (s * q.w) / 2, q === terrace ? 0 : -q.landing),
          stagePoint(q, (s * q.w) / 2, q.d)
        )
  if (b.id === corner) {
    for (const s of [-1, 1]) put(cornerPoint(s * 2.01, 2.102), 0.188)
    for (const p of columns) put(p, 0.124)
    for (const [a, b] of returns) line(a, b)
  }
  return out
}
