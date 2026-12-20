import { avenue } from './avenuePlan'
import survey from './data/westNinthPaving.json'
import { wall } from './frontage'
import type { Ground } from './lavacaDetails'
import type { Batch } from './mesh'
import { pavingSheets, type PavingGrade } from './sidePaving'

// The adjacent block already carries the Rio Grande crossing and
// the south splitter. Only clip continuations inside this parcel.
export const westNinthWalks = [
  [-816, -718, 347, 446],
  [-834, -826, 347, 445],
  [-816, -725, 456.7, 460],
]

export function westNinthStreet(walk: Batch, parking: Batch, grade: PavingGrade) {
  pavingSheets([{ id: '569514' }], walk, parking, grade, survey, 355)
}

// Start, end in avenue axes, looking out towards the lower ground.
// Leave the northern sidewalk and the lower patio door accessible.
const faces = [
  [-810.62, 354.23, -810.62, 387.6],
  [-810.62, 387.6, -807.12, 387.6],
  [-806.58, 377.58, -806.58, 387.32],
  [-801.24, 394.34, -785.74, 394.34],
] as const

export function terracePosts() {
  const posts = []
  for (const [u, v, a, b] of faces) {
    const n = Math.ceil(Math.hypot(a - u, b - v) / 0.46)
    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) / n
      const [x, z] = avenue(u + (a - u) * t, v + (b - v) * t)
      posts.push({ x, z, r: 0.22 })
    }
  }
  return posts
}

// The west bank turns into the patio retaining wall. Follow the
// changing course heights on both sides rather than a single sill.
function retaining(g: Batch, h: Ground) {
  for (const [u, v, a, b] of faces) {
    const f = wall(g, avenue(u, v), avenue(a, b), 0)
    const n = Math.ceil(f.length / 0.92)
    const at = (t: number, d: number) => {
      const [x, , z] = f.at(t, 0, d)
      return h(x, z)
    }
    for (let j = 0; j < n; j++) {
      const width = f.length / n
      const t = width * (j + 0.5)
      const top = Math.max(at(t, -0.22), at(t, 0)) + 0.14
      const low = Math.min(at(t, 0.34), top - 0.3) - 0.14
      f.box(0x736b5c, t, (top + low) / 2, 0, width + 0.004, top - low, 0.34)
      f.box(0xc7b99e, t, top + 0.049, 0, width - 0.006, 0.108, 0.412)
      const courses = Math.ceil((top - low) / 0.235)
      for (let k = 0; k < courses; k++) {
        const depth = (top - low) / courses
        const shade = [0xb2a38a, 0xbcad95, 0xaa9b86, 0xc2b49d][(j * 7 + k * 5 + Math.floor(j / 3)) % 4]
        f.plate(shade, t, top - (k + 0.5) * depth, 0.173, width - 0.014, depth - 0.013)
      }
    }
  }
}

export function westNinthStripes(g: Batch, ground: Ground) {
  retaining(g, ground)
  const paint = 0xd9d5c7
  function mark(u: number, v: number, w: number, d: number, rise = 0.109, c = paint, skew = 0) {
    const cols = Math.ceil(w / 0.49),
      rows = Math.ceil(d / 0.49)
    const base = g.pos.length / 3
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const [x, z] = avenue(u + (w * i) / cols, v + (d * j) / rows + (skew * i) / cols)
        g.vertex(x, ground(x, z) + rise, z, c)
        const k = base + j * (cols + 1) + i
        if (i && j) g.idx.push(k - cols - 2, k - 1, k, k - cols - 2, k, k - cols - 1)
      }
  }
  // The three approaches on West and the crossing west of Rio Grande.
  for (let j = 0; j < 5; j++) {
    mark(-825.16 + j * 1.94, 351.53, 0.55, 2.5)
    mark(-825.55 + j * 1.95, 440.54, 0.55, 2.5)
    mark(-723.58, 447.26 + j * 1.95, 2.55, 0.55)
  }
  mark(-820.85, 354.72, 4.67, 0.31)
  mark(-826.36, 439.69, 4.86, 0.31)
  mark(-724.39, 451.93, 0.31, 4.94)
  mark(-810.56, 445.98, 0.31, 4.7)

  // Perpendicular rows by Tenth. The 2025 aerial shows white stall
  // markers and wheel stops, with the central aisle kept clear.
  for (const [u, side] of [
    [-784.15, 1],
    [-765.28, -1],
  ]) {
    for (let i = 0; i <= 14; i++) {
      const v = 355.17 + i * 2.611
      mark(side > 0 ? u : u - 5.32, v, 5.32, 0.074, 0.082, 0xc7c2b2)
      if (i === 14) break
      mark(u + side * 5.65 - 0.12, v + 1.17, 0.24, 0.24, 0.083, 0xd6cdb3)
      const p = avenue(u + side * 0.77, v + 1.31)
      const f = wall(g, p, avenue(u + side * 0.77, v + 2.31), ground(...p))
      f.box(0x99968b, 0, 0.113, 0, 1.54, 0.139, 0.185)
      for (const t of [-0.55, 0.55]) f.box(0xe0d9ba, t, 0.185, 0, 0.19, 0.012, 0.145)
    }
  }
  // The southern lot turns around the old oaks and the curved path.
  for (let i = 0; i < 5; i++) mark(-770.61, 417.86 + 3 * i, 4.74, 0.088, 0.08, 0xd9cdb9, 2.14)
  for (let i = 0; i < 5; i++) mark(-761.52, 418.63 + 2.61 * i, 4.48, 0.074, 0.08, 0xb3a792, -1.84)
  for (let i = 0; i < 12; i++) mark(-778.67, 434.74 + 0.903 * i, 1.17, 0.064, 0.069, 0x776f5b)
}
