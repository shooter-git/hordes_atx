import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { wall, type Face } from './frontage'
import { windows, face, shelf, type Ground } from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { lettering } from './rioLetters'
import {
  align,
  bay,
  boardman,
  bungalow,
  borders,
  duplex,
  flat,
  groundPoint,
  isNinthSouth,
  moore,
  plans,
  posts,
  ring,
  stageY,
  stages,
  type Rect,
  type Roof,
} from './ninthSouthPlan'
import { inAvenue } from './avenuePlan'

const iron = 0x353b3b,
  frost = 0xd4d3c8,
  ash = 0x918677,
  cedar = 0x6e4b37,
  warm = 0xffda91,
  shadow = 0x494841
export function ninthSouth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const id = b.id
  if (!isNinthSouth(id)) return
  const { floor, wing, trim, finish, tin, roofs, porches, stacks, skew } = plans[id]
  const grand = id === moore,
    webb = id === boardman,
    small = id === flat,
    craft = id === bungalow,
    twin = id === duplex
  const start = g.uv.length
  const point = (u: number, v: number) => groundPoint(id, u, v)
  const at = (u: number, v: number, y: number): V => {
    const [x, z] = point(u, v)
    return [x, y, z]
  }
  const local = (u: number, v: number, U: number, V: number) => wall(g, point(u, v), point(U, V), 0)
  const box = (c: number, u: number, v: number, y: number, w: number, d: number, h: number) =>
    g.box(c, ...at(u, v, y), w, h, d, -0.306 - skew)
  const tri = (a: V, b: V, c: V, col: number) => {
    const i = g.pos.length / 3
    g.vertex(...a, col)
    g.vertex(...b, col)
    g.vertex(...c, col)
    g.idx.push(i, i + 1, i + 2)
  }
  function slab(r: Rect, y: number, h: number, c: number) {
    const [w, n, e, s] = r
    box(c, (w + e) / 2, (n + s) / 2, y - h / 2, e - w, s - n, h)
  }
  // The planar survey records the eaves rather than the foundation.
  // Restore the soil from the outer cut to each wall. Split on the 2 m
  // terrain grid to retain the eastward fall across the two Nueces sites.
  function skirt() {
    const uv = b.p.map((p) => inAvenue(...p)),
      xs = uv.map((p) => p[0]),
      zs = uv.map((p) => p[1])
    const min = Math.min(...xs) - 0.04,
      max = Math.max(...xs) + 0.04,
      n = Math.min(...zs) - 0.04,
      s = Math.max(...zs) + 0.04
    const next = (x: number, t: number) => Math.min(t, 2 * (Math.floor(x / 2) + 1))
    function corner(u: number, v: number): V {
      const [x, z] = point(...align(id, u, v, true))
      return [x, ground(x, z) - 0.004, z]
    }
    for (let u = min; u < max; u = next(u, max))
      for (let v = n; v < s; v = next(v, s)) {
        const U = next(u, max),
          V = next(v, s)
        const inside = wing.some(([[w, N, e, S]]) =>
          [
            [u, v],
            [U, v],
            [u, V],
            [U, V],
          ].every(([a, b]) => {
            const [x, z] = align(id, a, b, true)
            return x > w && x < e && z > N && z < S
          })
        )
        if (!inside) g.quad(corner(u, v), corner(u, V), corner(U, V), corner(U, v), 0x806d47)
      }
  }
  function roof([rect, high, y, h]: Roof, index: number) {
    const base = ring(id, rect).map(([x, z]): V => [x, y, z])
    const cap = ring(id, high).map(([x, z]): V => [x, h, z])
    const cover = craft && index === 0 ? 0xa7a79c : tin
    if (high[2] > high[0] && high[3] > high[1]) g.quad(cap[0], cap[1], cap[2], cap[3], cover)
    const under = base.map(([x, y, z]): V => [x, y - 0.19, z])
    g.quad(under[0], under[3], under[2], under[1], ash)
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      const A = base[i],
        B = base[j],
        C = cap[j],
        D = cap[i]
      const f = wall(g, [A[0], A[2]], [B[0], B[2]], 0)
      const rise = h - y
      const L = f.length,
        ridge = Math.hypot(C[2] - D[2], C[0] - D[0])
      const t = ((D[0] - A[0]) * (B[0] - A[0]) + (D[2] - A[2]) * (B[2] - A[2])) / L
      const depth = Math.abs(((D[0] - A[0]) * (B[2] - A[2]) - (D[2] - A[2]) * (B[0] - A[0])) / L)
      const end = depth < 0.001
      tri(A, B, C, end ? finish : cover)
      if (ridge > 0.001) tri(A, C, D, end ? finish : cover)
      f.plate(trim, f.m, y - 0.093, 0, L, 0.19)
      f.plate(shadow, f.m, y - 0.029, 0.019, L + 0.045, 0.052)
      if (end && ridge < 0.001) {
        const front = i === 1
        if (near)
          for (let k = 0.124; k < rise - 0.05; k += 0.132) {
            const x = (t * k) / rise,
              X = L + ((t - L) * k) / rise
            f.plate(ash, (x + X) / 2, y + k, 0.004, X - x, 0.015)
          }
        for (const x of [0, L]) {
          const p = f.at(x, y, 0.066),
            q = f.at(t, h, 0.066)
          f.box(
            trim,
            (x + t) / 2,
            y + rise / 2,
            0.102,
            Math.hypot(x - t, rise) + 0.079,
            0.155,
            0.188,
            0,
            Math.atan(rise / (t - x))
          )
          if (near) g.quad(p, q, f.at(t, h + 0.029, 0.193), f.at(x, y + 0.029, 0.193), tin)
        }
        if (rise > 1.23 && !(front && twin)) {
          f.plate(trim, t, y + 0.556, 0.028, 0.804, 0.61)
          f.plate(iron, t, y + 0.556, 0.039, 0.699, 0.496)
          if (near)
            for (let j = 0; j < 6; j++) f.plate(ash, t, y + 0.365 + j * 0.077, 0.052, 0.667, 0.029)
        }
        if (front && near && (craft || twin)) {
          for (const x of [t - 0.73, t, t + 0.73]) f.box(trim, x, h - 0.553, 0.177, 0.091, 0.157, 0.404)
        }
      }
      if (!near || end) continue
      if (webb || grand || small) {
        for (let u = 0.18; u < L - 0.084; u += 0.49) {
          const k = u < t ? u / t : u > t + ridge ? (L - u) / (L - t - ridge) : 1
          const Y = y + 0.014 + rise * k
          g.quad(
            f.at(u, y + 0.014, 0),
            f.at(u + 0.021, y + 0.014, 0),
            f.at(u + 0.021, Y, -k * depth),
            f.at(u, Y, -k * depth),
            0x747775
          )
        }
      } else if (rise > 1.13) {
        for (let x = 0.31; x < L - 0.19; x += 0.626)
          f.box(frost, x, y - 0.242, -0.152, 0.084, 0.118, 0.34)
      }
    }
  }
  // Double-hung windows with painted stops and a shadow line over the sill.
  function sash(f: Face, t: number, y: number, w = 1.014, h = 1.72, leaves = 1, shutter = false) {
    const center = y + h / 2,
      band = w / leaves
    f.plate(shadow, t, center, 0.018, w + 0.18, h + 0.213)
    f.plate(trim, t, center, 0.028, w + 0.134, h + 0.15)
    windows(f, 0x33444a, t, w, y, y + h, 0.042, leaves, 1, Math.round((t + 22) * 97))
    for (let i = 1; i < leaves; i++) f.plate(trim, t - w / 2 + band * i, center, 0.054, 0.083, h)
    f.plate(trim, t, center, 0.058, w, 0.058)
    if (shutter)
      for (const k of [-1, 1]) {
        const x = t + k * (w / 2 + 0.284)
        f.plate(0x394639, x, center, 0.043, 0.372, h + 0.04)
        if (near) for (let j = 0.071; j < h; j += 0.095) f.plate(0x526354, x, y + j, 0.061, 0.326, 0.021)
      }
    if (!near) return
    for (const side of [-1, 1])
      f.box(trim, t + side * (w / 2 + 0.048), center, 0.076, 0.091, h + 0.142, 0.091)
    shelf(f, trim, t, w + 0.284, y - 0.098, 0.111, 0.168, ash)
    shelf(f, trim, t, w + 0.208, y + h + 0.041, 0.1, 0.138, ash)
    for (let j = 0; j < leaves; j++) {
      const x = t - w / 2 + band * (j + 0.5)
      if (webb) {
        f.plate(frost, x, center, 0.072, 0.023, h)
        for (const s of [-1, 1]) f.plate(frost, x, center + s * h * 0.25, 0.072, band, 0.024)
      } else if (twin || craft || small) {
        for (const s of [-1, 1]) f.plate(frost, x + (s * band) / 6, y + h * 0.75, 0.068, 0.027, h * 0.5)
      }
      f.plate(0x8d9a98, x + band * 0.07, y + h * 0.935, 0.05, band * 0.79, 0.061)
    }
    if (webb) {
      const Y = y + h + 0.143
      tri(f.at(t - w * 0.645, Y, 0.117), f.at(t + w * 0.645, Y, 0.117), f.at(t, Y + 0.131, 0.117), trim)
    }
  }
  function door(f: Face, t: number, y: number, label = '', glazed = true) {
    const w = grand ? 1.092 : small ? 0.794 : 0.94
    const dark = webb ? 0x86422f : grand ? 0x73402b : small ? 0x295566 : 0x4b4138
    const fan = grand || webb
    f.plate(shadow, t, y + 1.114, 0.033, w + 0.296, 2.263)
    f.plate(trim, t, y + 1.127, 0.044, w + 0.22, 2.265)
    f.plate(dark, t, y + 1.058, 0.058, w, 2.116)
    if (glazed) windows(f, 0x304249, t, w - 0.195, y + 0.914, y + 1.987, 0.063, 1, 1, 86)
    if (fan) {
      f.plate(trim, t, y + 2.43, 0.056, w + 0.208, 0.449)
      windows(f, 0x3b4950, t, w - 0.018, y + 2.267, y + 2.579, 0.061, 1, 1, 35)
    }
    if (near) {
      for (const k of [-1, 1]) {
        f.box(trim, t + k * (w * 0.5 + 0.061), y + 1.121, 0.086, 0.113, 2.242, 0.092)
        f.plate(0x312522, t + k * w * 0.19, y + 0.47, 0.081, w * 0.318, 0.669)
        f.plate(dark, t + k * w * 0.19, y + 0.47, 0.09, w * 0.263, 0.598)
      }
      f.box(0xcbac66, t + w * 0.349, y + 0.995, 0.112, 0.056, 0.106, 0.113)
      f.box(frost, t, y + 0.024, 0.143, w + 0.26, 0.048, 0.28)
      if (label) lettering(f, label, t, y + (fan ? 2.191 : 2.186), 0.12, 0.094, iron)
    }
    if (!label) return
    const q = t + (grand ? 1.25 : 0.76)
    f.box(iron, q, y + 1.686, 0.149, 0.134, 0.31, 0.175)
    f.plate(warm, q, y + 1.69, 0.239, 0.1, 0.222, light ?? g)
  }
  function openings(f: Face, k: number, i: number) {
    const L = f.length
    const row = (xs: number[], y: number, w: number, h: number, a = 1) => {
      for (const x of xs) sash(f, x, y, w, h, a)
    }
    if (grand) {
      if (k === 0) {
        if (i === 1) {
          door(f, 8.86, floor)
          for (const y of [floor, 25.77]) {
            row([1.62, 4.43, 6.72, 12.13, 14.26], y + 0.48, 1.03, 2.082)
            if (y > floor) sash(f, 8.86, y + 0.48, 1.15, 2.082)
          }
        }
        if (i === 0) for (const y of [floor, 25.77]) row([1.683, 4.47, 7.134], y + 0.48, 1.042, 2.09)
        if (i === 2) for (const y of [floor, 25.77]) row([1.87, 4.57, 7.21], y + 0.59, 0.965, 1.85)
        if (i === 3) for (const y of [floor, 25.77]) row([12.26, 14.35], y + 0.502, 1.04, 2.02)
      } else if (k === 1) {
        if (i === 0) for (const y of [floor, 25.77]) row([1.22, 3.438], y + 0.51, 1.116, 2)
        if (i === 2) for (const y of [floor, 25.77]) sash(f, 2.629, y + 0.72, 1.07, 1.663)
        if (i === 3) for (const y of [floor, 25.77]) sash(f, 9.06, y + 0.64, 1.281, 1.92, 2)
      } else if (k === 2) {
        if (i === 0 || i === 2) for (const y of [floor, 25.77]) sash(f, L * 0.49, y + 0.853, 0.83, 1.347)
        if (i === 3) for (const y of [floor, 25.77]) sash(f, 5.7, y + 0.527, 1.377, 1.932, 2)
      } else if (i === 3) for (const y of [floor, 25.77]) sash(f, f.m, y + 0.632, 1.76, 1.79, 2)
    }
    if (webb) {
      if (k === 0) {
        if (i === 0 || i === 2)
          for (const y of [floor, 26.25]) row([1.054, 3.611, 6.117], y + 0.574, 0.918, 1.79)
        if (i === 1) {
          door(f, 4.714, floor, '602')
          for (const x of [7.974, 10.934]) sash(f, x, floor + 0.588, 1.007, 1.806, 1, true)
          row([4.714, 7.974, 10.934], 26.805, 1.012, 1.851)
        }
        if (i === 3) row([1.38, 5.38, 9.27, 11.94], 26.825, 1.02, 1.839)
      } else if (k === 1) {
        if (i === 2) {
          door(f, 3.13, floor)
          row([5.18, 7.39], floor + 0.498, 0.866, 1.296)
        }
        if (i === 3) row([1.17, 3.43], floor + 0.74, 0.882, 1.28)
        if (i === 0) row([1.61, 4.92], floor + 0.636, 0.921, 1.452)
      } else if ((k === 2 && i === 0) || (k === 3 && i === 2)) sash(f, f.m, floor + 0.76, 0.807, 1.28)
      else if (k === 4 && i === 1) sash(f, f.m, 26.78, 2.087, 1.879, 2)
    }
    if (craft) {
      if (!k) {
        if (i === 1) {
          door(f, 4.82, floor, '600')
          sash(f, 1.823, floor + 0.587, 2.616, 1.636, 3)
          sash(f, 8.465, floor + 0.554, 2.45, 1.684, 3)
        }
        if (i === 0) row([5.63, 8.37, 10.821], floor + 0.638, 1.52, 1.499, 2)
        if (i === 2) row([1.592, 4.631, 7.249, 10.639], floor + 0.642, 1.672, 1.594, 2)
      } else if (i === 3 || (k === 2 && i === 0)) sash(f, f.m, floor + 0.612, 1.734, 1.35, 2)
    }
    if (twin) {
      if (!k) {
        if (i === 1) {
          door(f, 2.28, floor, '604')
          door(f, 7.64, floor)
          sash(f, 3.898, floor + 0.582, 1.16, 1.573, 2)
          sash(f, 9.386, floor + 0.582, 1.31, 1.573, 2)
        }
        if (i === 0 || i === 2) row([1.657, 4.639, 7.627, 10.822, 13.84], floor + 0.626, 1.412, 1.576, 2)
        if (i === 3) row([1.55, 4.04, 7.52, 10.03], floor + 0.597, 1.51, 1.574, 2)
      } else if (i === 0 || i === 2) row([1.84, 4.47], 25.835, 1.48, 1.184, 2)
      else if (i === 3) sash(f, f.m, 25.823, 2.27, 1.2, 3)
    }
    if (small) {
      if (i === 2) {
        door(f, 0.55, floor)
        sash(f, 3.414, floor + 0.747, 0.877, 1.355)
        sash(f, 3.37, 21.053, 0.887, 1.272)
      } else if (i === 3) {
        sash(f, L * 0.47, floor + 0.839, 1.972, 1.391, 2)
        door(f, 1.64, 20.176)
        f.box(trim, 1.64, 22.521, 0.46, 2.46, 0.138, 0.95, -0.165)
      } else {
        sash(f, f.m, floor + 0.833, 1.762, 1.465, 2)
        row([1.024, 3.059], 20.912, 0.894, 1.263)
      }
    }
  }
  function siding(f: Face, y: number, Y: number) {
    f.plate(finish, f.m, (Y + y) / 2, 0, f.length, Y - y)
    if (!near) return
    for (let h = y + 0.086; h < Y - 0.012; h += webb ? 0.132 : 0.163)
      f.plate(0xa59d88, f.m, h, 0.006, f.length, 0.013)
    for (const x of [0.071, f.length - 0.071]) f.plate(trim, x, (y + Y) / 2, 0.013, 0.135, Y - y)
    f.box(frost, f.m, Y - 0.108, 0.069, f.length, 0.162, 0.148)
  }
  function body(r: Rect, top: number, k: number) {
    const ringPts = ring(id, r)
    const low = small ? 20.244 : floor
    g.cap(ringPts, top, ash)
    for (let i = 0; i < 4; i++) {
      const f = face(g, ringPts, i)
      const bottom = twin && k === 1 ? 24.88 : 18.63
      if (bottom < low) {
        f.plate(shadow, f.m, (bottom + low) / 2, 0, f.length, low - bottom)
        f.plate(webb ? 0x8c624a : ash, f.m, low - 0.277, 0.013, f.length, 0.535)
        f.plate(frost, f.m, low - 0.051, 0.024, f.length, 0.109)
      }
      siding(f, Math.max(bottom, low), top)
      openings(f, k, i)
      if (near && grand) {
        f.plate(frost, f.m, 25.7, 0.039, f.length, 0.126)
        for (let x = 0.279; x < f.length - 0.088; x += 0.716)
          f.box(trim, x, top - 0.193, 0.212, 0.14, 0.282, 0.401)
      }
    }
  }
  function bayFront() {
    const p = bay.map((q) => point(...q))
    for (const y of [26.16, 26.02]) g.cap(p, y, frost)
    for (let i = 0; i < 5; i++) {
      const f = face(g, p, i)
      f.plate(ash, f.m, (floor + 20) / 2, 0, f.length, floor - 20)
      siding(f, floor, 26.16)
      if (i > 0 && i < 4) sash(f, f.m, floor + 0.538, i === 2 ? 1.089 : 0.848, 1.863)
      f.box(trim, f.m, 26.06, 0.092, f.length + 0.081, 0.143, 0.225)
    }
  }
  function rail(u: number, v: number, U: number, V: number, h: number, cross = false) {
    const f = local(u, v, U, V)
    if (f.length < 0.069) return
    const top = grand ? 0.832 : 0.868
    f.box(trim, f.m, h + top, 0, f.length, 0.078, 0.089)
    f.box(trim, f.m, h + 0.117, 0, f.length, 0.068, 0.073)
    if (cross) {
      const n = Math.ceil(f.length / 1.58)
      for (let i = 0; i < n; i++)
        for (const side of [-1, 1]) {
          const w = f.length / n
          f.box(
            frost,
            w * (i + 0.5),
            h + 0.493,
            side * 0.028,
            Math.hypot(0.711, w),
            0.046,
            0.044,
            0,
            side * Math.atan(0.711 / w)
          )
        }
    } else {
      const n = Math.ceil(f.length / (grand ? 0.146 : 0.139))
      for (let j = 1; j < n; j++) {
        const x = (f.length * j) / n
        if (near) {
          const y = h + (top + 0.117) / 2
          f.box(trim, x, y, 0, 0.043, top - 0.114, 0.061)
          if (grand || webb)
            for (const s of [-1, 1]) f.plate(frost, x, y + s * 0.199, 0.036, 0.087, 0.117)
        } else if (j % 2 === 1) f.plate(trim, x, h + top / 2, 0, 0.071, top - 0.026)
      }
    }
  }
  function column(u: number, v: number, h: number, H: number) {
    if (grand) {
      const n = near ? 16 : 8
      const shaft = (i: number, y: number, r: number): V => {
        const angle = (i * Math.PI * 2) / n
        return at(u + Math.sin(angle) * r, v + Math.cos(angle) * r, y)
      }
      for (let i = 0; i < n; i++)
        g.quad(
          shaft(i, h + 0.181, 0.194),
          shaft(i + 1, h + 0.181, 0.194),
          shaft(i + 1, H - 0.19, 0.156),
          shaft(i, H - 0.19, 0.156),
          trim
        )
      box(trim, u, v, h + 0.091, 0.444, 0.444, 0.19)
      box(trim, u, v, H - 0.083, 0.458, 0.458, 0.175)
      if (near) {
        for (const y of [h + 0.209, H - 0.178]) g.cyl(frost, ...at(u, v, y), 0.235, 0.093, 0, 0, 12)
        g.cyl(trim, ...at(u, v, H - 0.275), 0.182, 0.072, 0, 0, 12)
      }
      return
    }
    if (craft) {
      box(0xaba895, u, v, h + 0.349, 0.516, 0.511, 0.707)
      box(trim, u, v, h + 0.748, 0.596, 0.594, 0.095)
      for (let i = 0; i < 4; i++) {
        const footprint = ring(id, [u - 0.208, v - 0.208, u + 0.208, v + 0.208]),
          head = ring(id, [u - 0.124, v - 0.124, u + 0.124, v + 0.124])
        const station = (q: Point[], j: number, Y: number): V => [q[j % 4][0], Y, q[j % 4][1]]
        g.quad(
          station(footprint, i, h + 0.788),
          station(footprint, i + 1, h + 0.788),
          station(head, i + 1, H - 0.141),
          station(head, i, H - 0.141),
          finish
        )
      }
    } else box(trim, u, v, (h + H) / 2, twin ? 0.203 : 0.14, twin ? 0.203 : 0.14, H - h)
    box(trim, u, v, H - 0.115, 0.304, 0.327, 0.258)
    if (near && webb) {
      // Curved sawn brackets on the main veranda.
      for (const sign of [-1, 1])
        for (let j = 0; j < 8; j++) {
          function bracket(k: number, start: boolean) {
            const a = (0.461 * k) / 8
            const b = 0.504 - Math.sqrt(Math.max(0, 0.483 ** 2 - (0.461 - a) ** 2))
            return at(u + sign * (0.069 + a), v + 0.053, H - (start ? 0.104 : 0.104 + b))
          }
          g.quad(bracket(j, false), bracket(j, true), bracket(j + 1, true), bracket(j + 1, false), trim)
        }
    }
  }
  function porch(r: Rect, index: number) {
    const [w, n, e, s] = r
    const groundLevel = small ? 20.16 : floor
    const base = groundLevel - 1.12
    slab(r, groundLevel - 0.12, groundLevel - base, 0x867c6d)
    slab(r, floor, 0.169, craft || twin ? 0xa09179 : 0x958270)
    if (small) {
      for (const u of [w + 0.062, e - 0.062]) box(trim, u, s - 0.084, 21.345, 0.121, 0.124, 3.258)
      box(trim, e - 0.052, s - 0.061, 23.45, 0.115, 0.115, 0.94)
      rail(e, n, e, s, floor)
      rail(w, s, e, s, floor)
      return
    }
    const secondary = webb && index === 1
    const double = grand || (webb && !secondary)
    const ceiling = grand
      ? 28.927
      : webb && !secondary
        ? 29.085
        : secondary
          ? 25.68
          : twin
            ? 24.76
            : 24.555
    const upper = grand ? 25.77 : 26.25
    if (double) slab(r, upper, 0.251, trim)
    slab(r, ceiling + 0.022, 0.22, trim)
    const front = local(w, s, e, s)
    if (near) {
      front.plate(frost, front.m, floor - 0.156, 0.003, front.length, 0.145)
      if (grand && index === 0)
        for (let t = 0.114; t < front.length; t += 0.296)
          front.box(trim, t, 28.676, -0.054, 0.148, 0.144, 0.198)
    }
    if (secondary) {
      rail(e - 0.12, n, e - 0.12, s - 1.71, floor, true)
      rail(w, n, e, n, floor, true)
      return
    }
    const stage = stages.find((q) => q.id === id && q.u > w && q.u < e && q.v === s)
    for (const y of double ? [floor, upper] : [floor]) {
      if (grand && index === 1) {
        rail(-695.02, 428.13, -695.02, 439.38, y)
        rail(-695.02, 428.13, -692.32, 428.13, y)
        continue
      }
      const inset = grand ? 0.3 : webb ? 0.17 : craft ? 0.38 : 0.21
      const l = w + inset,
        r = e - inset
      if (stage && y === floor) {
        const lo = stage.u - stage.w / 2,
          hi = stage.u + stage.w / 2
        if (webb || twin || grand) {
          if (lo - l > 0.06) rail(l, s - inset, lo, s - inset, y)
          rail(hi, s - inset, r, s - inset, y)
        } else {
          box(finish, (l + lo) / 2, s - inset, y + 0.345, lo - l, 0.211, 0.692)
          rail(hi, s - inset, r, s - inset, y)
        }
      } else rail(l, s - inset, r, s - inset, y)
      rail(r, s - inset, r, n, y)
      if (!grand) rail(l, n, l, s - inset, y)
    }
  }
  function stairs() {
    for (const q of stages)
      if (q.id === id) {
        const h = (floor - q.y) / q.n
        const dir = small ? -1 : 1,
          d = q.d / q.n
        const f = local(q.u, q.v, q.u + dir, q.v)
        const color = small ? trim : twin ? 0xad9071 : webb ? 0x956552 : 0xb6ab91
        for (let i = 0; i < q.n; i++) {
          const y = stageY(q, i)
          const width = small ? 0.153 : 1.449
          f.box(color, 0, y - width * 0.5, (i + 0.5) * d, q.w, width, d)
          if (near) {
            f.box(small ? frost : 0xd9c8aa, 0, y - 0.018, (i + 1) * d, q.w + 0.023, 0.036, 0.039)
            f.plate(ash, 0, y - h + 0.024, (i + 1) * d + 0.006, q.w, 0.024)
          }
        }
        for (const sign of [-1, 1]) {
          const x = sign * (q.w / 2 - 0.031)
          const height = (floor - q.y) / 2
          const length = Math.hypot(height * 2, q.d)
          const angle = Math.atan((2 * height) / q.d)
          if (small) f.box(frost, x, floor - height - 0.021, q.d / 2, 0.105, 0.257, length, angle)
          if (grand || craft || webb) {
            for (let i = 0; i < q.n; i++) {
              const y = stageY(q, i)
              f.box(grand ? ash : color, x, y - 0.582, (i + 0.5) * d, 0.129, 1.326, d)
            }
          }
          if (craft) {
            f.box(finish, x, floor - height + 0.245, q.d / 2, 0.227, 0.36, length, angle)
            f.box(frost, x, floor - height + 0.427, q.d / 2, 0.255, 0.063, length, angle)
            continue
          }
          const c = twin || small ? trim : iron
          f.box(c, x, floor - height + 0.881, q.d / 2, 0.052, 0.062, length + 0.072, angle)
          const posts = small ? 16 : near ? q.n : 2
          for (let j = 0; j <= posts; j++) {
            const k = j / posts
            const w = j === 0 || j === posts ? 0.067 : small ? 0.042 : 0.024
            f.box(c, x, floor - k * height * 2 + 0.387, q.d * k, w, 1.008, w)
          }
        }
      }
  }
  function site() {
    for (const [w, n, e, s] of borders[id] ?? []) {
      const axis = e - w > s - n,
        length = axis ? e - w : s - n
      const count = Math.ceil(length / (grand ? 1.13 : 0.552))
      for (let i = 0; i < count; i++) {
        const u = axis ? w + (length * (i + 0.5)) / count : (w + e) / 2
        const v = axis ? (s + n) / 2 : n + (length * (i + 0.5)) / count
        const h = ground(...point(u, v)),
          W = axis ? length / count : e - w,
          D = axis ? s - n : length / count
        if (grand) {
          box(0xb8a995, u, v, h + 0.123, W, D, 0.416)
          box(frost, u, v, h + 0.387, W + 0.026, D + 0.028, 0.119)
          if (near) box(ash, u, v, h + 0.279, W + 0.006, D + 0.01, 0.031)
        } else {
          const crown = h + 0.771 + 0.038 * Math.cos(i * 1.81)
          box(0x444b2a, u, v, h + 0.404, W + 0.008, D - 0.134, 0.765)
          if (near)
            for (let j = 0; j < 5; j++) {
              const t = i * 13 + j * 7.684
              const x = u + W * 0.27 * Math.sin(t),
                z = v + D * 0.34 * Math.cos(t)
              g.oval(
                [0x626c38, 0x4e602a, 0x566832, 0x4d572e][(i + j) % 4],
                ...at(x, z, crown - 0.061 * j),
                W * 0.744,
                0.368,
                D * 0.42,
                0.12,
                t,
                0.18,
                true
              )
            }
        }
      }
    }
  }
  skirt()
  for (const [i, [r, h]] of wing.entries()) body(r, h, i)
  if (webb) bayFront()
  for (const [i, section] of roofs.entries()) roof(section, i)
  for (const [r, y, h] of stacks) {
    const [w, n, e, s] = r
    slab(r, h - 0.132, h - 0.132 - y, 0x876453)
    slab([w - 0.055, n - 0.055, e + 0.055, s + 0.055], h, 0.132, ash)
    if (near) slab([w + 0.071, n + 0.085, e - 0.071, s - 0.085], h + 0.002, 0.002, shadow)
  }
  for (const [i, r] of porches.entries()) porch(r, i)
  for (const [u, v] of posts[id]) {
    if (grand || (webb && v > 430)) {
      const y = grand ? 25.77 : 26.25
      column(u, v, floor, y - 0.228)
      column(u, v, y, grand ? 28.763 : 28.92)
    } else column(u, v, floor, twin ? 24.604 : craft ? 24.42 : 25.53)
  }
  stairs()
  site()
  probeWindows(g, start, probe)
}
