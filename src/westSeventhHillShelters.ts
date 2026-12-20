import { wall } from './frontage'
import type { Ground } from './lavacaDetails'
import type { Batch, V } from './mesh'
import { hillShelters } from './westSeventhHillPlan'

export function westSeventhHillShelters(g: Batch, ground: Ground, near: boolean) {
  for (const { top, back, points, at, posts } of hillShelters) {
    const p = (u: number, v: number, h: number): V => {
      const [x, z] = at(u, v)
      return [x, h, z]
    }
    const bays = near ? 10 : 1
    for (let j = 0; j < bays; j++) {
      const a = j / bays,
        b = (j + 1) / bays
      g.quad(p(0, a, top), p(0, b, top), p(1, b, top), p(1, a, top), j % 2 ? 0x4c547f : 0x505783)
      g.quad(
        p(1, a, top - 0.063),
        p(1, b, top - 0.063),
        p(0, b, top - 0.063),
        p(0, a, top - 0.063),
        0x353d58
      )
    }
    for (let j = 0; j < 4; j++) {
      const f = wall(g, points[j], points[(j + 1) % 4], top)
      f.box(0x384264, f.m, -0.067, 0, f.length, 0.135, 0.068)
      if (near) f.box(0x929ba9, f.m, -0.126, 0, f.length, 0.022, 0.086)
    }
    // Paired parking bays share a cantilever at their back. The 3D
    // crossmember under each seam matches the contact plate's underside.
    for (let i = 0; i < posts.length; i++) {
      const [x, z] = posts[i],
        y = ground(x, z)
      const t = 0.013 + (0.974 * i) / 5
      const f = wall(g, at(0, t), at(1, t), top)
      const axis = (back === 1 ? 0.88 : 0.12) * f.length
      f.box(0x676e77, axis, (y - top) / 2 - 0.1, 0, 0.187, top - y - 0.16, 0.202)
      f.box(0x5a6271, f.m, -0.17, 0, f.length, 0.188, 0.094)
      if (!near) continue
      f.box(0x8a9296, f.m, -0.264, 0, f.length, 0.032, 0.156)
      f.box(0x535d6a, axis, -0.192, 0, 0.273, 0.198, 0.248)
      const foot = wall(g, at(0, t), at(1, t), y)
      foot.box(0x989384, axis, 0.106, 0, 0.335, 0.19, 0.352)
      foot.box(0xd5aa46, axis, 0.458, 0, 0.202, 0.537, 0.216)
      foot.box(0x383a3a, axis, 0.637, 0, 0.209, 0.065, 0.222)
      for (const k of [-1, 1]) foot.box(0xf0d886, axis + k * 0.102, 0.473, 0, 0.008, 0.049, 0.15)
    }
    if (!near) continue
    const rear = back === 1 ? 0.88 : 0.12
    const girder = wall(g, at(rear, 0), at(rear, 1), top)
    girder.box(0x687585, girder.m, -0.176, 0, girder.length, 0.154, 0.128)
    // Narrow expansion seams and muted bay lines laid on the graded slab.
    for (let i = 0; i <= 10; i++) {
      const t = 0.01 + (0.98 * i) / 10
      if (i > 0 && i < 10) {
        const seam = wall(g, at(0, t), at(1, t), top)
        seam.box(0x414a70, seam.m, 0.003, 0, seam.length, 0.006, 0.024)
      }
      const surface = (s: number, d: number): V => {
        const [x, z] = at(s, t + d)
        return [x, ground(x, z) + 0.076, z]
      }
      for (let j = 0; j < 10; j++) {
        const a = 0.047 + 0.09 * j,
          b = a + 0.09
        g.quad(
          surface(a, -0.00135),
          surface(a, 0.00135),
          surface(b, 0.00135),
          surface(b, -0.00135),
          0xc6c0ac
        )
      }
    }
  }
}
