import { wall } from './frontage'
import type { Batch } from './mesh'
import { campusPoint, campusAngle, podium, perimeter, plate, slabs } from './mulvaPlan'
import { towerCrane, workFence } from './works'

type Grade = (x: number, z: number) => number
const stone = 0xc3b9a9,
  soot = 0x594f44,
  form = 0xa8967b,
  rail = 0xf5b52d
export function mulvaHall(grade: Grade, g: Batch, lights: Batch, near: boolean) {
  workFence(perimeter, grade, g, near)
  const box = (color: number, u: number, v: number, y: number, w: number, h: number, d: number) => {
    const [x, z] = campusPoint(u, v)
    g.box(color, x, y, z, w, h, d, -campusAngle)
  }
  // Exposed basement wall follows the fall toward University Avenue.
  for (let i = 0; i < podium.length; i++) {
    const f = wall(g, podium[i], podium[(i + 1) % podium.length], slabs[0])
    const n = Math.ceil(f.length / 3)
    for (let j = 0; j < n; j++) {
      const t = (f.length * (j + 0.5)) / n,
        [x, , z] = f.at(t, 0, 0)
      const h = Math.max(0.22, slabs[0] - grade(x, z) + 0.7)
      f.plate(j % 3 === 0 ? 0x968d82 : 0xa69c8c, t, -h / 2, 0, f.length / n, h)
    }
  }
  g.cap(podium, slabs[0], 0x928a80)
  // Exposed lift core, with a shuttered head rising above the last pour.
  const top = slabs.at(-1)!
  box(0x958d81, 59, 78, (slabs[0] + top + 3) / 2, 12, top + 3 - slabs[0], 16)
  box(soot, 59, 78, top + 3.05, 10, 0.14, 14)
  box(0x746c62, 34, 101, 59.4, 7, 36, 13)
  for (let k = 1; k < slabs.length; k++) {
    const p = plate(k),
      y = slabs[k],
      h = y - slabs[k - 1],
      edge = k === 3 || k === 7 || k === slabs.length - 1
    g.cap(p, y, edge ? 0xb1a799 : 0x857c71)
    // The underside remains visible between floors even from a steep street view.
    const first = g.idx.length
    g.cap(p, y - 0.34, 0x786f63)
    for (let i = first; i < g.idx.length; i += 3) {
      const a = g.idx[i]
      g.idx[i] = g.idx[i + 2]
      g.idx[i + 2] = a
    }
    for (let i = 0; i < p.length; i++) {
      const f = wall(g, p[i], p[(i + 1) % p.length], y)
      const n = Math.max(1, Math.round(f.length / 8.65)),
        w = f.length / n
      f.plate(stone, f.m, -0.17, 0, f.length, 0.34)
      for (let j = 0; j < n; j++) {
        const x = (j + 0.5) * w,
          heavy = k < 5,
          thick = heavy ? 0.82 : 0.63
        const glass = k < 5 || (k < 8 && (i * 3 + j * 2 + k) % 5 !== 0)
        f.box(stone, j * w + 0.43, -h * 0.5, -0.55, thick, h, thick)
        if (glass) {
          const tint = [0x345567, 0x425f6b, 0x526e77, 0x27454f, 0x3f6273][(i + 2 * j + 3 * k) % 5]
          f.plate(tint, x, -(h + 0.34) * 0.5, -0.27, w, h - 0.34)
          if (near) {
            f.box(0xe0d5bb, x, -0.57, -0.14, w, 0.39, 0.32)
            f.box(0x393d3c, x, -1.36, -0.175, w, 0.084, 0.27)
            for (let l = 1; l < 5; l++)
              f.box(0x646a68, j * w + (l * w) / 5, -(h + 0.34) * 0.5, -0.16, 0.094, h - 0.34, 0.22)
          }
        } else if (near) {
          for (const dy of [0.5, 1.04]) f.plate(k > 12 ? 0x295b98 : rail, x, dy - h, 0.01, w, 0.084)
          for (const a of [0.29, 0.68]) f.box(soot, (j + a) * w, 0.55 - h, -0.04, 0.067, 1.1, 0.067)
          if ((k * 3 + j + i) % 7 === 0) f.plate(0xffdb96, x, -0.65, -1.14, 1.18, 0.097, lights)
        }
      }
      if (edge && near) {
        f.box(k > 8 ? 0x245d98 : rail, f.m, 0.51, 0.025, f.length, 0.68, 0.054)
        for (let j = 0; j < f.length; j += 3.4) f.box(soot, j, 0.47, 0, 0.07, 1.08, 0.07)
      }
    }
  }
  if (near) {
    // Stacked plywood and bundled shoring sit on the west classroom roof.
    for (const [u, v, n] of [
      [23, 73, 5],
      [29, 70, 4],
      [19, 92, 7],
      [35, 87, 3],
      [37, 108, 6],
    ]) {
      for (let k = 0; k < n; k++)
        box(k % 2 ? form : 0xcc8a40, u, v, slabs[7] + 0.11 + 0.22 * k, 4.3, 0.21, 1.92)
      for (const side of [-1, 1])
        box(soot, u + side * 1.44, v, slabs[7] + 0.11 * n, 0.086, n * 0.22 + 0.05, 1.98)
    }
    // Staging yard at the north end of the former garage.
    for (const u of [16, 20, 42]) {
      const [x, z] = campusPoint(u, 45),
        y = grade(x, z)
      box(soot, u, 45, y - 0.25, 3, 1, 12)
      box(u === 16 ? 0xbc592d : 0x66767a, u, 45, y + 1.61, 2.54, 2.72, 11.7)
      for (const side of [-1, 1])
        for (let t = 0; t < 23; t++)
          box(0x8d8270, u + side * 1.27, 39.6 + t * 0.49, y + 1.6, 0.06, 2.45, 0.13)
    }
  }
  // Crane bases rest on the foundation. Neither mast overlaps the high-rise.
  towerCrane(g, lights, ...campusPoint(37, 76), slabs[0] - 1.75, 109, 0.36, near)
  towerCrane(g, lights, ...campusPoint(78, 100), slabs[0] - 1.75, 97, -1.24, near)
}
