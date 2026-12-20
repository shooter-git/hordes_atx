import { avenue as a } from './avenuePlan'
import { type Batch, type V, random } from './mesh'
import { face, stone, cream, iron, type Ground } from './lavacaDetails'
import { wall } from './frontage'
import { lettering } from './rioLetters'

// Five contacts share the survey centreline. Their .26 m radii meet.
export const churchDisplay = [147.16, 147.66, 148.16, 148.66, 149.16].map((v) => a(-397.55, v))

function display(g: Batch, ground: Ground) {
  const top = 39.86
  const p = [a(-397.76, 146.94), a(-397.76, 149.38), a(-397.34, 149.38), a(-397.34, 146.94)]
  const y = Math.min(...p.map((q) => ground(...q))) - 0.046
  for (let i = 0; i < 4; i++) stone(face(g, p, i), 0xb97f57, y, top - 0.081, true)
  const f = face(g, p, 2)
  f.box(cream, f.m, top - 0.046, -0.21, 2.526, 0.092, 0.497)
  f.box(0xdbba90, f.m, top - 0.157, -0.21, 2.495, 0.143, 0.46)
  lettering(f, 'CHURCH', f.m, top - 0.664, 0.031, 0.219, iron)
  f.plate(cream, f.m, top - 1.143, 0.035, 0.071, 0.418)
  f.plate(cream, f.m, top - 1.073, 0.035, 0.266, 0.065)
}

// Start, end, half-width and clipped height. Keep the shoulders on
// grass, including the narrow spaces beside the two hall approaches.
const rows = [
  [-396.805, 121.76, -396.805, 125.46, 0.523, 0.876],
  [-396.8, 138.52, -396.8, 142.54, 0.545, 0.876],
  [-417.29, 140.93, -402.41, 140.996, 0.699, 1.219],
  [-405.876, 156.19, -405.876, 160.264, 0.438, 0.815],
  [-405.863, 164.143, -405.863, 168.68, 0.455, 0.809],
]

export function churchGarden(g: Batch, ground: Ground) {
  display(g, ground)
  clippedHedges(g, ground, rows, 732323)
}

export function clippedHedges(g: Batch, ground: Ground, beds: number[][], seed: number) {
  const roll = random(seed),
    foliage = random(471129)
  for (const [u, v, U, V, r, h] of beds) {
    const f = wall(g, a(u, v), a(U, V), 0),
      n = Math.ceil(f.length / 0.486)
    let prev: V[] = []
    for (let j = 0; j <= n; j++) {
      const x = (f.length * j) / n,
        [X, , Z] = f.at(x, 0, 0),
        y = ground(X, Z) + 0.054
      const edge = !j || j === n
      const w = r * (edge ? 0.816 : 0.9 + roll() * 0.1)
      const high = h * (edge ? 0.866 : 0.954 + roll() * 0.055)
      // Fold the shoulders inward at the clipped top. Sample at the base
      // of every section so the row follows the downhill return.
      const ring = [
        f.at(x, y - 0.111, -0.731 * w),
        f.at(x, y + high * 0.734, -w),
        f.at(x, y + high, -0.669 * w),
        f.at(x, y + high, 0.668 * w),
        f.at(x, y + high * 0.772, w),
        f.at(x, y - 0.111, 0.724 * w),
      ]
      if (edge) {
        g.quad(ring[0], ring[1], ring[4], ring[5], 0x415330)
        g.quad(ring[1], ring[2], ring[3], ring[4], 0x556737)
      }
      if (j) {
        for (let k = 0; k < 5; k++) {
          const side = k === 0 || k === 4
          const shade =
            k === 2
              ? roll() < 0.5
                ? 0x738445
                : 0x768648
              : side
                ? foliage() < 0.5
                  ? 0x516337
                  : 0x4a5e34
                : foliage() < 0.5
                  ? 0x596c35
                  : 0x617339
          // Shade the foot consistently on both sides of the bed.
          if (k > 2) g.quad(ring[k + 1], prev[k + 1], prev[k], ring[k], shade, 1, 1, side ? 0.46 : 0.84)
          else g.quad(prev[k], ring[k], ring[k + 1], prev[k + 1], shade, 1, 1, side ? 0.46 : 0.84)
        }
        // Individual shoots at the crown break the straight edge in silhouette.
        for (const side of [-1, 1]) {
          const k = side > 0 ? 3 : 2,
            t = 0.242 + 0.512 * roll(),
            leaf = 0.066 + 0.077 * roll()
          const mid: V = [0, 0, 0]
          for (let axis = 0; axis < 3; axis++) mid[axis] = prev[k][axis] * (1 - t) + ring[k][axis] * t
          const x0 = x - (f.length / n) * (1 - t),
            [A, , B] = f.at(x0, 0, 0)
          const tip = (l: number, z: number, b: number): V => {
            const [p, , q] = f.at(x0 + l, 0, side * z)
            return [mid[0] + p - A, mid[1] + b, mid[2] + q - B]
          }
          g.quad(
            tip(-0.084, -0.057, -0.076),
            tip(0.112, 0.046, -0.11),
            tip(0.057, 0.082, leaf * 0.55),
            tip(-0.008, 0.014, leaf),
            roll() < 0.5 ? 0x7b914d : 0x647f3f
          )
        }
      }
      prev = ring
    }
  }
}
