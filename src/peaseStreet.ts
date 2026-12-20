import { avenue } from './avenuePlan'
import survey from './data/peasePaving.json'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import { pavingSheets, type PavingGrade } from './sidePaving'

export const peaseWalks = [[-818, -710, 76, 232]]

export function peaseStreet(walk: Batch, parking: Batch, grade: PavingGrade) {
  pavingSheets([{ id: '734780' }], walk, parking, grade, survey.sheets, 110)
  // The outside curb runs continuously around each recess on Rio Grande,
  // leaving the whole bay open. Use averaged normals through the bends.
  for (const line of survey.curbs) {
    for (let j = 0; j < line.length; j++) {
      const [u, v] = line[j]
      const [l, t] = line[Math.max(j - 1, 0)]
      const [r, b] = line[Math.min(j + 1, line.length - 1)]
      const d = Math.hypot(r - l, b - t)
      const first = walk.pos.length / 3
      const point = (off: number, h: number, c: number) => {
        const [x, z] = avenue(u + (off * (b - t)) / d, v - (off * (r - l)) / d)
        walk.vertex(x, grade(x, z) + h, z, c, j * 0.74, off)
      }
      point(0, -0.08, 0x59514b)
      point(0, 0.152, 0xa29b90)
      point(0.036, 0.177, 0xd3cabc)
      point(0.235, 0.177, 0xc0b9ab)
      point(0.267, 0.149, 0x8b8379)
      point(0.267, -0.08, 0x80786e)
      if (j) for (let i = first; i < first + 5; i++) walk.idx.push(i - 6, i, i - 5, i, i + 1, i - 5)
    }
  }
}

// Estimate pitches within the visible runs. Leave the entrance, island
// breaks and curved turning aisle clear of stalls.
const rows = [
  [-807.17, 154.45, 183.52, 11, 1],
  [-790.79, 157.57, 179.02, 8, -1],
  [-807.1, 186.16, 211.35, 9, 1],
  [-790.34, 181.96, 205.82, 9, -1],
]

export function peaseStripes(g: Batch, ground: Ground) {
  const point = (u: number, v: number, h: number): V => {
    const [x, z] = avenue(u, v)
    return [x, ground(x, z) + h, z]
  }
  function paint(u: number, v: number, w: number, d: number, h: number, color: number) {
    const n = Math.ceil(w / 0.72),
      m = Math.ceil(d / 0.72)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const at = (x: number, y: number) => point(u + ((i + x) * w) / n, v + ((j + y) * d) / m, h)
        g.quad(at(0, 0), at(0, 1), at(1, 1), at(1, 0), color)
      }
  }
  for (const [u, start, end, n, sign] of rows) {
    const pitch = (end - start) / n
    for (let j = 0; j <= n; j++) {
      const v = start + pitch * j
      paint(sign > 0 ? u : u - 4.8, v, 4.8, 0.085, 0.08, 0xcfbb77)
      if (j === n) continue
      // Low concrete wheel stops, seated into the slope at both ends.
      const [x, y, z] = point(u + 0.78 * sign, v + pitch / 2, 0.106)
      g.box(0xaaa69b, x, y, z, 0.19, 0.15, 1.7, -0.306)
      g.box(0xcac4b2, x, y + 0.08, z, 0.122, 0.04, 1.62, -0.306)
    }
  }
  // Junctions already supply the north/south approaches at W 12th.
  // Carry two ladder crossings over the short split arms beyond the
  // median noses, plus three school-side crossings at W 11th.
  for (const u of [-812.26, -719.62])
    for (let j = 0; j < 11; j++) paint(u, 91.92 + j * 1.44, 2.66, 0.49, 0.109, 0xd4d0c2)
  for (const u of [-824.17, -714.75])
    for (let j = 0; j < 5; j++) paint(u + j * 1.95, 221.83, 0.55, 2.53, 0.109, 0xd4d0c2)
  for (let j = 0; j < 5; j++) paint(-812.63, 228.88 + j * 1.88, 2.53, 0.55, 0.109, 0xd4d0c2)
}
