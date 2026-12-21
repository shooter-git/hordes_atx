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

export function memorials(g: Batch, ground: Ground) {
  const patina = 0x34403b,
    brass = 0x735e44,
    dark = 0x202e2a
  square.monuments.forEach(([x, z], i) => {
    const base = ground(x, z)
    const pos = (u: number, y: number, v: number): V => [x + u * c - v * s, base + y, z + v * c + u * s]
    const stone = [0xb9ac97, 0xb87f6d, 0x989691, 0xb8aaa0][i]
    const moulding = [0xe1d2bb, 0xd7a992, 0xc8c4bd, 0xd6c6b9][i]
    const slab = (y: number, w: number, h: number, d: number, color: number) =>
      g.box(color, ...pos(0, y, 0), w, h, d, -0.32)
    const top = [4.78, 7.38, 6.91, 7.31][i]
    const wide = [2.65, 2.22, 1.86, 1.73][i]
    const depth = i === 0 ? 3.04 : wide
    for (let k = 0; k < 4; k++) {
      const w = (4 - k) * 0.37
      slab(0.06 + k * 0.235, wide + w, 0.246 + (k ? 0 : 0.28), depth + w, k % 2 ? stone : moulding)
    }
    const shoulder = i === 2 ? 4.32 : top - 0.63
    const width = i === 2 ? 3.31 : wide
    slab((shoulder + 0.85) / 2, width, shoulder - 0.85, Math.max(width, depth), stone)
    for (const y of [1.18, shoulder - 0.27, shoulder]) {
      slab(y, width + 0.38, 0.16, Math.max(width, depth) + 0.38, moulding)
      slab(y + 0.12, width + 0.2, 0.09, Math.max(width, depth) + 0.2, stone)
    }
    if (i === 2) slab(5.48, wide, 2.11, depth, stone)
    slab(top - 0.39, wide + 0.42, 0.29, depth + 0.42, moulding)
    slab(top - 0.18, wide + 0.28, 0.15, depth + 0.28, stone)
    slab(top - 0.056, wide, 0.113, depth, dark)
    for (const sign of [-1, 1]) {
      const y = (1.5 + shoulder) / 2
      g.box(
        brass,
        ...pos(0, y, sign * (Math.max(width, depth) / 2 + 0.01)),
        width * 0.69,
        1.36,
        0.074,
        -0.32
      )
      g.box(
        dark,
        ...pos(0, y, sign * (Math.max(width, depth) / 2 + 0.05)),
        width * 0.62,
        1.24,
        0.027,
        -0.32
      )
      for (let k = 0; k < 8; k++)
        g.box(
          0x807a62,
          ...pos(0, y + 0.39 - 0.106 * k, sign * (Math.max(width, depth) / 2 + 0.067)),
          width * (k ? 0.43 : 0.31),
          0.021,
          0.014,
          -0.32
        )
    }
    // Scaled silhouettes of the bronze groups. Keep each group anchored to its plinth.
    const bronze = (
      u: number,
      y: number,
      v: number,
      w: number,
      h: number,
      d: number,
      tilt = 0,
      turn = 0
    ) => g.oval(patina, ...pos(u, y, v), w, h, d, tilt, -0.32, turn)
    const figure = (u: number, y: number, v: number, k: number, seat = false) => {
      const body = (
        a: number,
        b: number,
        d: number,
        w: number,
        h: number,
        r: number,
        tilt = 0,
        turn = 0
      ) => bronze(u + a * k, y + b * k, v + d * k, w * k, h * k, r * k, tilt, turn)
      for (const sign of [-1, 1]) {
        const side = seat ? 0.38 : 0.145
        body(side * sign, 0.48, sign * 0.085, 0.122, 0.535, 0.137, 0.07 * sign, sign * 0.038)
        body(side * sign, 0.071, 0.084 + sign * 0.085, 0.126, 0.08, 0.219)
        body(sign * 0.309, 1.28, 0, 0.111, 0.321, 0.135, 0.12, sign * 0.106)
        body(sign * 0.285, 1.066, 0.137, 0.104, 0.236, 0.101, -0.94, sign * 0.28)
      }
      body(0, 0.96, 0, 0.298, 0.27, 0.19)
      body(0, 1.33, 0, 0.327, 0.465, 0.222)
      body(0, 1.78, 0, 0.17, 0.224, 0.193)
      body(0, 1.93, 0, 0.252, 0.043, 0.264)
      body(0, 1.982, 0, 0.166, 0.089, 0.182)
    }
    if (i === 0) {
      for (const sign of [-1, 1])
        for (const f of [-1, 1]) {
          bronze(sign * 0.28, top + 1, f * 0.87, 0.209, 0.81, 0.231, f * 0.2)
          bronze(sign * 0.28, top + 0.416, f * 0.84, 0.117, 0.49, 0.117, -f * 0.36)
        }
      bronze(0, top + 1.67, 0, 0.56, 0.594, 1.41)
      bronze(0, top + 2.06, 1, 0.34, 0.81, 0.396, 0.47)
      bronze(0, top + 2.54, 1.44, 0.246, 0.48, 0.26, -0.76)
      bronze(0, top + 1.12, -1.32, 0.18, 0.81, 0.2, 0.46)
      figure(0, top + 1.44, 0, 1.12, true)
    } else {
      figure(0, top, 0, i === 1 ? 1.44 : i === 2 ? 1.2 : 1.08)
      if (i === 2)
        for (const dx of [-1, 1]) for (const dz of [-1, 1]) figure(dx * 1.35, 4.48, dz * 1.35, 0.99)
      if (i === 3) {
        bronze(0.37, top + 1.57, 0.21, 0.17, 0.34, 0.22)
        bronze(0.42, top + 1.92, 0.2, 0.144, 0.16, 0.151)
        for (let j = 0; j < 12; j++) {
          const u = 2.41 * Math.cos((j * Math.PI) / 6),
            v = 2.41 * Math.sin((j * Math.PI) / 6)
          g.cyl(stone, ...pos(u, 1.04, v), 0.275, 2.72)
          g.cyl(moulding, ...pos(u, 2.36, v), 0.34, 0.183)
        }
      }
    }
  })
}
