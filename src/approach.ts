import data from './data/gardens.json'
import { campusPoint, campusAngle } from './mulvaPlan'
import type { Batch, V } from './mesh'
import type { Point } from './world'
const approaches: Record<string, { p: number[][] }> = data.approach
type Ground = (x: number, z: number) => number
export function approachesOfMall(g: Batch, lawn: Batch, ground: Ground) {
  const at = (u: number, v: number, h = 0): V => {
    const [x, z] = campusPoint(u, v)
    return [x, ground(x, z) + h, z]
  }
  const top = (u: number, v: number, y: number): V => {
    const [x, z] = campusPoint(u, v)
    return [x, y, z]
  }
  const strip = (u: number, v: number, w: number, d: number, h: number, c: number, batch = g) => {
    batch.quad(at(u, v, h), at(u, v + d, h), at(u + w, v + d, h), at(u + w, v, h), c)
  }
  // Resolve the two changes in direction on the walk and the softer
  // crossfall on either side. The terrain tile below stays intact.
  for (let u = 126; u < 152; u += 0.5)
    for (let v = 9; v < 34; v += 0.5) strip(u, v, 0.5, 0.5, 0.015, 0x657435, lawn)
  for (let u = 127; u < 148; u++) {
    for (let j = 0; j < 2; j++) strip(u, 13.44 + 1.55 * j, 1, 1.55, 0.048, 0xd7bf9f)
    if (u >= 138 && u < 147) strip(u, 22.74, 1, 2.2, 0.067, 0xcdb08d)
  }
  for (let v = 16; v < 24; v++) strip(136.78, v, 2.38, 1, 0.077, 0xd8bfa0)
  for (let v = 24; v < 29; v++) strip(145.3, v, 2.41, 1, 0.073, 0xd1bfa8)
  for (let u = 138; u < 146; u++) strip(u, 26.76, 1, 2.51, 0.063, 0xd7bf9f)
  // Treads follow the same interpolated grade as the player collision.
  const stair = (u: number, v: number, du: number, dv: number, n: number, width: number) => {
    const dx = dv ? width / 2 : 0,
      dz = du ? width / 2 : 0
    const get = (i: number, d: number, y: number) =>
      top(u + (i * du) / n + dx * d, v + (i * dv) / n + dz * d, y)
    for (let i = 0; i < n; i++) {
      const y = at(u + ((i + 0.69) * du) / n, v + ((i + 0.69) * dv) / n, 0.084)[1]
      const a = get(i, -1, y),
        b = get(i, 1, y)
      g.quad(a, b, get(i + 1, 1, y), get(i + 1, -1, y), 0xe5cdad)
      g.quad(a, b, get(i, 1, y - 0.248), get(i, -1, y - 0.248), 0x917760)
    }
  }
  stair(138, 10.9, 0, 2.2, 3, 2.65)
  stair(144.4, 14.96, 1.6, 0, 5, 3.2)
  stair(146, 28, -3.2, 0, 7, 2.57)
  strip(146, 13.3, 2.34, 3.32, 0.076, 0xd6bda3)
  strip(137.43, 26.7, 5.37, 2.61, 0.087, 0xe1c7a3)
  // University Avenue has two single-direction road ribbons. Retain a
  // narrower version of the mapped median between their inner edges.
  for (let i = 0; i < 16; i++) {
    const u = 108.61 + i * 0.012,
      v = 16.62 + i * 2.05
    strip(u, v, 4.12, 2.06, 0.114, 0x657838, lawn)
    strip(u + 1.23, v, 1.62, 2.06, 0.141, 0xc7b091)
    for (const x of [u + 0.08, u + 4.04])
      g.box(0xc9baa3, ...at(x, v + 1.025, 0.067), 0.175, 0.19, 2.064, -campusAngle)
  }
  // Marked crossings are pinned to their own endpoints, including
  // the bend at the westbound half of the junction.
  for (const id of [1316959572, 1316959575, 1206014001]) {
    const p = approaches[id].p
    const [x, z] = p[0],
      [X, Z] = p.at(-1)!
    const length = Math.hypot(X - x, Z - z),
      u = (X - x) / length,
      v = (Z - z) / length
    const mark = (t: number, d: number): V => {
      const a = x + t * u - d * v,
        b = z + t * v + d * u
      return [a, ground(a, b) + 0.128, b]
    }
    for (let i = 0.68; i < length - 0.66; i += 1.25)
      g.quad(mark(i, -1.47), mark(i, 1.47), mark(i + 0.54, 1.47), mark(i + 0.54, -1.47), 0xe2ded2)
  }
  // Bronze lamp standards and a granite plinth on either side.
  for (const u of [97.24, 125.35]) {
    const [x, y, z] = at(u, -14.55)
    for (const [r, lo, h] of [
      [0.39, -0.11, 0.42],
      [0.27, 0.31, 0.49],
      [0.19, 0.8, 0.19],
      [0.104, 0.99, 5.33],
      [0.213, 6.3, 0.25],
      [0.348, 6.55, 0.118],
      [0.361, 7.43, 0.09],
      [0.149, 7.52, 0.167],
    ])
      g.cyl(0x34413d, x, y + lo + h / 2, z, r, h)
    g.oval(0xffedc7, x, y + 7.064, z, 0.388, 0.58, 0.388)
    for (let j = 0; j < 6; j++)
      g.cyl(
        0x4b5147,
        x + 0.379 * Math.cos((j * Math.PI) / 3),
        y + 7.049,
        z + 0.379 * Math.sin((j * Math.PI) / 3),
        0.027,
        0.893
      )
  }
  // Shelter along the eastern curb. Shift the mapped back panel clear
  // of the northbound lane, keeping the open side toward the street.
  const shelter = approaches[1358127172].p
  const depth = Math.hypot(shelter[2][0] - shelter[1][0], shelter[2][1] - shelter[1][1])
  const [x, y, z] = at(126.22, 20.28)
  const shelterBox = (c: number, u: number, v: number, h: number, w: number, r: number, d: number) =>
    g.box(c, ...top(u, v, y + h), w, r, d, -campusAngle)
  for (const v of [18.68, 20.28, 21.88]) {
    shelterBox(0x273632, 126.83, v, 1.24, 0.09, 2.63, 0.11)
    shelterBox(0x485650, 126.14, v, 2.49, 1.42, 0.136, 0.121)
  }
  shelterBox(0x7a8e89, 126.14, 20.28, 2.61, 1.7, 0.142, depth + 0.34)
  shelterBox(0x1b383b, 126.14, 20.28, 2.54, 1.79, 0.076, depth + 0.36)
  for (let j = 0; j < 9; j++) shelterBox(0x60706e, 126.84, 20.28, 0.46 + j * 0.206, 0.061, 0.092, depth)
  for (let j = 0; j < 4; j++) shelterBox(0x815f45, 126.65 - j * 0.11, 20.28, 0.476, 0.092, 0.093, 2.82)
  for (const v of [19.24, 21.32]) shelterBox(0x253836, 126.46, v, 0.24, 0.32, 0.45, 0.127)
  g.cyl(0x303e41, x, y + 1.49, z - 2.66, 0.052, 3.16)
  g.box(0xf4e8d3, x, y + 2.52, z - 2.66, 0.53, 0.72, 0.093, -campusAngle)
  g.box(0x2e616f, x, y + 2.67, z - 2.66, 0.54, 0.389, 0.11, -campusAngle)
  // Low chains between the six stone bollards on the two front arcs.
  for (const id of [1556641653, 1556641654]) {
    const p = approaches[id].p as Point[]
    const ends = [p[0], p[2], p[4]]
    for (const [x, z] of ends) {
      const y = ground(x, z)
      g.cyl(0xb69279, x, y + 0.323, z, 0.202, 0.722, 0, 0, 8)
      g.cyl(0xe0c4a6, x, y + 0.681, z, 0.23, 0.118, 0, 0, 8)
    }
    for (let i = 1; i < p.length; i++) {
      const [x, z] = p[i - 1],
        [X, Z] = p[i]
      const link = (t: number): V => {
        const a = x + t * (X - x),
          b = z + t * (Z - z)
        return [a, ground(a, b) + 0.62 - 0.199 * Math.sin(((t + i - 1) * Math.PI) / 2) ** 2, b]
      }
      for (let k = 0; k < 8; k++) {
        const a = link(k / 8),
          b = link((k + 1) / 8)
        g.quad(a, b, [b[0], b[1] + 0.036, b[2]], [a[0], a[1] + 0.036, a[2]], 0x4b453e)
      }
    }
  }
}
