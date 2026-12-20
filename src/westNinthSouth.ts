import type { Building } from './world'
import type { Batch } from './mesh'
import type { Face } from './frontage'
import { face, windows, type Ground } from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { ninthDetails } from './ninthDetails'
import type { Rect } from './ninthSouthPlan'
import {
  plans,
  copingDepth,
  chimneyCap,
  groundPoint,
  align,
  ring,
  stageLocal,
  stageY,
  stages,
  edges,
  pillars,
  walls,
  terrace,
  guard,
  bay,
  isWestNinthSouth,
  tudor,
  garden,
  green,
  craftsman,
  miller,
  store,
} from './westNinthSouthPlan'

const iron = 0x303638,
  shade = 0x574f45,
  wood = 0x906c52,
  stone = 0xb8ab97,
  brick = 0x986955
export function westNinthSouth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const id = b.id
  if (!isWestNinthSouth(id)) return
  const start = g.uv.length,
    { wing, roofs, stacks, porches, finish, trim, floor } = plans[id]
  const { at, point, local, box, slab, skirt, roof, sash, door } = ninthDetails(
    b,
    g,
    ground,
    near,
    light,
    plans[id],
    groundPoint,
    align,
    ring,
    {
      grand: id === miller,
      seams: id === garden || id === green,
      noVent: id === miller || id === garden || id === green,
      twin: id === tudor || id === craftsman,
      small: id === store,
    }
  )
  function french(f: Face, t: number, w: number) {
    f.box(trim, t, floor + 1.212, 0.058, w + 0.204, 2.424, 0.12)
    windows(f, 0x30444c, t, w, floor + 0.136, floor + 2.283, 0.124, 2, 1, 71)
    for (let i = 1; i < 4; i++)
      f.plate(trim, t - w / 2 + (i * w) / 4, floor + 1.211, 0.136, i === 2 ? 0.094 : 0.032, 2.21)
    for (let i = 1; i < 6; i++) f.plate(trim, t, floor + 0.136 + (2.147 * i) / 6, 0.138, w, 0.032)
    if (near)
      for (const i of [-1, 1]) f.box(0xc1965d, t + i * 0.086, floor + 1.064, 0.164, 0.042, 0.171, 0.079)
  }
  function openings(f: Face, k: number, i: number) {
    const row = (xs: number[], w = 1.37, h = 1.56, y = 0.628, n = 2) => {
      for (const x of xs) sash(f, x, floor + y, w, h, n)
    }
    if (id === miller) {
      if (k === 0) {
        if (i === 2) {
          door(f, 5.77, floor, '900')
          for (const x of [1.665, 3.89]) sash(f, x, floor + 0.42, 0.933, 2.04, 1, true)
          if (near) {
            f.box(iron, 4.99, floor + 1.24, 0.121, 0.297, 0.216, 0.182)
            f.box(iron, 4.99, floor + 1.377, 0.136, 0.327, 0.058, 0.212)
          }
        }
        if (i === 1) for (const x of [1.68, 4.49, 7.28]) sash(f, x, floor + 0.405, 0.972, 2.021, 1, true)
        if (i === 3) row([1.29, 4.84, 6.54, 8.25], 1.01, 1.97, 0.472, 1)
        if (i === 0) row([8.4, 10.12], 0.92, 1.69, 0.617, 1)
      } else if (k === 1) {
        if (i === 2) sash(f, 2.09, floor + 0.567, 2.19, 1.844, 2, true)
        if (i === 3) sash(f, f.m, floor + 0.575, 1.06, 1.843)
      } else {
        if (i === 0) {
          door(f, 1.3, floor)
          row([3.31, 5.42], 1.22, 1.25, 0.746)
        }
        if (i === 1 || i === 3) row([f.m], 1.912, 1.401, 0.722, 3)
      }
    } else if (id === craftsman) {
      if (!k) {
        if (i === 2) {
          door(f, 3.64, floor, '902')
          row([1.28, 6.38, 8.596], 1.715, 1.925, 0.479, 2)
        }
        if (i === 1) row([13.04, 15.83], 1.91, 1.592)
        if (i === 3) row([1.94, 5.12, 8.552, 11.4, 15.29], 1.768, 1.65)
        if (i === 0) row([1.72, 4.57, 7.878], 1.784, 1.567)
      } else {
        if (i === 0 || i === 2) row([f.m], 2.279, 1.458, 0.728, 3)
        if (i === 1) {
          row([1.654, 4.42, 9.308], 1.84)
          door(f, 6.881, floor)
        }
      }
    } else if (id === green) {
      if (i === 1 || i === 3) {
        door(f, i === 1 ? 5.19 : 7.44, floor, i === 1 ? '704' : '')
        row(i === 1 ? [2.409, 8.521, 10.35] : [1.808, 4.64, 10.037], 1.073, 2.08, 0.49, 1)
      } else if (i === 0) row([1.68, 4.43, 7.07, 9.26, 12.08], 1.274, 1.86, 0.514)
      else row([1.647, 4.163, 11.821], 1.501, 1.86, 0.514)
    } else if (id === tudor) {
      if (!k) {
        if (!i) {
          french(f, 7.62, 1.534)
          row([10.29, 12.162], 1.144, 1.515)
        } else if (i === 1) {
          row([1.687, 4.52, 7.588], 1.918, 1.555)
        } else if (i === 3) row([2.812, 6.728, 8.767], 1.482, 1.41)
      } else if (k === 1) {
        if (!i) row([f.m], 2.217, 1.54, 0.802, 3)
        if (i === 3) row([f.m], 1.313, 1.416, 0.721)
      } else if (k === 2) {
        if (i === 2) row([1.609, 4.4], 1.497, 1.246, 0.811)
        if (i === 3) row([1.58, 4.86], 1.425, 1.341, 0.683)
      } else if (i === 2 || i === 1) row([f.m], 1.409, 1.224, 0.754)
    } else if (id === garden) {
      if (!k) {
        if (!i) {
          french(f, 7.85, 1.691)
          row([10.642], 2.793, 1.666, 0.544, 3)
          row([7.27], 1.432, 1.56, 3.477)
        }
        if (i === 3) row([2.14, 5.87, 9.52], 1.443, 1.354, 3.54)
        if (i === 1) row([2.33, 5.44, 9.3], 1.864, 1.52, 3.527)
      } else if (k === 1 && !i) {
        row([f.m], 1.86, 1.467, 0.671)
        row([f.m], 0.972, 1.063, 3.493, 1)
      } else if (k === 2) {
        if (i === 2) {
          row([1.497, 4.254, 7.962, 10.689], 1.487, 1.37, 1.317)
          row([1.497, 4.254, 7.962, 10.689], 1.611, 1.51, 3.557)
        }
        if (i === 1 || i === 3) row([f.m], 1.565, 1.52, 3.526)
      } else if (k === 3 && i === 1) row([1.668, 4.517, 6.2], 1.372, 1.72, 0.689)
      else if (k === 4 && i === 1) {
        // The projecting single-bay wing lines up with the drive from Ninth.
        const y = ground(...point(-792.47, 435.49)) + 0.052
        f.box(iron, f.m, y + 1.362, 0.064, 3.78, 2.788, 0.169)
        for (let j = 0; j < 13; j++)
          f.plate(j % 3 === 0 ? 0x76503b : wood, f.m, y + 0.116 + j * 0.201, 0.155, 3.48, 0.191)
        if (near)
          for (let j = 0; j < 4; j++) f.plate(iron, 0.74 + 0.86 * j, y + 2.323, 0.166, 0.668, 0.226)
      }
    } else {
      if (i === 1) door(f, f.m, floor)
      else if (i === 3 || i === 0) row([f.m], 1.526, 0.783, 1.396)
    }
  }
  function body(r: Rect, h: number, k: number) {
    const p = ring(id, r)
    g.cap(p, h, shade)
    for (let i = 0; i < 4; i++) {
      const f = face(g, p, i)
      f.plate(id === green ? brick : shade, f.m, (floor + 17) / 2, 0, f.length, floor - 17)
      f.plate(stone, f.m, floor - 0.194, 0.006, f.length, 0.379)
      f.plate(finish, f.m, (floor + h) / 2, 0, f.length, h - floor)
      if (near) {
        for (let y = floor + 0.147; y < h - 0.04; y += id === garden ? 0.194 : 0.147)
          f.plate(id === garden ? 0x5a4534 : 0xa69e88, f.m, y, 0.005, f.length, 0.013)
        for (const x of [0.07, f.length - 0.07]) f.plate(trim, x, (floor + h) / 2, 0.018, 0.13, h - floor)
        f.box(trim, f.m, h - 0.159, 0.046, f.length, 0.187, 0.117)
        if (id === garden) {
          for (let y = floor + 0.118, j = 0; y < h - 0.076; y += 0.194, j++)
            for (let x = 0.23 + (j % 2) * 0.312; x < f.length; x += 0.694)
              f.plate(0x674e3c, x, y, 0.008, 0.017, 0.159)
        }
      }
      openings(f, k, i)
    }
  }
  function special() {
    if (id === green) {
      const p = bay.map((a) => point(...a))
      g.cap(p, 27.32, shade)
      for (let i = 1; i < 4; i++) {
        const f = face(g, p, i)
        f.plate(brick, f.m, (floor + 18) / 2, 0, f.length, floor - 18)
        f.plate(finish, f.m, (floor + 27.32) / 2, 0, f.length, 27.32 - floor)
        sash(f, f.m, floor + 0.52, f.length - 0.38, 1.918)
      }
      const f = local(-779.02, 431.77, -775.73, 431.77)
      f.plate(trim, f.m, 29.169, 0.018, 3.349, 0.123)
      sash(f, f.m, 29.291, 1.374, 0.529, 2)
    }
    if (id === garden) {
      slab(terrace, 24.12, 0.29, wood)
      for (const r of guard) slab(r, 25.22, 1.1, trim)
      if (near)
        for (let i = 0; i < 19; i++)
          box(i % 4 ? 0x93745c : 0x846955, -792.48, 431.875 + 0.187 * i, 24.129, 4.452, 0.179, 0.017)
      const f = local(-804.15, 425.03, -804.15, 428.56)
      // Close the dormer to the sloping porch roof. The cheeks stop
      // where the standing-seam surface intersects the sill.
      f.plate(finish, f.m, 25.07, 0, f.length, 2.34)
      for (const x of [0, f.length]) {
        const a = f.at(x, 23.95, 0),
          b = f.at(x, 26.24, 0),
          c = f.at(x, 26.24, -2.61)
        const n = g.pos.length / 3
        for (const v of [a, b, c]) g.vertex(...v, finish)
        if (x === 0) g.idx.push(n, n + 1, n + 2)
        else g.idx.push(n, n + 2, n + 1)
      }
      sash(f, f.m, 25.357, 1.32, 1.206, 2)
    }
    if (id === miller) {
      // Three scalloped gable ends and short pent roofs above the window cornices.
      for (const [j, i] of [
        [1, 3],
        [2, 2],
        [3, 1],
      ]) {
        const [r, ridge, y, h] = roofs[j],
          f = face(g, ring(id, r), i),
          L = f.length,
          end = i === 1 ? ridge[0] - r[0] : i === 2 ? r[3] - ridge[1] : r[2] - ridge[0]
        f.box(trim, f.m, y + 0.038, 0.17, L + 0.198, 0.123, 0.426, 0.36)
        f.box(0xad866e, f.m, y + 0.143, 0.163, L + 0.16, 0.061, 0.488, 0.36)
        if (!near) continue
        for (let row = 0; row < (h - y - 0.35) / 0.188; row++) {
          const Y = y + 0.312 + row * 0.188
          const ratio = (Y + 0.15 - y) / (h - y),
            left = end * ratio + 0.14,
            right = L - (L - end) * ratio - 0.14
          for (let x = 0.08 + (row % 2) * 0.111; x < right; x += 0.222)
            if (x > left) {
              f.plate(row % 2 ? 0xd3d2c5 : 0xcfcdc3, x, Y, 0.029, 0.206, 0.021)
              f.plate(trim, x, Y + 0.062, 0.032, 0.201, 0.137)
              f.plate(trim, x, Y - 0.014, 0.032, 0.152, 0.051)
            }
        }
      }
    }
  }
  function gallery(r: Rect, k: number) {
    const [w, n, e, s] = r
    const ceiling =
      id === green ? 27.053 : id === garden ? 23.83 : id === craftsman ? 27.71 : k ? 27.1 : 26.74
    const footing = id === green ? brick : id === miller ? 0x776f64 : stone
    slab(r, floor - 0.158, 4.23, footing)
    slab(r, floor, 0.183, id === garden ? wood : id === miller ? 0x827d7d : stone)
    const covered = id !== tudor && !(id === green && k === 1)
    if (covered) slab(r, ceiling + 0.057, 0.216, trim)
    const front = id === green ? (k ? 3 : 1) : id === miller ? (k ? 1 : 2) : id === craftsman ? 2 : 0
    for (const [a, b, i] of edges(id, r)) {
      if (
        i === (front + 2) % 4 ||
        (id === tudor && i === 3) ||
        (id === garden && i === 3) ||
        (id === miller && !k && i === 3)
      )
        continue
      const f = local(...a, ...b)
      if (f.length < 0.03) continue
      if (id === green && k === 0) {
        f.plate(iron, f.m, floor - 0.647, 0.009, f.length, 0.837)
        if (near)
          for (let x = 0.048; x < f.length; x += 0.121)
            f.plate(trim, x, floor - 0.647, 0.017, 0.036, 0.84)
        for (let y = 0; y < 8; y++) f.plate(trim, f.m, floor - 0.225 - y * 0.115, 0.021, f.length, 0.022)
      }
      if (id === craftsman) {
        f.box(finish, f.m, floor + 0.376, -0.117, f.length, 0.76, 0.275)
        f.box(trim, f.m, floor + 0.791, -0.117, f.length, 0.097, 0.33)
        continue
      }
      const c = id === tudor ? iron : trim
      for (const y of [0.117, 0.852]) f.box(c, f.m, floor + y, -0.082, f.length, 0.062, 0.091)
      const count = Math.ceil(f.length / (id === miller ? 0.183 : 0.15))
      for (let j = 1; j < count; j++) {
        const x = (j * f.length) / count
        if (near) {
          f.box(c, x, floor + 0.485, -0.081, 0.042, 0.719, 0.04)
          if (id === miller)
            for (const y of [0.217, 0.623]) f.box(c, x, floor + y, -0.079, 0.089, 0.137, 0.083)
        } else if (j % 2) f.plate(c, x, floor + 0.491, -0.082, 0.064, 0.753)
      }
    }
    if (!covered) return
    if (id === miller) {
      const f = k ? local(w, s, e, s) : local(e, s, e, n)
      for (const y of [ceiling - 0.163, ceiling - 0.423])
        f.box(trim, f.m, y, -0.181, f.length, 0.058, 0.084)
      if (near)
        for (let i = 0.17; i < f.length; i += 0.178) {
          f.box(trim, i, ceiling - 0.286, -0.181, 0.029, 0.251, 0.033)
          f.box(trim, i, ceiling - 0.291, -0.181, 0.065, 0.095, 0.064)
        }
    }
    for (const [u, v] of pillars[id] ?? []) {
      if (u < w || u > e || v < n || v > s) continue
      const size = id === craftsman ? 0.545 : id === green ? 0.237 : 0.163
      if (id === green) box(brick, u, v, floor - 0.865, size + 0.167, size + 0.167, 1.755)
      if (id === miller && near) {
        box(trim, u, v, floor + 0.483, 0.147, 0.147, 0.964)
        g.cyl(trim, ...at(u, v, floor + 1.764), 0.066, 1.677, 0, 0, 9)
        for (const y of [0.933, 1.072, 2.369, 2.481])
          g.cyl(trim, ...at(u, v, floor + y), 0.097, 0.081, 0, 0, 9)
        box(trim, u, v, ceiling - 0.231, 0.15, 0.15, 0.489)
      } else
        box(id === craftsman ? finish : trim, u, v, (floor + ceiling) / 2, size, size, ceiling - floor)
      for (const y of [floor + 0.09, ceiling - 0.192])
        box(trim, u, v, y, size + 0.094, size + 0.094, 0.142)
    }
    if (id === craftsman) {
      // A shallow elliptical head on each opening, continuous around both returns.
      function arcade(f: Face) {
        const count = near ? 16 : 6,
          Y = ceiling - 0.793
        for (let j = 0; j < count; j++) {
          const p = (k: number, top: boolean, d: number) =>
            f.at(
              f.m * (1 - Math.cos((Math.PI * k) / count)),
              top ? ceiling - 0.04 : Y + 0.451 * Math.sin((Math.PI * k) / count),
              d
            )
          for (const q of [-0.12, 0.12])
            g.quad(p(j, false, q), p(j + 1, false, q), p(j + 1, true, q), p(j, true, q), finish)
          g.quad(
            p(j, false, -0.12),
            p(j + 1, false, -0.12),
            p(j + 1, false, 0.12),
            p(j, false, 0.12),
            trim
          )
        }
      }
      const list = pillars[id]
      for (let i = 1; i < list.length; i++) arcade(local(...list[i - 1], ...list[i]))
      for (const v of [400.82, 410.43]) arcade(local(w, v, -727.08, v))
    }
  }
  function stairs() {
    for (const q of stages) {
      if (id !== q.id) continue
      const f = local(...stageLocal(q, 0, 0), ...stageLocal(q, 1, 0))
      const c = id === miller ? 0x68666c : id === garden ? wood : stone,
        d = q.d / q.n
      for (let i = 0; i < q.n; i++) {
        const y = stageY(q, i),
          depth = y - q.y + 0.469
        f.box(c, 0, y - depth * 0.5, (i + 0.5) * d, q.w, depth, d)
        if (near) {
          f.box(id === miller ? 0x9e9c9e : 0xd4c7b4, 0, y - 0.017, (i + 1) * d, q.w + 0.016, 0.034, 0.059)
          f.plate(shade, 0, y - 0.061, (i + 1) * d + 0.004, q.w, 0.028)
        }
      }
      const rise = floor - q.y,
        length = Math.hypot(rise, q.d),
        pitch = Math.atan(rise / q.d)
      for (const t of [-q.w / 2, q.w / 2]) {
        if (id === craftsman || id === tudor) {
          for (let j = 0; j < q.n; j++) {
            const y = stageY(q, j),
              h = y - q.y + 0.493
            f.box(id === craftsman ? finish : stone, t, y + 0.127 - h / 2, d * (j + 0.5), 0.168, h, d)
          }
          f.box(trim, t, floor - rise / 2 + 0.231, q.d / 2, 0.221, 0.093, length + 0.03, pitch)
          if (id === craftsman) {
            const pot = stageLocal(q, t, 0.205)
            g.cyl(0xaa6946, ...at(...pot, floor + 0.422), 0.239, 0.332, 0, 0, 10)
            g.oval(0x647039, ...at(...pot, floor + 0.674), 0.296, 0.231, 0.275, 0.047, 0.658, 0.09, true)
            continue
          }
        }
        const rail = id === miller || id === garden ? trim : iron
        f.box(rail, t, floor - rise / 2 + 0.85, q.d / 2, 0.062, 0.063, length + 0.074, pitch)
        const n = id === miller || !near ? 1 : q.n
        for (let i = 0; i <= n; i++) {
          const size = id === miller ? 0.111 : i === 0 || i === n ? 0.058 : 0.03
          f.box(rail, t, floor - (rise * i) / n + 0.379, (q.d * i) / n, size, 0.934, size)
        }
      }
    }
  }
  function grounds() {
    for (const [w, n, e, s] of walls[id] ?? []) {
      const axis = e - w > s - n
      const f = axis ? local(w, (n + s) / 2, e, (n + s) / 2) : local((e + w) / 2, n, (e + w) / 2, s)
      const back = axis ? local(e, (n + s) / 2, w, (n + s) / 2) : local((e + w) / 2, s, (e + w) / 2, n)
      const count = Math.ceil(f.length / 0.93)
      const h = id === garden ? 1.58 : id === tudor ? 1.09 : 0.614
      for (let i = 0; i < count; i++) {
        const t = (f.length * (i + 0.5)) / count,
          [x, , z] = f.at(t, 0, 0),
          y = ground(x, z)
        const cap = id === tudor ? 22.24 : y + h,
          D = axis ? s - n : e - w,
          W = f.length / count
        f.box(id === garden ? trim : stone, t, (y - 0.39 + cap) / 2, 0, W, cap - y + 0.39, D)
        f.box(id === garden ? trim : 0xc2ae93, t, cap + 0.041, 0, W, 0.082, D + 0.058)
        if (!near || id === garden) continue
        for (let j = 0; j < (cap - y) / 0.204; j++)
          for (let k = 0; k < 2; k++) {
            const col = [0xb3997d, 0x997d61, 0x8b795e, 0x9d886e, 0x8f7867][(3 * i + 7 * j + k) % 5]
            f.plate(
              col,
              t + ((k - 0.5) * W) / 2,
              cap - 0.113 - j * 0.204,
              D / 2 + 0.006,
              W / 2 - 0.012,
              0.192
            )
            back.plate(
              col,
              f.length - t - ((k - 0.5) * W) / 2,
              cap - 0.113 - j * 0.204,
              D / 2 + 0.006,
              W / 2 - 0.012,
              0.192
            )
          }
      }
    }
  }
  skirt()
  for (const [k, [r, h]] of wing.entries()) body(r, h, k)
  for (const [j, R] of roofs.entries()) roof(R, j)
  for (const [r, y, h] of stacks) {
    const [w, n, e, s] = r
    slab(r, h - copingDepth, h - copingDepth - y, id === miller ? trim : brick)
    slab(chimneyCap(r), h, copingDepth, trim)
    if (near) slab([w + 0.081, n + 0.081, e - 0.081, s - 0.081], h + 0.006, 0.007, iron)
  }
  special()
  for (const [j, r] of porches.entries()) gallery(r, j)
  stairs()
  grounds()
  probeWindows(g, start, probe)
}
