import type { Batch, V } from './mesh'
import { datum, domeProfile } from './capitolPlan'
const pink = 0xc58b74,
  bright = 0xe0ab90,
  light = 0xefc1a9,
  shadow = 0x856052,
  glass = 0x334046
// All profile ordinates use the lidar datum. Translate once at the mesh.
export function cupola(g: Batch, night: Batch, near: boolean) {
  const point = (angle: number, r: number, y: number): V => [
    (y > 122 ? 0.29 : 0.18) + r * Math.sin(angle),
    y - datum,
    (y > 122 ? 1.33 : 1.08) + r * Math.cos(angle),
  ]
  const shell = (profile: number[][], n = near ? 64 : 32) => {
    for (let j = 1; j < profile.length; j++) {
      const [a, h] = profile[j - 1],
        [b, k, c] = profile[j]
      for (let i = 0; i < n; i++) {
        const t = (Math.PI * 2 * i) / n,
          s = (Math.PI * 2 * (i + 1)) / n
        g.quad(point(t, a, h), point(s, a, h), point(s, b, k), point(t, b, k), c ?? pink, 1, 1, 0.84)
      }
    }
  }
  const drum = (r: number, lo: number, hi: number, c: number) =>
    g.cyl(
      c,
      lo > 122 ? 0.29 : 0.18,
      (lo + hi) / 2 - datum,
      lo > 122 ? 1.33 : 1.08,
      r,
      hi - lo,
      0,
      0,
      near ? 64 : 32
    )
  drum(13.91, 64, 89.26, pink)
  drum(11.07, 89.19, 97.34, pink)
  for (const [radius, base, top, n, thickness, width] of [
    [14.33, 73.25, 87.61, 32, 0.486, 1.41],
    [11.32, 90.79, 96.69, 24, 0.318, 1.26],
    [2.47, 112.11, 118.65, 12, 0.173, 0.81],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        t = a + Math.PI / n
      const h = top - base
      const shaft = radius + thickness * 0.25
      g.cyl(bright, ...point(a, shaft, base + h / 2), thickness, h, 0, 0, near ? 12 : 7)
      if (near)
        for (const [offset, w, r] of [
          [0.06, 1.46, 0.26],
          [0.39, 1.2, 0.254],
          [h - 0.44, 1.19, 0.18],
          [h - 0.208, 1.49, 0.259],
        ]) {
          g.cyl(
            offset > 1 ? light : bright,
            ...point(a, shaft, base + offset),
            thickness * w,
            r,
            0,
            0,
            12
          )
        }
      const recess = (c: number, y: number, w: number, height: number, delta: number, depth: number) =>
        g.box(c, ...point(t, radius - thickness * 0.75 + delta, y), w, height, depth, t)
      // The lower drum has an oculus above each recessed arch. The
      // shorter colonnade and lantern have only one opening per bay.
      const tall = base < 80
      const topOfGlass = base + h * (tall ? 0.592 : 0.713)
      const start = base + h * 0.119
      const mid = (start + topOfGlass) / 2
      const at = (u: number, y: number, d: number): V => {
        const p = point(t, radius - thickness * 0.75 + d, y)
        return [p[0] + Math.cos(t) * u, p[1], p[2] - Math.sin(t) * u]
      }
      const round = (center: number, r: number, color: number, d: number, full: boolean) => {
        const count = near ? 12 : 6
        const rim = (i: number) =>
          at(r * Math.cos((i * Math.PI) / count), center + r * Math.sin((i * Math.PI) / count), d)
        for (let j = 0; j < count; j++) {
          const a = rim(j),
            b = rim(j + 1)
          g.quad(a, b, at(width * 0.002, center, d), at(0, center, d), color)
          if (full)
            g.quad(rim(j + count), rim(j + count + 1), at(0, center, d), at(-0.002, center, d), color)
        }
      }
      recess(shadow, mid, width + 0.37, topOfGlass - start + 0.064, 0, 0.296)
      recess(glass, mid, width, topOfGlass - start, 0.135, 0.186)
      round(topOfGlass, width * 0.5, glass, 0.209, false)
      if (tall) round(base + h * 0.813, 0.578, 0x60443b, 0.201, true)
      if (near) {
        recess(0x87604f, mid, 0.07, topOfGlass - start, 0.25, 0.085)
        for (const k of [0.33, 0.67])
          recess(0x87604f, start + (topOfGlass - start) * k, width, 0.099, 0.25, 0.085)
      }
      if (i % 4 === 1)
        night.box(
          0xffd096,
          ...point(t, radius - thickness * 0.75 + 0.246, mid + 0.52),
          width * 0.87,
          h * 0.09,
          0.031,
          t
        )
    }
  }
  shell([
    [14.12, 65],
    [15.32, 67.1, shadow],
    [15.34, 68.26, bright],
    [14.37, 68.78, light],
    [14.33, 71.58, pink],
    [15.07, 71.66, bright],
    [15.08, 72.42, pink],
    [15.51, 72.61, shadow],
    [15.51, 73.38, light],
    [13.86, 73.38, shadow],
  ])
  shell([
    [13.86, 86.95],
    [14.94, 87.2, bright],
    [14.99, 87.86, shadow],
    [15.2, 88.08, bright],
    [15.2, 88.42, pink],
    [15.01, 88.54, light],
    [14.99, 89.22, pink],
    [14.08, 90.46, bright],
    [11.91, 90.52, light],
    [11.86, 90.93, pink],
    [11.04, 90.93, shadow],
  ])
  if (near)
    for (let i = 0; i < 96; i++) {
      const a = (i * Math.PI) / 48
      g.box(bright, ...point(a, 14.81, 89.27), 0.221, 0.824, 0.263, a)
      g.box(light, ...point(a, 14.98, 72.18), 0.392, 0.29, 0.661, a)
    }
  shell([
    [11.34, 96.2],
    [12.03, 96.67, bright],
    [12.11, 97.21, shadow],
    [11.92, 97.5, light],
    [10.65, 97.32, bright],
    [10.25, 99.56, pink],
    ...domeProfile.slice(4, 10),
  ])
  // Continuous tapered ribs follow the very same radial sections as
  // the painted metal. Side faces close the gap down to each shell panel.
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI) / 12
    for (let j = 4; j <= 9; j++) {
      const [r, y] = domeProfile[j - 1],
        [R, Y] = domeProfile[j]
      const side = 0.016
      const upper = (da: number, d: number) => point(a + da, R + d, Y + 0.031)
      const lower = (da: number, d: number) => point(a + da, r + d, y + 0.031)
      g.quad(lower(-side, 0.158), lower(side, 0.158), upper(side, 0.158), upper(-side, 0.158), bright)
      if (near)
        for (const s of [-side, side])
          g.quad(
            lower(s, -0.045),
            lower(s, 0.158),
            upper(s, 0.158),
            upper(s, -0.045),
            s > 0 ? pink : shadow
          )
    }
  }
  // Tall inset lights follow the curved dome panels.
  for (let i = 0; i < 24; i++) {
    const angle = ((i + 0.5) * Math.PI) / 12
    for (const [r, w, lo, hi, color] of [
      [0.22, 0.905, 99.58, 103.24, bright],
      [0.283, 0.646, 99.91, 102.87, glass],
    ]) {
      const p = (k: number): V => {
        const u = Math.sin((k * Math.PI) / 6)
        const y = (hi + lo) / 2 + (Math.cos((k * Math.PI) / 6) * (hi - lo)) / 2
        const radial = 10.25 - (y - 99.56) * 0.202
        return point(angle + (u * w) / radial, radial + r, y)
      }
      for (let j = 0; j < 6; j++) g.quad(p(j), p(j + 1), p(11 - j), p(12 - j), color)
    }
  }
  drum(2.19, 111.83, 118.83, 0x564138)
  shell([
    [3.8, 110.73],
    [4.18, 111.03, bright],
    [4.18, 111.45, shadow],
    [3.7, 111.67, light],
    [3.56, 112.2, pink],
    [2.51, 112.35, bright],
    [2.15, 112.35, shadow],
  ])
  shell(
    [
      [2.37, 118.37],
      [3.11, 118.6, bright],
      [3.12, 119.03, light],
      [2.62, 119.36, shadow],
      [2.19, 120.65, pink],
      [1.36, 121.47, bright],
      [1.34, 122.24, light],
      [0.68, 122.39, shadow],
    ],
    32
  )
  drum(0.946, 122.21, 123.49, shadow)
  // White draped figure, one arm raised with the star.
  const ivory = 0xf4e6d2
  drum(0.17, 126.66, 127.04, ivory)
  shell(
    [
      [0.91, 123.45],
      [0.81, 123.9, ivory],
      [0.58, 125.05, ivory],
      [0.39, 125.85, ivory],
      [0.542, 126.57, ivory],
      [0.166, 126.75, ivory],
    ],
    18
  )
  g.oval(ivory, 0.29, 127.25 - datum, 1.31, 0.32, 0.413, 0.31)
  g.oval(light, 0.27, 127.63 - datum, 1.26, 0.401, 0.126, 0.36)
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * i) / 6
    g.oval(ivory, ...point(a, 0.606, 124.66), 0.121, 1.13, 0.132, -0.214, a)
  }
  g.oval(ivory, -0.23, 126.01 - datum, 1.52, 0.174, 0.652, 0.162, -0.3, 0, -0.131)
  g.oval(ivory, 0.934, 127.15 - datum, 1.44, 0.144, 0.933, 0.139, 0.114, 0, -0.24)
  const y = 128.103 - datum
  const tip = (i: number): V => [
    1.18 + Math.sin((i * Math.PI) / 5) * (i % 2 ? 0.23 : 0.546),
    y + Math.cos((i * Math.PI) / 5) * (i % 2 ? 0.23 : 0.546),
    1.33,
  ]
  for (let i = 0; i < 10; i++)
    g.quad([1.18, y, 1.43], tip(i), tip(i + 1), [1.18, y, 1.23], i % 2 ? ivory : light)
}
