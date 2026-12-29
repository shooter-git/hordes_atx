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

// Measured on the City's aerials of 2015 to 2025, in metres down the walk from
// the drive before the Capitol and across it from the middle.
/** From the middle to the face of the kerb: 25 feet between the two. */
export const half = 3.81
/** The middle of a seat with its back to the kerb. */
export const seatLine = 3.46
/** Where the mapped paths come in, and the limestone lies level with the paving. */
export const mouths = [43.97, 75.7, 80.1, 128.88]
const kerbFrom = 2.3,
  kerbTo = 156.6,
  // Plain squares, a fifth of the walk wide, lie before the drive.
  squares = 11.5,
  // Bands of limestone cross the walk above Eleventh Street, with one row of diamonds between the last two.
  bands = [151.1, 153.8, 156.5, 159.3]

// Pale squares set on their points, a metre from one to the next, on darker
// paving, between two kerbs of rounded limestone. Stop at the mapped ends.
export function greatWalk(g: Batch, ground: Ground) {
  const start = stations[0][1],
    end = stations.at(-1)![1],
    long = square.walk.reduce((l, [x, z], i, p) => (i ? l + Math.hypot(x - p[i - 1][0], z - p[i - 1][1]) : 0), 0),
    down = (l: number) => start + ((end - start) * l) / long
  const point = (u: number, l: number, h: number): V => {
    const v = down(l),
      a = u + walkOffset(v),
      x = -33 + a * c - v * s,
      z = 2 + a * s + v * c
    return [x, ground(x, z) + h, z]
  }
  const band = (u: number, l: number, U: number, L: number, h: number, color: number) =>
    g.quad(point(u, l, h), point(u, L, h), point(U, L, h), point(U, l, h), color)
  const rng = random(72185)
  const pale = () => (rng() < 0.5 ? 0xd9cdbb : 0xd3c6b2)
  const n = Math.ceil(long / 1.5)
  for (let i = 0; i < n; i++) {
    const a = (long * i) / n,
      b = (long * (i + 1)) / n
    band(-half, a, half, b, 0.098, 0xb3a999)
    // The kerb stands a hand above the paving, falls to the lawn behind and
    // dips to a level sill where a path comes in.
    const rise = (l: number) => (l < kerbFrom || l > kerbTo || mouths.some((m) => Math.abs(l - m) < 1.3) ? 0 : 1)
    const cuts = [a, b]
    for (const m of [kerbFrom, kerbTo, ...mouths.flatMap((m) => [m - 1.3, m + 1.3])]) if (m > a && m < b) cuts.push(m)
    cuts.sort((p, q) => p - q)
    for (let k = 1; k < cuts.length; k++) {
      const p = cuts[k - 1],
        q = cuts[k],
        up = rise((p + q) / 2)
      const profile = [
        [half, 0.09],
        [half + 0.02, 0.122 + 0.085 * up],
        [half + 0.1, 0.122 + 0.115 * up],
        [half + 0.18, 0.122 + 0.085 * up],
        [half + 0.2, -0.1],
      ]
      for (const side of [-1, 1])
        for (let j = 1; j < profile.length; j++) {
          const [u, h] = profile[j - 1],
            [U, H] = profile[j],
            edge = [point(side * u, p, h), point(side * u, q, h), point(side * U, q, H), point(side * U, p, H)]
          if (side < 0) edge.reverse()
          g.quad(edge[0], edge[1], edge[2], edge[3], j === 1 ? 0xd2cabb : j === 4 ? 0xbdb4a4 : 0xe3dccf)
        }
      // The end of a raised length, where it drops to a sill.
      for (const [l, to] of [
        [p, -1],
        [q, 1],
      ])
        if (up && !rise(l + 0.01 * to))
          for (const side of [-1, 1]) {
            const face = [
              point(side * half, l, 0.09),
              point(side * (half + 0.02), l, 0.207),
              point(side * (half + 0.18), l, 0.207),
              point(side * (half + 0.2), l, 0.09),
            ]
            if (side * to > 0) face.reverse()
            g.quad(face[0], face[1], face[2], face[3], 0xd2cabb)
          }
    }
  }
  const side = (2 * half) / 5
  for (let j = 0, l = kerbFrom - 2 * side; l < squares - 0.1; j++, l += side)
    for (let k = 0; k < 5; k++)
      if ((j + k) % 2 === 0) {
        const u = k * side - half
        band(u + 0.012, Math.max(0, l) + 0.012, u + side - 0.012, l + side - 0.012, 0.117, pale())
      }
  // Half a metre from the middle to a corner. The kerbs cut the outermost down to a point.
  const d = 0.488
  const diamond = (u: number, l: number) => {
    const at = (U: number, L: number) => point(U, L, 0.117)
    let corners = [at(u - d, l), at(u, l + d), at(u + d, l), at(u, l - d)]
    if (Math.abs(u) + d > half) {
      const side = Math.sign(u),
        w = half - (Math.abs(u) - d)
      corners = [at(u - d * side, l), at(half * side, l + w), at(half * side, l), at(half * side, l - w)]
      if (side < 0) corners.reverse()
    }
    g.quad(corners[0], corners[1], corners[2], corners[3], pale())
  }
  for (let l = squares + 0.5; l < long - 0.5; l++) {
    if (l > bands[0] - 0.6 && l < bands[2] + 0.6) continue
    if (bands.some((b) => Math.abs(b - l) < 0.6)) continue
    for (let u = -4; u <= 4; u++) diamond(u, l)
  }
  for (const l of bands) band(-half, l - 0.1, half, l + 0.1, 0.12, 0xe3dccf)
}
