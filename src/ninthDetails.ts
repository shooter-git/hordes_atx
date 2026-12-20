import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { wall, type Face } from './frontage'
import { windows, shelf, type Ground } from './lavacaDetails'
import { lettering } from './rioLetters'
import { inAvenue } from './avenuePlan'
import type { Rect, Roof, XY } from './ninthSouthPlan'

const iron = 0x353b3b,
  frost = 0xd4d3c8,
  ash = 0x918677,
  warm = 0xffda91,
  shadow = 0x494841
// Carpentry shared by the neighboring rows on Ninth. Each house supplies
// its own bearing, support polygons and measured eave and ridge positions.
export function ninthDetails(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  light: Batch | undefined,
  model: {
    floor: number
    wing: [Rect, number][]
    trim: number
    finish: number
    tin: number
    skew: number
  },
  groundPoint: (id: string, u: number, v: number) => Point,
  align: (id: string, u: number, v: number, inverse?: boolean) => XY,
  ring: (id: string, r: Rect) => Point[],
  style: {
    grand?: boolean
    webb?: boolean
    small?: boolean
    craft?: boolean
    twin?: boolean
    seams?: boolean
    noVent?: boolean
  }
) {
  const id = b.id,
    { wing, trim, finish, tin, skew } = model
  const { grand, webb, small, craft, twin } = style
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
  // terrain grid to retain the eastward fall across each property.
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
            0.097,
            Math.hypot(x - t, rise) + 0.079,
            0.155,
            0.198,
            0,
            Math.atan(rise / (t - x))
          )
          if (near) g.quad(p, q, f.at(t, h + 0.029, 0.193), f.at(x, y + 0.029, 0.193), tin)
        }
        if (!style.noVent && rise > 1.23 && !(front && twin)) {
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
      if (webb || grand || small || style.seams) {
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

  return { at, point, local, box, slab, skirt, roof, sash, door }
}
