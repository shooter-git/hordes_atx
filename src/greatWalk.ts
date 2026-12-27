import { type Batch, type V, random } from './mesh'
import square from './data/square.json'

const c = Math.cos(0.32),
  s = Math.sin(0.32)
const stations = square.walk.map(([x, z]) => [(x + 33) * c + (z - 2) * s, (z - 2) * c - (x + 33) * s])
export function walkOffset(z: number) {
  for (let k = 1; k < stations.length; k++) {
    const [a, b] = stations[k - 1],
      [u, v] = stations[k]
    if (z <= v) return a + (u - a) * Math.max(0, (z - b) / (v - b))
  }
  return stations.at(-1)![0]
}

type Ground = (x: number, z: number) => number
// Checkerboard concrete between the two granite borders, with a dark
// joint under each course. Stop at the mapped walk endpoints.
export function greatWalk(g: Batch, ground: Ground) {
  const start = stations[0][1],
    end = stations.at(-1)![1],
    n = Math.round((end - start) / 1.48)
  const point = (u: number, v: number, h: number): V => {
    const a = u + walkOffset(v),
      x = -33 + a * c - v * s,
      z = 2 + a * s + v * c
    return [x, ground(x, z) + h, z]
  }
  const band = (u: number, v: number, U: number, V: number, h: number, color: number) =>
    g.quad(point(u, v, h), point(u, V, h), point(U, V, h), point(U, v, h), color)
  const rng = random(72185)
  for (let i = 0; i < n; i++) {
    const a = start + ((end - start) * i) / n,
      b = start + ((end - start) * (i + 1)) / n
    band(-3.45, a, 3.45, b, 0.098, 0x827868)
    for (let j = 0; j < 4; j++) {
      const u = -2.96 + j * 1.48
      const color =
        (i + j) % 2 === 0 ? (rng() < 0.5 ? 0xb9ae9d : 0xbcb29f) : rng() < 0.5 ? 0xd9cdbb : 0xd6c9b6
      band(u + 0.011, a + 0.011, u + 1.469, b - 0.011, 0.117, color)
    }
    for (const x of [-3.45, 2.96]) {
      band(x, a + 0.01, x + 0.49, b - 0.01, 0.12, 0xdcc8ab)
      const w = x < 0 ? x : x + 0.49
      g.quad(point(w, a, 0.12), point(w, b, 0.12), point(w, b, -0.1), point(w, a, -0.1), 0x957e69)
    }
  }
}
