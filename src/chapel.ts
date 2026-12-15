import type { Batch, V } from './mesh'
import { wall } from './frontage'
import { campusPoint, campusAngle } from './mulvaPlan'
import { chapelWalls, equipment } from './chapelPlan'

const brass = 0xad8459,
  frame = 0x463a34,
  stone = 0xb6a492,
  plaster = 0xe4c397,
  ivory = 0xeee7d6,
  metal = 0x827e72,
  glass = 0x2b4044,
  silver = 0xbbc3b9

export function chapel(g: Batch, grade: (x: number, z: number) => number, near: boolean) {
  const at = (u: number, v: number, y: number): V => {
    const [x, z] = campusPoint(u, v)
    return [x, y, z]
  }
  const box = (color: number, u: number, v: number, y: number, w: number, h: number, d: number) =>
    g.box(color, ...at(u, v, y), w, h, d, -campusAngle)
  for (let i = 0; i < chapelWalls.length; i++) {
    const f = wall(g, chapelWalls[i], chapelWalls[(i + 1) % chapelWalls.length], 0)
    const { m, length: L, plate, box: part } = f
    const wallColor = i === 3 ? ivory : stone
    part(wallColor, m, 41.01, -0.17, L, 6.4, 0.34)
    part(i === 3 ? ivory : plaster, m, 46.37, -0.17, L, 4.48, 0.34)
    const inset = i === 4 ? 4.42 : 0
    if (i !== 3 && i !== 2) part(frame, m + inset * 0.5, 44.19, 0.04, L - inset, 0.21, 0.14)
    if (i === 4) plate(ivory, 2.21, 43.94, 0.02, 4.42, 8.94)
    if (!near) continue
    const window = (t: number, y: number, w: number, h: number) => {
      plate(frame, t, y, 0.021, w + 0.14, h + 0.14)
      plate(glass, t, y, 0.035, w, h)
      plate(0x48616a, t, y + h * 0.19, 0.042, w - 0.054, h * 0.55)
      part(ivory, t, y - h / 2 - 0.06, 0.07, w + 0.19, 0.13, 0.195)
    }
    const glazing = (t: number, n: number, w: number, entry: boolean) => {
      const [x, , z] = f.at(t, 0, 0.12)
      const y = grade(x, z) + (entry ? 0 : 0.67),
        h = 47.98 - y
      plate(glass, t, y + h / 2, 0.065, w, h + 0.05)
      for (let j = 0; j < n; j++) {
        const a = t + ((j + 0.5 - n / 2) * w) / n
        for (let k = 0; k < 3; k++)
          plate(
            !entry && k === 0 ? 0x778589 : [0x374e52, 0x293f44, 0x495f60][(j + 2 * k) % 3],
            a,
            y + ((k + 0.5) * h) / 3,
            0.082,
            w / n - 0.03,
            h / 3 - 0.03
          )
      }
      for (let j = 0; j <= n; j++)
        part(silver, t - w / 2 + (j * w) / n, y + h / 2, 0.122, 0.058, h, 0.078)
      for (let j = 0; j <= 3; j++) part(silver, t, y + (j * h) / 3, 0.122, w, 0.053, 0.08)
      if (entry) {
        for (const s of [-1, 1]) {
          part(silver, t + s * 0.55, y + 1.17, 0.16, 1.09, 2.34, 0.065)
          plate(0x1b2a2b, t + s * 0.55, y + 1.2, 0.198, 0.962, 2.1)
          part(brass, t + s * 0.14, y + 1.1, 0.221, 0.048, 0.44, 0.054)
        }
      }
    }
    // Wall order proceeds around the south and east faces to the
    // recessed doorway, white return, 21st Street and west face.
    if (i === 2) {
      glazing(m, 4, 4.55, true)
      continue
    }
    if (i === 3) {
      for (let j = 0; j < 3; j++) {
        window(2 + j * 2.46, 46.43, 0.72, 1.96)
        window(2 + j * 2.46, 42.94, 0.39, 0.42)
      }
      for (const y of [42.4, 44.9, 47.53]) plate(0xbdb3a4, m, y, 0.012, L, 0.02)
      for (const t of [3.23, 5.69]) plate(0xbdb3a4, t, 44, 0.012, 0.02, 8.6)
      continue
    }
    if (i === 4) {
      glazing(2.14, 3, 3.47, false)
      part(frame, 4.57, 43.7, 0.13, 0.151, 7.79, 0.15)
      part(frame, 4.57, 47.91, 0.51, 0.151, 1.13, 0.15, 0.83)
    }
    const start = i === 4 ? 5.6 : i === 1 ? 1 : 0
    const count = i === 4 ? 7 : i === 1 ? 6 : i === 0 ? 8 : 9
    const step = (L - start) / count
    for (let j = 0; j < count; j++) {
      const t = start + (j + 0.5) * step
      if (i === 0 || (i === 1 && j < 3)) {
        part(ivory, t, 43.68, 0.095, 0.33, 9.49, 0.22)
        if (i === 0 && j !== 3 && j !== 4) window(t + 0.5, 44, 0.38, 5.49)
        continue
      }
      window(t, 46.16, 0.91, 1.95)
      if (i === 4 && j === 6) continue
      window(t, 41.69, i === 4 ? 2.14 : 1.75, 2.14)
      part(silver, t, 41.69, 0.086, 0.055, 2.13, 0.12)
      if (i === 4) {
        plate(0xb07a59, t, 43.49, 0.063, 2.15, 1.13)
        for (const offset of [-0.505, 0.505]) {
          plate(0xd6a882, t + offset, 43.49, 0.076, 0.946, 0.964)
          for (let a = 0; a < 4; a++) {
            const angle = Math.PI * 0.5 * a + (j % 2 ? 0 : 0.785)
            const u = t + offset + Math.sin(angle) * 0.231,
              y = 43.49 + Math.cos(angle) * 0.231
            part(0x995c44, u, y, 0.091, 0.172, 0.232, 0.046, 0, angle)
            part(0xe3bd9b, u, y, 0.12, 0.084, 0.171, 0.034, 0, angle)
          }
        }
      }
    }
    // Horizontal courses and dark mortar at the stone plinth.
    for (let j = 0; j < 14; j++)
      plate(0x94816f, m + inset * 0.5, 40.2 + j * 0.279, 0.009, L - inset, 0.016)
    part(frame, L - 0.12, 44.4, 0.1, 0.121, 8.31, 0.121)
  }
  // Hipped perimeter, standing seams, central flat roof and east-west chapel ridge.
  const x0 = 53.15,
    x1 = 94.22,
    l = 57.35,
    r = 90.02,
    n = 10.88,
    s = 55.48,
    y = 48.75,
    h = 50.766
  box(ivory, 73.685, 33.18, 48.58, 41.07, 0.34, 44.6)
  box(frame, 73.685, 33.18, 48.72, 41.17, 0.092, 44.69)
  const roof = (a: V, b: V, c: V, d: V, ribs: number, color = metal) => {
    g.quad(a, b, c, d, color)
    if (!near) return
    const delta = (p: V, q: V, t: number): V => [
      p[0] + (q[0] - p[0]) * t,
      p[1] + (q[1] - p[1]) * t + 0.029,
      p[2] + (q[2] - p[2]) * t,
    ]
    for (let i = 0; i < ribs; i++) {
      const u = (i + 0.45) / ribs,
        v = (i + 0.53) / ribs
      g.quad(delta(a, d, u), delta(b, c, u), delta(b, c, v), delta(a, d, v), 0x534c47)
    }
  }
  roof(at(x0, n, y), at(l, 15.08, h), at(r, 15.08, h), at(x1, n, y), 79)
  for (const [a, b] of [
    [x0, l],
    [x1, r],
  ]) {
    roof(at(a, n, y), at(b, 15.08, h), at(b, 51.28, h), at(a, s, y), 83)
    g.quad(at(b, 15.08, h), at(b, 15.08, 48.2), at(b, 51.28, 48.2), at(b, 51.28, h), frame)
    g.quad(at(b, 36.25, 48.7), at(b, 45.75, 53.55), at(b, 55.48, 48.7), at(b, 45.75, 48.7), plaster)
    g.quad(at(a, s, y), at(b, 51.28, h), at(b, s, y), at(a, s, y), metal)
  }
  g.quad(at(l, 15.08, h), at(r, 15.08, h), at(r, 15.08, 48.3), at(l, 15.08, 48.3), frame)
  g.quad(at(l, 15.08, 49.27), at(l, 31, 48.97), at(r, 31, 48.97), at(r, 15.08, 49.27), 0xa6a39c)
  roof(at(l, 36.25, 48.83), at(l, 45.75, 53.55), at(r, 45.75, 53.55), at(r, 36.25, 48.83), 70)
  roof(at(r, s, y), at(r, 45.75, 53.55), at(l, 45.75, 53.55), at(l, s, y), 70)
  box(silver, 73.685, 45.75, 53.57, r - l, 0.091, 0.23)
  for (const v of [24, 31])
    roof(at(67.8, v, 49.55), at(67.8, 27.5, 50.7), at(80.6, 27.5, 50.7), at(80.6, v, 49.55), 12, 0x678593)
  box(frame, 74.2, 27.5, 49.2, 12.8, 0.7, 7)
  if (near) {
    for (const [u, v, w, d, top] of equipment) {
      box(0x797e79, u, v, (48.55 + top) / 2, w, top - 48.55, d)
      box(silver, u, v, top - 0.06, w + 0.1, 0.12, d + 0.1)
      g.cyl(frame, ...at(u, v, top + 0.014), 0.82, 0.028, 0, 0, 14)
    }
    box(0xfff3d5, 90.94, 16.06, 48.394, 6.1, 0.18, 10.2)
    for (const v of [12.26, 20.87]) box(ivory, 90.84, v, 48.18, 6.32, 0.34, 0.278)
    for (let j = 0; j < 10; j++) box(frame, 93.42, 11.48 + j, 48.29, 1.58, 0.139, 0.071)
    // Saw-cut concrete from curb to doors. The eastern curb is tapered.
    const apron = (u: number, v: number): V => {
      const [x, z] = campusPoint(u, v)
      return [x, grade(x, z) + 0.111, z]
    }
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 10; j++) {
        const u = 85.2 + i * 1.39,
          v = 6.88 + j * 1.6
        if ((u < 87.9 && j > 3) || (u < 92.6 && j > 8)) continue
        g.quad(
          apron(u, v),
          apron(u, v + 1.58),
          apron(u + 1.37, v + 1.58),
          apron(u + 1.37, v),
          (i + 3 * j) % 4 ? 0xc2b6a6 : 0xbcb2a2
        )
      }
    for (let j = 0; j < 56; j++) box(frame, 53.44 + j * 0.72, 11.52, 48.34, 0.068, 0.146, 1.31)
  }
  const u = 74.56,
    v = 45.73
  box(plaster, u, v, 54.09, 2.7, 2.78, 2.7)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) box(0x987f66, u + a * 1.28, v + b * 1.28, 54.2, 0.16, 2.44, 0.16)
  for (const a of [-1, 1]) {
    const apex = at(u, v, 56.55)
    g.quad(
      at(u + a * 1.55, v - 1.55, 55.45),
      apex,
      at(u + a * 1.55, v + 1.55, 55.45),
      at(u + a * 1.55, v, 55.45),
      ivory
    )
    g.quad(
      at(u - 1.55, v + a * 1.55, 55.45),
      apex,
      at(u + 1.55, v + a * 1.55, 55.45),
      at(u, v + a * 1.55, 55.45),
      ivory
    )
  }
  box(silver, u, v, 57.57, 0.098, 2.16, 0.098)
  box(silver, u, v, 58.31, 1.1, 0.09, 0.09)
}
