import { stateHouse } from './capitol'
import campus from './data/university.json'
import { mainTower, southHall } from './university'
import { windowBand, windowBox, roundWindows } from './windowGrid'
import { museum } from './civic'
import { Batch, type V } from './mesh'
import type { Building } from './world'
const metal = 0x566269,
  stone = 0xbab6a3
export function icon(
  b: Building,
  x: number,
  y: number,
  z: number,
  extras: Batch,
  lights: Batch,
  near = true
) {
  const h = b.h,
    k = b.landmark,
    g = new Batch(),
    light = new Batch()
  let base = h
  if (k === 'capitol') {
    base = stateHouse(b, g, light, near)
  } else if (k === 'ut') {
    base = 21
    mainTower(g, light, h)
    southHall(g)
  } else if (k === 'bullock') {
    base = h * 0.67
    museum(g, h, base)
  } else if (k === 'block185') {
    base = 23
    // Sail. Bowed panel strips narrow to the north-east as the terraces
    // pull back from the lake and the creek on the west.
    const strip = (j: number, t: number): V => {
      const f = j / 34
      return [
        -26 + 36 * f * f - 3.3 * Math.sin(Math.PI * t),
        base + (h - base) * f - 18 * (1 - t) * f ** 3,
        -38 + 13 * f ** 2.8 + (75 - 43 * f ** 1.28) * t,
      ]
    }
    const outline = (j: number): V[] => {
      const row = Array.from({ length: 19 }, (_, i) => strip(j, i / 18))
      row.push([29, row[18][1], row[18][2]], [29, row[18][1], row[10][2]], [29, row[0][1], row[0][2]])
      return row
    }
    for (let j = 0; j < 34; j++) {
      const row = outline(j),
        next = outline(j + 1)
      for (let i = 0; i < row.length; i++) {
        const m = (i + 1) % row.length
        const lerp = (a: V, b: V, t: number): V => [
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
          a[2] + (b[2] - a[2]) * t,
        ]
        const a = row[i],
          b = row[m],
          c = next[m],
          d = next[i]
        const u = lerp(a, d, i < 18 ? 0.965 : 0.87),
          v = lerp(b, c, i < 18 ? 0.965 : 0.87)
        const shade =
          i < 18
            ? [0xb6bdc0, 0xa9b2b6, 0x89949d, 0x7a8793, 0x8a9ba5, 0xb3c1ca][Math.floor(i / 3)]
            : 0x39627a
        g.quad(a, b, v, u, shade, 1, 1, 0.73)
        windowBand(
          g,
          i < 18 ? 1 : Math.max(2, Math.round(Math.hypot(a[0] - b[0], a[2] - b[2]) / 3)),
          j,
          i < 18 ? i + 270 : i * 28
        )
        g.quad(u, v, c, d, 0xb5cccf)
        if (i < 18) {
          // Folded silver sun fins follow the bowed outer shell.
          const e = lerp(a, b, 0.18),
            f = lerp(d, c, 0.18)
          e[0] -= 1.03
          f[0] -= 1.03
          g.quad(a, e, f, d, 0xf4f3eb)
          g.quad(e, lerp(a, b, 0.25), lerp(d, c, 0.25), f, 0x8294a0)
        }
      }
    }
    const top = outline(34)
    // The north edge falls with the sail. Keep the inset south terrace level.
    const ridge = (v: V): V => [
      14,
      h - 18 * Math.max(0, (top[10][2] - v[2]) / (top[10][2] - top[0][2])),
      v[2],
    ]
    for (let i = 0; i < 18; i++) {
      g.quad(top[i], top[i + 1], ridge(top[i + 1]), ridge(top[i]), metal)
    }
    g.quad(ridge(top[10]), ridge(top[18]), top[19], top[20], stone)
    g.quad(ridge(top[0]), ridge(top[10]), top[20], top[21], metal)
  } else if (k === 'independent' || k === 'waterline' || k === 'sixth' || k === 'austonian') {
    base = Math.min(40, h * 0.2)
    const independent = k === 'independent',
      water = k === 'waterline'
    const n = independent ? 7 : water ? 4 : 2
    for (let j = 0; j < n; j++) {
      const a = (h - base) / n,
        dx = independent ? [-3, -3, 2, 2, -2, 3, 1][j] : water ? [0, 2, 0, 0][j] : 0,
        w = water ? [67, 57, 49, 49][j] : j > 0 ? 37 : 42,
        d = water ? [42, 39, 35, 35][j] : 36
      const y0 = base + j * a
      const top = water && j === n - 1
      const crown = top ? 14 : 0
      const body = a - crown
      const first = g.pos.length / 3
      if (k === 'austonian') g.cyl(0x57788a, 0, y0 + a / 2, 0, 18, a, 0, 0, 28)
      else g.box(water ? 0x2f5069 : 0x4b7186, dx, y0 + body / 2, 0, w, body, d)
      const floors = Math.round(body / 3.7)
      const phase = (water ? 251 : independent ? 81 : 410) + j * 53
      if (k === 'austonian') roundWindows(g, first, 28, floors, phase)
      else windowBox(g, floors, phase)
      for (let i = 0; i < floors; i++) {
        const yy = y0 + (i * body) / floors
        if (k === 'austonian') g.cyl(stone, 0, yy, 0, 18.6, 0.44, 0, 0, 28)
        else if (!water || j < 2 || i % 2 === 0)
          g.box(water ? 0xcbdbdc : 0xe6ebeb, dx, yy, 0, w + 1.5, independent ? 0.73 : 0.44, d + 1.5)
      }
      if (independent) {
        for (const side of [-1, 1]) {
          for (let i = 0; i <= 8; i++) {
            const x = (i / 8 - 0.5) * w
            const color = i % 4 ? 0x86a2b4 : 0xe4e5e7
            g.box(color, dx + x, y0 + a / 2, (side * d) / 2, 0.8, a, 1.37)
            g.box(color, dx + (side * w) / 2, y0 + a / 2, (x * d) / w, 1.37, a, 0.8)
          }
        }
      }
      if (water) {
        if (top) {
          // A deep shadow line behind the pale piers of the upper gallery.
          g.box(0x172e40, dx, h - 7, 0, w - 9, 14, d - 9)
          windowBox(g, 2, 977)
          g.box(0xb2c6ce, dx, h - 14, 0, w + 1.6, 0.85, d + 1.6)
          g.box(0x593f36, dx, h - 1.34, 0, w + 3.5, 0.42, d + 3.5)
        }
        g.box(0xab7553, dx, y0 + 1, 0, w + 1.5, 1.3, d + 1.5)
        const rows = j < 2 ? 1 : 8
        const cell = body / rows
        for (const side of [-1, 1]) {
          for (let f = 0; f < rows; f++) {
            const yy = y0 + cell * (f + 0.5)
            const band = j < 2 ? 0.36 : 0.86
            for (let t = 0; t < 9; t++) {
              const u = (t + 0.53 + 0.41 * (f % 2)) / 9 - 0.5
              g.box(0xcbd9db, dx + u * w, yy, d * 0.5 * side, band, cell, 0.81)
              g.box(0xa3b7c0, dx + w * 0.5 * side, yy, u * d, 0.85, cell, band)
            }
          }
          if (top) {
            for (let i = -3; i <= 3; i++) {
              g.box(0xd2dbd8, dx + (i * w) / 6, h - 7, (side * d) / 2, 1, 14, 1.6)
              g.box(0xd2dbd8, dx + (side * w) / 2, h - 7, (i * d) / 6, 1.6, 14, 1)
            }
          }
        }
        if (top) g.box(0xbb8563, dx, h - 0.57, 0, w + 4.2, 1.14, d + 4.2)
      }
    }
  } else if (k === 'jail') {
    const w = 22
    for (let f = 3; f < h; f += 3.35) g.box(stone, 0, f, 0, w, 0.58, w)
  }
  const merge = (source: Batch, dest: Batch) => {
    if (!source.pos.length) return
    const start = dest.pos.length / 3,
      theta = k === 'ut' ? -campus.angle : -0.32
    for (let i = 0; i < source.pos.length; i += 3) {
      const a = source.pos[i],
        d = source.pos[i + 2]
      dest.pos.push(
        x + a * Math.cos(theta) + d * Math.sin(theta),
        y + source.pos[i + 1],
        z - a * Math.sin(theta) + d * Math.cos(theta)
      )
    }
    for (const val of source.rgb) dest.rgb.push(val)
    for (const val of source.uv) dest.uv.push(val)
    for (const idx of source.idx) dest.idx.push(idx + start)
  }
  merge(g, extras)
  merge(light, lights)
  return base
}
