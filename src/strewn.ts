import type { Road } from './world'
import { flat, lidded } from './rooftops'
import { hash, random, type Batch } from './mesh'

// A city nobody has swept for a season. Paper, cartons, cans and the odd bag
// collect in the gutters; most of a block stays clear. Joins the painted batch
// of the block and draws its own random numbers.
export const litterSpacing = 9

export function litter(
  g: Batch,
  r: Road,
  ground: (x: number, z: number) => number,
  blocked: (x: number, z: number) => boolean
) {
  if (r.foot || r.bridge !== undefined || r.w < 6) return
  const [first] = r.p
  const rng = random(hash(`${r.name}:${first[0]}:${first[1]}`) ^ 0x2c91)
  for (let i = 1; i < r.p.length; i++) {
    const [x, z] = r.p[i - 1],
      [X, Z] = r.p[i],
      long = Math.hypot(X - x, Z - z)
    if (long < 4) continue
    const u = (X - x) / long,
      v = (Z - z) / long
    for (let t = rng() * litterSpacing; t < long; t += litterSpacing * (0.35 + 1.3 * rng())) {
      const side = rng() < 0.5 ? -1 : 1,
        off = side * (r.w / 2 - 0.16 - 0.45 * rng() ** 2),
        a = x + u * t + v * off,
        c = z + v * t - u * off,
        pick = rng(),
        turn = rng() * 6.28,
        size = rng()
      if (blocked(a, c)) continue
      const y = ground(a, c) + 0.076
      if (pick < 0.62) paper(g, a, y, c, turn, 0.1 + 0.13 * size, pick)
      else if (pick < 0.8) {
        const can = pick < 0.71 ? 0x9a9c9b : 0x5c3a22
        g.cyl(can, a, y + 0.034, c, 0.033, 0.12 + 0.1 * size, 1.5708, turn, 6)
      } else if (pick < 0.95) {
        // A flattened carton with one flap up.
        const w = 0.3 + 0.3 * size
        g.add(lidded, 0x8f6f4a, a, y + 0.02, c, w, 0.035, w * 0.72, 0, turn)
        g.add(flat, 0x9d7d55, a + Math.cos(turn) * w * 0.52, y + 0.07, c - Math.sin(turn) * w * 0.52, 0.16, 0.012, w * 0.7, 0, turn, 0.7)
      } else {
        sack(g, a, y, c, turn, size)
      }
    }
  }
}

// A rubbish sack that has slumped: round, dull with dust, and tied at the neck.
function sack(g: Batch, x: number, y: number, z: number, turn: number, size: number) {
  const out = 0.13 + 0.05 * size
  g.oval(0x3b3e41, x, y + 0.13, z, 0.27 + 0.1 * size, 0.19, 0.25, 0, turn)
  g.oval(0x45494b, x + Math.cos(turn) * out, y + 0.21, z - Math.sin(turn) * out, 0.17, 0.14, 0.18, 0.2, turn)
  g.oval(0x54585a, x + Math.cos(turn) * out * 1.3, y + 0.36, z - Math.sin(turn) * out * 1.3, 0.035, 0.07, 0.045, 0.3, turn, 0.3, true)
}

// A sheet with a crease: two leaves meeting a few centimetres off the ground.
function paper(g: Batch, x: number, y: number, z: number, turn: number, w: number, pick: number) {
  const c = [0xc9c5b8, 0xb5ab95, 0xa9a69c][Math.floor(pick * 97) % 3]
  const at = (a: number, h: number, b: number): [number, number, number] => [
    x + Math.cos(turn) * a + Math.sin(turn) * b,
    y + h,
    z - Math.sin(turn) * a + Math.cos(turn) * b,
  ]
  const d = w * 0.7,
    rise = 0.015 + w * 0.13
  g.quad(at(-w, 0.004, d), at(0, rise, d), at(0, rise * 0.7, -d), at(-w, 0.008, -d), c)
  g.quad(at(0, rise, d), at(w, 0.006, d), at(w, 0.012, -d), at(0, rise * 0.7, -d), c)
}
