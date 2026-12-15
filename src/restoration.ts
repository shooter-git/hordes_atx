import { Batch } from './mesh'
import { shaftCenter } from './universityPlan'
import plan from './data/university.json'

// Late 2026, based on the university's September and October project reports.
// Keep the temporary work separate from the permanent masonry for comparisons.
export function restoration(x: number, y: number, z: number) {
  const g = new Batch()
  const [cx, cz] = shaftCenter
  const zinc = 0x777876,
    rail = 0xa6a7a1,
    plank = 0x999991
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a)
    const part = (
      tint: number,
      u: number,
      h: number,
      v: number,
      w: number,
      t: number,
      d: number,
      tilt = 0
    ) => g.box(tint, cx + c * u + s * v, h, cz + c * v - s * u, w, t, d, a, 0, tilt)
    for (const [bottom, top, rx, rz, levels] of [
      [23.4, 72.28, 11.47, 10.34, 16],
      [72.28, 81.17, 9.84, 8.99, 1],
      [81.17, 93.1, 8.06, 7.69, 4],
    ]) {
      const width = side % 2 ? rz : rx,
        depth = side % 2 ? rx : rz
      const lift = (top - bottom) / levels,
        bay = width / 4
      // Leave the center of the clock level clear on all four elevations.
      for (let i = -4; i < 4; i++) {
        if (levels === 1 && Math.abs(i) < 2) continue
        part(zinc, i * bay, (top + bottom) / 2, depth, 0.082, top - bottom, 0.082)
      }
      for (let i = 0; i <= levels; i++) {
        const h = bottom + lift * i
        part(plank, 0, h, depth - 0.43, 2 * width, 0.117, 1.01)
        part(rail, 0, h + 0.073, depth, 2 * width, 0.052, 0.088)
        if (i === levels) continue
        if (levels > 1) part(rail, 0, h + 0.93, depth, 2 * width, 0.051, 0.053)
        if (levels === 1) continue
        for (const sign of [-1, 1]) {
          const u = sign * 3.5 * bay
          part(
            zinc,
            u,
            h + lift / 2,
            depth + 0.04,
            Math.hypot(bay, lift),
            0.066,
            0.068,
            sign * (i % 2 ? 1 : -1) * Math.atan2(lift, bay)
          )
        }
      }
    }
  }

  // A simplified, original elevation printed on seven tensioned panels.
  // The brick and stone shapes line up with the hidden windows underneath.
  const sheet = (u: number, h: number, w: number, t: number, color: number, offset = 0) => {
    const v = 28.68 + offset
    g.quad(
      [u - w / 2, h - t / 2, v],
      [u + w / 2, h - t / 2, v],
      [u + w / 2, h + t / 2, v],
      [u - w / 2, h + t / 2, v],
      color,
      1,
      1,
      0.88
    )
  }
  for (let i = -3; i <= 3; i++) {
    const u = -0.41 + i * 5.68
    sheet(u, 16.94, 5.68, 14.99, i % 2 ? 0xd8c8af : 0xdccbb0)
    for (const h of [13.72, 21.28]) {
      const t = h > 18 ? 3.3 : 5.48
      if (h > 18) sheet(u, h, 5.64, 4.87, 0xc59879, 0.018)
      sheet(u, h, 3.03, t + 0.47, 0xe7d5bb, 0.032)
      sheet(u, h, 2.38, t, 0x766c5e, 0.052)
      sheet(u, h - 0.1, 2.11, t - 0.3, 0x525651, 0.068)
      sheet(u, h, 0.097, t, 0x9b8a78, 0.085)
      for (const k of [-1, 1]) sheet(u, h + k * t * 0.19, 2.36, 0.093, 0x9b8a78, 0.087)
      sheet(u, h + t / 2 + 0.39, 3.25, 0.36, 0xe1cdb1, 0.051)
      sheet(u, h - t / 2 - 0.27, 3.45, 0.34, 0x9f907e, 0.059)
    }
    for (const h of [9.95, 18.29, 24.15]) sheet(u, h, 5.68, 0.34, 0xa59683, 0.096)
    g.box(zinc, u - 2.839, 16.94, 28.74, 0.056, 15.04, 0.09)
  }
  for (const sign of [-1, 1]) g.box(zinc, -0.41 + sign * 19.88, 16.94, 28.28, 0.105, 15.1, 1.05)
  for (const h of [9.45, 24.44]) g.box(rail, -0.41, h, 28.26, 39.88, 0.103, 1.02)
  const works = g.mesh()
  works.position.set(x, y, z)
  works.rotation.y = -plan.angle
  return works
}
