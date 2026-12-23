import { stateHouse } from './capitol'
import campus from './data/university.json'
import { mainTower, southHall } from './university'
import { windowBand, windowBox } from './windowGrid'
import { museum } from './civic'
import { garageScreen, garageTop, independentTower } from './independent'
import { CityBatch } from './cityBatch'
import { raw } from './column'
import type { Batch, V } from './mesh'
import { atOnce } from './slices'
import type { Building } from './world'
const metal = 0x566269,
  stone = 0xbab6a3
export const icon = (...a: Parameters<typeof raising>) => atOnce(raising(...a))
/** Builds a landmark a part at a time and returns the height of its landing. */
export function* raising(
  b: Building,
  x: number,
  y: number,
  z: number,
  extras: Batch,
  lights: Batch,
  near = true
): Generator<void, number> {
  const h = b.h,
    k = b.landmark,
    g = new CityBatch(),
    light = new CityBatch()
  let base = h
  if (k === 'capitol') {
    base = yield* stateHouse(b, g, light, near)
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
            ? [0x86a3b4, 0x7c9bb0, 0x6d8ea6, 0x66889f, 0x7595a9, 0x8facbc][Math.floor(i / 3)]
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
          // Slim white blades stand off the bowed shell, three to a panel
          // up close, with a finer line at each floor.
          const blades = near ? 3 : 2
          for (let m = 0; m < blades; m++) {
            const t = m / blades,
              w = near ? 0.05 : 0.1
            const e = lerp(a, b, t + w),
              f = lerp(d, c, t + w)
            e[0] -= 0.45
            f[0] -= 0.45
            g.quad(lerp(a, b, t), e, f, lerp(d, c, t), 0xf7f7f2)
            g.quad(e, lerp(a, b, t + w * 2), lerp(d, c, t + w * 2), f, 0xd5dadb)
          }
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
  } else if (k === 'independent') {
    base = garageTop
    independentTower(g, h, near)
    garageScreen(extras, b, y, near)
  } else if (k === 'waterline') {
    base = Math.min(40, h * 0.2)
    const n = 4
    for (let j = 0; j < n; j++) {
      const a = (h - base) / n,
        dx = [0, 2, 0, 0][j],
        w = [67, 57, 49, 49][j],
        d = [42, 39, 35, 35][j]
      const y0 = base + j * a
      const top = j === n - 1
      const crown = top ? 14 : 0
      const body = a - crown
      g.box(0x2f5069, dx, y0 + body / 2, 0, w, body, d)
      const floors = Math.round(body / 3.7)
      const phase = 251 + j * 53
      windowBox(g, floors, phase)
      for (let i = 0; i < floors; i++) {
        const yy = y0 + (i * body) / floors
        if (j < 2 || i % 2 === 0) g.box(0xcbdbdc, dx, yy, 0, w + 1.5, 0.44, d + 1.5)
      }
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
  } else if (k === 'jail') {
    const w = 22
    for (let f = 3; f < h; f += 3.35) g.box(stone, 0, f, 0, w, 0.58, w)
  }
  // Turn it into place on the block.
  const theta = k === 'ut' ? -campus.angle : -0.32
  const cos = Math.cos(theta),
    sin = Math.sin(theta)
  for (const [source, dest] of [
    [g, extras],
    [light, lights],
  ]) {
    const start = dest.pos.length / 3
    const pos = raw(source.pos),
      rgb = raw(source.rgb),
      uv = raw(source.uv),
      idx = raw(source.idx)
    for (let i = 0; i < source.pos.length; i += 3) {
      if (i % 90000 === 0) yield
      const a = pos[i],
        d = pos[i + 2]
      dest.pos.push(x + a * cos + d * sin, y + pos[i + 1], z - a * sin + d * cos)
    }
    if (start * 3 === dest.pos.length) continue
    yield
    for (let i = 0; i < source.rgb.length; i++) dest.rgb.push(rgb[i])
    for (let i = 0; i < source.uv.length; i++) dest.uv.push(uv[i])
    for (let i = 0; i < source.idx.length; i++) dest.idx.push(idx[i] + start)
  }
  g.release()
  light.release()
  return base
}
