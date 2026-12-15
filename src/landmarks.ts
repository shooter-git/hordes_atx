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
  } else if (k === 'frost') {
    base = 35
    // The broad podium gives way to clipped shoulders. The top of the
    // third tier also supports the existing observation deck.
    const tiers = [
      [35, h - 94, 34, 31, 7],
      [h - 94, h - 71, 33.5, 28, 7.5],
      [h - 71, h - 47, 33, 24, 13],
      [h - 47, h - 31, 21, 20, 7],
      [h - 31, h - 19, 17, 16, 5],
    ]
    for (const [lo, hi, w, d, cut] of tiers) {
      const shape: [number, number][] = [
        [-w + cut, d],
        [w - cut, d],
        [w, d - cut],
        [w, -d + cut],
        [w - cut, -d],
        [-w + cut, -d],
        [-w, -d + cut],
        [-w, d - cut],
      ]
      // The first shoulder projects beyond the mapped podium in places.
      if (lo === base) g.cap(shape, lo, 0x465867)
      g.cap(shape, hi, 0x6f8490)
      for (let side = 0; side < 8; side++) {
        const [x, z] = shape[side],
          [u, v] = shape[(side + 1) % 8]
        const length = Math.hypot(u - x, v - z)
        const angle = Math.atan2(z - v, u - x)
        const count = Math.max(2, Math.round(length / 4))
        const stories = Math.round((hi - lo) / 3.96)
        g.quad([x, lo, z], [u, lo, v], [u, hi, v], [x, hi, z], side % 2 ? 0x537993 : 0x2d587f)
        const start = -10000 + side * 27 + Math.round(lo)
        g.uv.splice(-8, 8, start, 0, start + count, 0, start + count, stories, start, stories)
        for (let i = 0; i < count; i++) {
          const t = i / count
          g.box(
            !i ? 0xcedde0 : 0x7695ab,
            x + (u - x) * t,
            (lo + hi) / 2,
            z + (v - z) * t,
            !i ? 1.08 : 0.32,
            hi - lo,
            !i ? 1.08 : 0.66,
            angle
          )
        }
        for (let j = 1; j <= stories; j++)
          g.box(
            j === stories ? 0xa5bdca : 0x46617b,
            (x + u) / 2,
            lo + ((hi - lo) * j) / stories - 0.2,
            (z + v) / 2,
            length,
            0.38,
            0.46,
            angle
          )
      }
    }
    // Paired fins make a translucent-looking, faceted crown in silhouette.
    g.box(0x64869b, 0, h - 15, 0, 13, 11, 13)
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2
      const point = (x: number, drop: number, z: number): V => [
        x * Math.cos(a) + z * Math.sin(a),
        h - drop,
        -x * Math.sin(a) + z * Math.cos(a),
      ]
      for (const side of [-1, 1]) {
        const foot = point(0.3 * side, 23, 17.25)
        const edge = point(side * 13, 23, 14)
        const shoulder = point(side * 9, 7, 10)
        const peak = point(side * 4.5, 0, 8)
        const tip = point(side * 0.3, 8, 11)
        g.quad(foot, edge, shoulder, tip, 0x639fb1)
        g.quad(tip, shoulder, peak, point(0, 8.4, 9), 0xabe2e7)
        const strip = (v: V, width: number, forward = 0.11): V => [
          v[0] + width * Math.cos(a) + forward * Math.sin(a),
          v[1],
          v[2] - width * Math.sin(a) + forward * Math.cos(a),
        ]
        for (const [p, q] of [
          [edge, shoulder],
          [shoulder, peak],
          [foot, tip],
          [tip, peak],
        ]) {
          g.quad(strip(p, -0.5), strip(p, 0.5), strip(q, 0.5), strip(q, -0.5), 0xe1f2ed)
          light.quad(
            strip(p, -0.28, 0.22),
            strip(p, 0.28, 0.22),
            strip(q, 0.28, 0.22),
            strip(q, -0.28, 0.22),
            0xbde4ff
          )
        }
      }
    }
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
