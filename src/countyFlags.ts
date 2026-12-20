import { type Batch, type V } from './mesh'
import { countyPoint, flagSites } from './civicGrade'

const white = 0xeeeae2,
  red = 0xad2e39,
  blue = 0x172f53
export function countyFlags(g: Batch, grade: (x: number, z: number) => number, near: boolean) {
  for (const [k, [u, v, height]] of flagSites.entries()) {
    const [x, z] = countyPoint(u, v)
    const y = grade(x, z)
    g.cyl(0x9a9b94, x, (y + height) / 2, z, 0.072, height - y, 0, 0, near ? 10 : 5)
    g.cyl(0x736f64, x, y + 0.11, z, 0.182, 0.27)
    g.oval(0xc79e50, x, height + 0.065, z, 0.109, 0.109, 0.109, 0, 0, 0, !near)
    const h = k === 1 ? 1.17 : 1.34,
      w = k === 1 ? 1.9 * h : 1.5 * h
    // The reverse of the hoist is visible from West Tenth. A gentle
    // curve with a little slack keeps the silhouettes distinct.
    function point(t: number, b: number, d: number): V {
      const along = t * w
      const [a, c] = countyPoint(
        u - 0.09 - along * (k === 1 ? 0.47 : 0.974),
        v + along * (k === 1 ? 0.85 : 0.149) + 0.144 * t * Math.sin(9 * t + k * 1.4 + b * 0.6) + d
      )
      return [a, height - 0.145 - h * b - 0.29 * t * t + 0.048 * t * Math.sin(t * 7 + k), c]
    }
    function patch(a: number, b: number, A: number, B: number, tint: number, d = 0) {
      const n = Math.max(1, Math.ceil((A - a) * (near ? 13 : 5)))
      for (let j = 0; j < n; j++) {
        const s = a + ((A - a) * j) / n,
          t = a + ((A - a) * (j + 1)) / n
        g.quad(point(s, b, d), point(t, b, d), point(t, B, d), point(s, B, d), tint)
        g.uv.splice(
          -8,
          8,
          13000 + s,
          k + b * 0.15,
          13000 + t,
          k + b * 0.15,
          13000 + t,
          k + B * 0.15,
          13000 + s,
          k + B * 0.15
        )
      }
    }
    if (k === 0) {
      patch(0, 0, 1 / 3, 1, blue)
      patch(1 / 3, 0, 1, 0.5, white)
      patch(1 / 3, 0.5, 1, 1, red)
      for (const side of [-1, 1]) {
        const vertex = (t: number, b: number) => {
          const offset = 0.024 * side
          g.vertex(...point(t, b, offset), white, 13000 + t, k + b * 0.15)
        }
        const start = g.pos.length / 3
        vertex(1 / 6, 0.5)
        for (let j = 0; j < 10; j++) {
          const r = j % 2 ? 0.071 : 0.183,
            angle = (Math.PI * j) / 5
          vertex(1 / 6 + (Math.sin(angle) * r) / 1.5, 0.5 - r * Math.cos(angle))
          g.idx.push(start, start + j + 1, start + 1 + ((j + 1) % 10))
        }
      }
    } else if (k === 1) {
      for (let j = 0; j < 13; j++) patch(j < 7 ? 0.4 : 0, j / 13, 1, (j + 1) / 13, j % 2 ? white : red)
      patch(0, 0, 0.4, 7 / 13, blue)
      if (near)
        for (let row = 0; row < 9; row++)
          for (let j = 0; j < (row % 2 ? 5 : 6); j++) {
            const a = ((j + 1 + (row % 2) * 0.5) * 0.4) / 7,
              b = (row + 1) * 0.054
            for (const d of [-0.015, 0.015]) patch(a - 0.007, b - 0.011, a + 0.007, b + 0.011, white, d)
          }
    } else {
      patch(0, 0, 1, 1, 0x20232a)
      // Muted light motif, without reproducing a crest or lettering.
      if (near)
        for (const d of [-0.03, 0.03]) {
          for (let i = 0; i < 13; i++) {
            const r = Math.sqrt(1 - ((i - 6) / 6.5) ** 2) * 0.112
            patch(0.47 - r, 0.32 + 0.027 * i, 0.47 + r, 0.347 + 0.027 * i, 0xaaa9a2, d)
          }
          patch(0.32, 0.714, 0.62, 0.749, white, d)
        }
    }
  }
}
