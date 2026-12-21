import { angle, fountainPoint, localPoint, masonry, pool, waterLevel } from './fountainPlan'
import { Batch, type V } from './mesh'
import { bronzes } from './bronzes'
type Ground = (x: number, z: number) => number
const stone = 0xd3aa95,
  cap = 0xe3c3ae,
  shadow = 0x78574a,
  bronze = 0x33483e
export function littlefield(g: Batch, ground: Ground) {
  const at = (u: number, y: number, v: number): V => {
    const [x, z] = fountainPoint(u, v)
    return [x, y, z]
  }
  const box = (col: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
    g.box(col, ...at(x, y, z), w, h, d, -angle)
  // A level water surface. The two landings and side walls climb north with the Mall.
  g.cap(pool, waterLevel - 0.081, 0x547b6c)
  for (const [i, { x, z, length, width, yaw, top }] of masonry.entries()) {
    const [u, v] = localPoint(x, z)
    const wing = i >= 27,
      back = i === 0,
      upper = i === 1 || i === 26
    const ends = upper ? 9 : wing || back ? 1 : 2
    for (let j = 0; j < ends; j++) {
      const offset = length * ((j + 0.5) / ends - 0.5)
      const a = x + Math.cos(yaw) * offset,
        b = z - Math.sin(yaw) * offset
      const h = wing || back ? top : Math.max(top, ground(a, b) + 0.19)
      const lo = Math.min(40.46, ground(a, b) - 0.24)
      const piece = (col: number, y: number, r: number, d: number, short = 0) =>
        g.box(col, a, y, b, length / ends - short, r, d, yaw)
      piece(wing || back ? 0xc3ad91 : stone, (h + lo - 0.18) / 2, h - lo - 0.18, width - 0.144)
      piece(shadow, h - 0.205, 0.082, width - 0.088)
      piece(back || wing ? 0xe3d1b7 : cap, h - 0.101, 0.202, width, 0.008)
      if (wing || back) {
        piece(0xb09a83, h - 0.45, 0.143, width + 0.014)
        piece(0xe0c8ac, h - 0.33, 0.134, width + 0.11)
      }
    }
    if (wing && width > 1) {
      for (const face of [-1, 1]) box(0xa3957d, u, 44.83, v + 0.637 * face, 0.96, 1.51, 0.056)
    }
  }
  // Close the seam at the chord of the irregular bowl. Dark nosings
  // separate three spillway shelves even when the jets are shut down.
  for (let i = 0; i < 3; i++) {
    const y = 41.55 + i * 0.314,
      z = -8.14 - i * 0.78
    box(shadow, -0.12, (40.48 + y) / 2, z, 11.04, y - 40.48, 1.77)
    box(stone, -0.12, y - 0.072, z, 11.1, 0.15, 1.82)
    box(cap, -0.12, y - 0.034, z + 0.916, 10.69, 0.061, 0.073)
  }
  box(stone, -0.19, 41.72, -15.59, 10.53, 1.32, 11.79)
  box(0x476456, -0.19, 42.37, -12.14, 9.84, 0.045, 5.1)
  box(stone, -0.21, 42.62, -18.25, 10.25, 0.88, 6.92)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = -0.25 + s * (6.8 + 2.86 * i)
      box(0xb69f87, x, 43.75, -21.04, 0.26, 1.52, 0.13)
      box(0xe1cab0, x, 44.4, -21.02, 0.36, 0.17, 0.21)
    }
    // Smaller tablets flank the central dedication on the uphill face.
    box(bronze, -0.26 + s * 3.8, 44.53, -22.39, 1.67, 1.59, 0.164)
    for (let j = 0; j < 11; j++)
      box(0x64745d, -0.26 + s * 3.8, 43.99 + j * 0.11, -22.481, j === 10 ? 0.84 : 1.21, 0.019, 0.024)
    box(bronze, -0.25 + s * 3.63, 44.46, -21.28, 1.52, 1.61, 0.18)
    for (let j = 0; j < 9; j++)
      box(0x67796a, -0.25 + s * 3.63, 43.96 + j * 0.12, -21.17, 1.18, 0.021, 0.055)
    for (let j = 0; j < 3; j++) {
      const z = -18.54 - j * 0.9
      box(stone, s * 4.48 - 0.19, 42.77 + j * 0.13, z, 0.8, 0.61, 0.96)
      box(cap, s * 4.48 - 0.19, 43.09 + j * 0.13, z, 0.89, 0.097, 0.99)
    }
  }
  box(bronze, -0.26, 44.49, -21.23, 4.48, 2.54, 0.14)
  for (let j = 0; j < 26; j++)
    box(0x5f705f, -0.26, 43.46 + j * 0.082, -21.15, j === 23 ? 1.31 : 3.74, 0.014, 0.038)
  box(bronze, -0.25, 44.5, -22.375, 4.38, 2.63, 0.166)
  for (let j = 0; j < 18; j++)
    box(0x697863, -0.25, 43.51 + j * 0.111, -22.47, j > 15 ? 1.68 : 3.73, 0.023, 0.048)
  bronzes(g, at)
}
