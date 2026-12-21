import type { Batch, V } from './mesh'
import { countyPoint as pt, platform } from './civicGrade'
import { wall } from './frontage'
const white = 0xeeeadd,
  edge = 0xcac5ba,
  dark = 0x615c50
export const columns = [
  [71.12, 121.84],
  [78.1, 121.84],
  [71.12, 128.72],
  [78.1, 128.72],
]
// OSM 210804926. The 2017 returns describe a level set of open
// joists above a level floor, with stairs on the west and east faces.
export function bandstandMesh(g: Batch, near: boolean) {
  const at = (u: number, v: number, h: number): V => {
    const [x, z] = pt(u, v)
    return [x, h, z]
  }
  const box = (tone: number, u: number, v: number, y: number, w: number, h: number, d: number) =>
    g.box(tone, ...at(u, v, y), w, h, d, -0.306)
  const drum = (tone: number, u: number, v: number, y: number, r: number, h: number) =>
    g.cyl(tone, ...at(u, v, y), r, h, 0, 0, near ? 22 : 10)
  box(0x888379, 74.85, 125.26, 27.26, 7.08, 2.17, 7.68)
  for (const v of [121.405, 129.115]) {
    const f = wall(g, pt(71.3, v), pt(78.4, v), 0)
    f.plate(0x898783, f.m, 27.52, 0, 7.1, 1.43)
    g.uv.splice(-8, 8, 3000, 0, 3011, 0, 3011, 5, 3000, 5)
  }
  box(white, 74.85, 125.26, 28.329, 7.36, 0.182, 7.87)
  box(0xd3d0c9, 74.85, 125.26, 28.425, 7.23, 0.021, 7.72)
  for (const sign of [-1, 1]) {
    const west = sign < 0
    const step = west ? 2.3 / 8 : 1.6 / 6,
      rise = west ? 0.15 : 0.145
    for (let j = 0; j < (west ? 8 : 6); j++) {
      const u = (west ? 71.3 : 78.4) + sign * (j + 0.5) * step
      const y = platform - (j + 0.5) * rise
      for (const v of [122.395, 128.125])
        box(0x817969, u, v, (y + 26.5) / 2 + 0.059, step + 0.003, y - 26.5 + 0.118, 0.206)
      box(0xaba79e, u, 125.26, (y + 26.48) / 2, step + 0.001, y - 26.48, 5.51)
      box(0xd4d0c5, u + 0.018 * sign, 125.26, y - 0.017, step + 0.045, 0.048, 5.58)
    }
  }
  for (const [u, v] of columns) {
    if (u < 72) box(0x857e74, 71.06, v, 27.43, 0.736, 1.997, 0.839)
    box(edge, u, v, 28.55, 0.74, 0.23, 0.74)
    drum(white, u, v, 28.74, 0.354, 0.16)
    drum(white, u, v, 30.37, 0.287, 3.22)
    if (near)
      for (let k = 0; k < 20; k++) {
        const a = (Math.PI * k) / 10
        g.cyl(
          0xf5f3ed,
          ...at(u + 0.279 * Math.cos(a), v + 0.279 * Math.sin(a), 30.39),
          0.018,
          3.105,
          0,
          0,
          5
        )
      }
    drum(edge, u, v, 31.96, 0.326, 0.08)
    drum(white, u, v, 32.04, 0.366, 0.091)
    box(white, u, v, 32.135, 0.78, 0.124, 0.78)
  }
  for (const v of [121.86, 128.68]) {
    box(white, 74.61, v, 32.31, 7.88, 0.241, 0.24)
    box(white, 74.61, v, 29.26, 6.85, 0.104, 0.184)
    box(edge, 74.61, v, 28.55, 6.8, 0.085, 0.141)
    box(white, 74.61, v, 28.865, 6.62, 0.092, 0.425)
    if (near)
      for (let j = 0; j < 41; j++) {
        const u = 71.48 + j * 0.156
        box(white, u, v, 28.887, 0.052, 0.703, 0.064)
        box(white, u, v, 29.116, 0.065, 0.126, 0.081)
      }
  }
  for (const u of [71.12, 78.1]) box(edge, u, 125.26, 32.258, 0.237, 0.176, 8.82)
  for (let j = -6; j <= 6; j++) {
    const v = 125.26 + j * 0.621
    box(white, 74.67, v, 32.493, 8.48, 0.303, 0.135)
    for (const s of [-1, 1]) {
      const u = 74.67 + s * 4.24
      box(white, u + s * 0.115, v, 32.56, 0.231, 0.17, 0.137)
      if (near) {
        box(white, u + s * 0.074, v, 32.447, 0.158, 0.071, 0.135)
        box(white, u + s * 0.21, v, 32.451, 0.07, 0.107, 0.134)
        g.oval(white, ...at(u + 0.21 * s, v, 32.392), 0.041, 0.057, 0.065, 0, -0.306)
      }
    }
  }
  if (near) for (const v of [121.37, 129.14]) box(dark, 74.93, v, 27.8, 0.364, 0.317, 0.038)
}
