import type { Building } from './world'
import type { Batch } from './mesh'
import { radial, type Face } from './frontage'
import { face, windows, type Ground } from './lavacaDetails'
import { lettering } from './rioLetters'
import { probeWindows } from './windowGrid'
import { ninthDetails } from './ninthDetails'
import type { Rect } from './ninthSouthPlan'
import {
  plans,
  groundPoint,
  align,
  ring,
  stages,
  stageLocal,
  stageY,
  pillars,
  edges,
  walls,
  prairie,
  macken,
  craft,
  mcneal,
  isWestSeventhHillSouth,
  bay,
  baySection,
  dormers,
} from './westSeventhHillSouthPlan'

const iron = 0x303435,
  glass = 0x31434a,
  shadow = 0x575249,
  ash = 0x918778,
  cream = 0xece4d4
export function westSeventhHillSouth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const id = b.id
  if (!isWestSeventhHillSouth(id)) return
  const start = g.uv.length,
    { wing, roofs, stacks, porches, finish, trim, floor, tin } = plans[id]
  const { at, point, local, box, slab, skirt, roof, sash } = ninthDetails(
    b,
    g,
    ground,
    near,
    light,
    plans[id],
    groundPoint,
    align,
    ring,
    { noVent: true, seams: id === macken }
  )
  function strip(
    f: Face,
    color: number,
    x: number,
    y: number,
    d: number,
    w: number,
    h: number,
    depth: number
  ) {
    if (near) f.box(color, x, y, d, w, h, depth)
    else f.plate(color, x, y, d + depth / 2, w, h)
  }
  function pane(f: Face, x: number, y: number, w: number, h: number, n: number, dark = false) {
    const c = dark ? iron : trim
    f.plate(shadow, x, y + h / 2, 0.021, w + 0.184, h + 0.183)
    f.plate(c, x, y + h / 2, 0.027, w + 0.133, h + 0.137)
    windows(f, glass, x, w, y, y + h, 0.039, n, 1, Math.round(x * 50))
    for (let j = 1; j < n; j++) strip(f, c, x - w / 2 + (w * j) / n, y + h / 2, 0.065, 0.067, h, 0.063)
    if (near) {
      for (const side of [-1, 1])
        f.box(c, x + side * (w / 2 + 0.042), y + h / 2, 0.069, 0.081, h + 0.148, 0.096)
      f.box(c, x, y - 0.067, 0.081, w + 0.224, 0.09, 0.168)
      if (dark)
        for (let i = 0; i < n; i++) {
          const X = x + w * ((i + 0.5) / n - 0.5)
          f.plate(0x979c97, X, y + h * 0.243, 0.052, w / n - 0.12, 0.027)
          for (const s of [-1, 1])
            f.plate(0x979c97, X + s * ((w / n) * 0.5 - 0.06), y + h * 0.122, 0.052, 0.029, h * 0.243)
        }
    }
  }
  function entrance(f: Face, x: number, y: number, label = '', side = false) {
    const pair = id === macken && !side,
      w = pair ? 1.59 : 1.074,
      c = id === prairie ? iron : id === craft ? 0x764129 : pair ? 0x67483b : trim
    f.box(trim, x, y + 1.108, 0.053, w + 0.29, 2.263, 0.122)
    f.plate(c, x, y + 1.068, 0.126, w, 2.136)
    for (let i = 0; i < (pair ? 2 : 1); i++) {
      const W = w / (pair ? 2 : 1),
        X = x + (pair ? (i - 0.5) * W : 0)
      if (id === prairie) {
        for (let j = 0; j < 6; j++) f.plate(0x22252a, x, y + 0.36 + j * 0.284, 0.142, 0.956, 0.019)
      } else if (id === mcneal || side)
        windows(f, glass, X, W - 0.189, y + 0.471, y + 1.948, 0.146, side ? 1 : 2, 1, 55)
      else {
        if (pair) windows(f, glass, X, W - 0.217, y + 0.939, y + 1.948, 0.149, 1, 1, 68)
        else radial(f, glass, X, y + 1.298, 0.144, 0.132, 0.511)
        if (near) {
          f.plate(shadow, X, y + 0.493, 0.142, W - 0.193, 0.668)
          f.plate(c, X, y + 0.493, 0.148, W - 0.247, 0.608)
        }
      }
      if (near) f.box(0xc2995c, X + W * (i ? -0.39 : 0.39), y + 0.964, 0.174, 0.066, 0.143, 0.088)
    }
    if (id === macken || id === mcneal) {
      f.plate(trim, x, y + 2.428, 0.096, w + 0.251, 0.395)
      windows(f, glass, x, w, y + 2.263, y + 2.564, 0.129, 2, 1, 91)
      if (!side && pair) crown(f, x, y + 2.632, w + 0.461)
    }
    if (side || id === craft || id === mcneal) {
      for (const s of [-1, 1]) {
        const X = x + s * (w / 2 + 0.278)
        f.box(c, X, y + 1.061, 0.053, 0.43, 2.128, 0.129)
        windows(f, glass, X, 0.284, y + 0.384, y + 1.997, 0.138, 1, 1, 93)
        if (id === mcneal)
          for (let k = 1; k <= 4; k++) f.plate(c, X, y + 0.385 + k * 0.325, 0.153, 0.299, 0.04)
      }
    }
    if (label) {
      const L = x + (id === craft ? -1.283 : id === mcneal ? 1.348 : id === prairie ? 0.879 : 1.24)
      if (near) lettering(f, label, x, y + 2.183, 0.117, 0.101, id === prairie ? iron : 0x5e4836)
      f.box(iron, L, y + 1.802, 0.152, 0.131, 0.325, 0.215)
      f.plate(0xffdb94, L, y + 1.808, 0.262, 0.103, 0.226, light ?? g)
    }
  }
  function crown(f: Face, x: number, y: number, w: number) {
    f.plate(trim, x, y + 0.032, 0.089, w, 0.127)
    for (const s of [-1, 1])
      f.box(
        trim,
        x + s * w * 0.25,
        y + 0.119,
        0.097,
        Math.hypot(w * 0.5, 0.17),
        0.089,
        0.108,
        0,
        -s * Math.atan(0.34 / w)
      )
  }
  function victorian(f: Face, x: number, y: number, w = 1.08, h = 2.29, upper = false) {
    pane(f, x, y, w, h, 1)
    f.plate(trim, x, y + h / 2, 0.057, w, 0.062)
    if (near) {
      f.plate(trim, x, y + h / 2, 0.059, 0.037, h)
      if (upper) radial(f, trim, x, y + h + 0.042, 0.077, (w + 0.24) / 2, 0.127, true)
      else crown(f, x, y + h + 0.05, w + 0.318)
    }
  }
  function corbel(f: Face, x: number, y: number, d: number) {
    for (const s of [-1, 1]) {
      f.box(trim, x + s * 0.194, y - 0.192, d, 0.495, 0.074, 0.089, 0, s * 0.877)
      if (near) {
        radial(f, trim, x + s * 0.258, y - 0.164, d + 0.053, 0.089, 0.089)
        radial(f, shadow, x + s * 0.258, y - 0.164, d + 0.054, 0.042, 0.043)
      }
    }
  }
  function siding(f: Face, y: number, h: number) {
    if (!near) return
    if (id === macken || id === craft)
      for (let j = y + 0.14; j < h - 0.03; j += 0.144)
        f.plate(id === macken ? 0x776e65 : 0xc6bca9, f.m, j, 0.005, f.length, 0.014)
    for (const s of [0.075, f.length - 0.075]) f.plate(trim, s, (h + y) / 2, 0.011, 0.145, h - y)
    f.box(trim, f.m, h - 0.226, 0.061, f.length, 0.213, 0.139)
    if (id === macken && h > 26.5)
      for (let t = 0.34; t < f.length; t += 0.809) {
        f.box(trim, t, h - 0.38, 0.172, 0.082, 0.279, 0.271)
        f.box(trim, t, h - 0.489, 0.149, 0.084, 0.099, 0.254, 0.852)
      }
  }
  function wall(f: Face, low: number, h: number) {
    f.plate(shadow, f.m, (low + 12) / 2, 0, f.length, low - 12)
    f.plate(finish, f.m, (low + h) / 2, 0, f.length, h - low)
    f.plate(id === prairie ? finish : ash, f.m, low - 0.148, 0.013, f.length, 0.294)
    siding(f, low, h)
  }
  // 700. The strip of second-floor lights runs over a deep rectangular porch.
  function foursquare(f: Face, k: number, i: number) {
    if (!k) {
      if (i === 2) {
        entrance(f, 6.46, floor, '700')
        for (const x of [3.857, 4.958]) pane(f, x, 19.113, 0.864, 1.548, 1, true)
      }
      if (!i)
        for (const x of [1.69, 4.491, 7.791])
          for (const y of [19.28, 22.042]) pane(f, x, y, 1.724, 1.436, 2, true)
      if (i === 3 || i === 1)
        for (const x of i === 3 ? [2.112, 5.34, 9.103, 12.548] : [1.474]) {
          for (const y of [19.28, 22.042]) pane(f, x, y, 1.748, 1.444, 2, true)
        }
    } else if (k === 1 && i === 2) {
      for (const y of [19.24, 22.002]) pane(f, f.m, y, 2.71, 1.551, 2, true)
    } else if (k === 2) {
      if (i === 1)
        for (const x of [1.938, 5.047, 8.337])
          for (const y of [19.291, 22.053]) pane(f, x, y, 2.173, 1.466, 2, true)
      if (i === 2) {
        entrance(f, 1.83, floor)
        pane(f, f.m, 22.113, 1.613, 1.318, 2, true)
      }
    }
  }
  function mackenWall(f: Face, k: number, i: number) {
    if (!k && i === 2) {
      entrance(f, 6.01, floor, '702')
      for (const x of [1.533, 3.429]) victorian(f, x, 19.56)
      for (const x of [1.533, 3.429, 6.01]) victorian(f, x, 23.52, 1.081, 2.31, true)
    }
    if (!k && i === 3) {
      pane(f, 4.11, 20.346, 2.91, 1.506, 3)
      pane(f, 4.11, 23.17, 1.996, 2.514, 2)
    }
    if (k === 1 && i === 2) {
      pane(f, 2.76, 23.17, 1.781, 2.627, 2)
    }
    if (k === 1 && i === 1) for (const y of [19.551, 23.516]) victorian(f, f.m, y, 1.11, 2.291, y > 22)
    if (((k === 1 || k === 2) && i === 3) || (k === 2 && i === 0))
      for (const y of [19.665, 23.293])
        victorian(f, k === 2 && i === 3 ? 3.853 : f.m, y, 1.02, 2.193, y > 22)
    if (k === 3 && i === 0) {
      entrance(f, 1.95, floor, '', true)
      pane(f, 1.95, 23.36, 2.151, 1.906, 3)
    }
    if (k === 4 && i === 1) for (const y of [19.662, 23.411]) victorian(f, 2.12, y, 1.08, 2.248, y > 22)
    if (k === 5) {
      if (i === 2) {
        for (const x of [0.879, 2.261]) victorian(f, x, 19.636, 1.179, 2.36)
        crown(f, 1.57, 22.231, 2.978)
        for (const x of [0.871, 2.269]) f.plate(ash, x, 19.272, 0.032, 1.12, 0.157)
      }
      if (i === 1 || i === 3) victorian(f, f.m, 19.636, 0.568, 2.36)
    }
  }
  function cottage(f: Face, i: number) {
    if (i === 2) {
      entrance(f, 6.81, floor, '704')
      pane(f, 2.957, 19.807, 2.604, 1.867, 3)
      if (near) for (let x = 1.78; x < 4.27; x += 0.152) f.plate(0xaaa390, x, 20.729, 0.053, 0.011, 1.821)
      // Curved soffit and paired exterior sconces flank the recessed door.
      for (const s of [-1, 1]) {
        const x = 6.81 + s * 1.584
        f.box(iron, x, 20.873, 0.195, 0.138, 0.383, 0.287)
        f.plate(0xffcf85, x, 20.885, 0.343, 0.114, 0.294, light ?? g)
      }
      for (let k = 0; k < 10; k++) {
        const x = (k - 4.5) * 0.362,
          y = 21.971 - 0.304 * (x / 1.81) ** 2
        f.box(trim, 6.81 + x, y, 0.289, 0.385, 0.143, 0.642, 0, -0.184 * x)
      }
    } else if (!i) {
      for (const x of [1.722, 4.495, 8.571]) sash(f, x, 19.903, 1.632, 1.455, 2)
    } else for (const x of [1.596, 4.363, 7.416, 11.252]) sash(f, x, 19.949, 1.351, 1.491, 2)
  }
  function revival(f: Face, k: number, i: number) {
    if (!k) {
      if (i === 2) {
        entrance(f, 6.94, floor, '706')
        for (const x of [2.606, 4.399, 9.506, 11.222]) sash(f, x, 19.949, 0.948, 2.037)
      } else if (i === 1 || i === 3)
        for (const x of [1.61, 4.792, 8.87, 12.666]) sash(f, x, 20.103, 1.249, 1.819)
    } else if (k === 1 && (!i || i === 3)) sash(f, f.m, 19.951, 1.449, 1.526, 2)
    else if (k === 2 && i === 1) pane(f, f.m, 20.131, 1.378, 1.382, 2)
    else if (k === 3) {
      if (!i) entrance(f, f.m, 16.607)
      if (i === 3 || i === 1) for (const x of [1.737, 4.713]) pane(f, x, 18.358, 1.053, 0.914, 2)
    }
  }
  function guard(f: Face, y: number, c: number, d: number, decorative = false) {
    if (f.length < 0.04) return
    const H = decorative ? 0.647 : 0.842
    for (const h of [0.13, H]) strip(f, c, f.m, y + h, d, f.length, 0.067, 0.081)
    const n = Math.ceil(f.length / (decorative ? 0.394 : near ? 0.179 : 0.416))
    for (let i = 0; i < n; i++) {
      const x = (f.length * (i + 0.5)) / n
      f.plate(c, x, y + H * 0.56, d + 0.03, 0.056, H * 0.87)
      if (decorative && near)
        for (let j = 0; j < 7; j++) {
          const a = (Math.PI * (j + 0.5)) / 7
          f.box(
            c,
            x + 0.176 * Math.cos(a),
            y + 0.394 + 0.177 * Math.sin(a),
            d,
            0.093,
            0.038,
            0.036,
            0,
            a - Math.PI / 2
          )
        }
    }
  }
  function deck(r: Rect, k: number) {
    slab(r, floor - 0.061, 3.14, id === craft ? 0xa77c62 : shadow)
    slab(r, floor, 0.126, id === prairie ? 0xa4a29a : cream)
    for (const [a, b, i] of edges(id, r)) {
      if (i === (id === macken && k ? 2 : 0)) continue
      const f = local(...a, ...b)
      if (id === mcneal || (id === macken && !k) || (id === prairie && !k) || id === craft) {
        // The two historic galleries have open bays. Return the exposed
        // edge of their stone platform with a reveal, no invented balusters.
        f.plate(ash, f.m, floor - 0.17, 0.014, f.length, 0.061)
        if (id === mcneal && i === 2) {
          f.box(trim, f.m, floor + 0.334, -0.154, f.length, 0.68, 0.311)
          f.box(trim, f.m, floor + 0.699, -0.154, f.length, 0.084, 0.349)
        }
      } else guard(f, floor, id === prairie ? iron : trim, -0.061)
    }
  }
  function steps() {
    for (const q of stages)
      if (q.id === id) {
        const f = local(...stageLocal(q, 0, 0), ...stageLocal(q, 1, 0))
        const rise = floor - q.y,
          d = q.d / q.n
        for (let j = 0; j < q.n; j++) {
          const y = stageY(q, j),
            h = y - q.y + 0.305
          f.box(id === craft ? 0xbe9177 : 0xa7a39a, 0, y - h / 2, d * (j + 0.5), q.w, h, d)
          if (near) {
            f.box(cream, 0, y - 0.017, d * (j + 1), q.w + 0.019, 0.033, 0.045)
            if (id === craft)
              for (let x = -q.w * 0.5 + 0.132; x < q.w * 0.5 - 0.04; x += 0.237)
                f.plate(cream, x, y - 0.096, d * (j + 1) + 0.002, 0.011, 0.128)
          }
        }
        for (const t of [-q.w / 2, q.w / 2]) {
          const high = id === prairie || q.side === 0
          const L = Math.hypot(rise, q.d)
          if (!high) {
            f.box(
              id === craft ? 0xc99f80 : ash,
              t,
              floor - rise / 2 - 0.044,
              q.d * 0.5,
              0.128,
              0.321,
              L + 0.074,
              Math.atan(rise / q.d)
            )
            continue
          }
          const c = id === macken ? trim : iron
          f.box(c, t, floor - rise / 2 + 0.861, q.d * 0.5, 0.06, 0.069, L + 0.05, Math.atan(rise / q.d))
          const n = near ? q.n : 1
          for (let j = 0; j <= n; j++)
            f.box(c, t, floor - (rise * j) / n + 0.411, (q.d * j) / n, 0.043, 0.971, 0.049)
        }
      }
  }
  function garden() {
    for (const [w, n, e, s] of walls[id] ?? []) {
      const x = (w + e) / 2,
        v = (n + s) / 2,
        y = ground(...point(x, v))
      if (id === prairie) {
        const f = local(x, s, x, n)
        for (const t of [0, f.length * 0.5, f.length]) f.box(iron, t, y + 0.491, 0, 0.051, 1.134, 0.051)
        for (const h of [0.191, 1.038]) f.box(iron, f.m, y + h, 0, f.length, 0.034, 0.046)
        if (near) {
          for (let t = 0.131; t < f.length; t += 0.173) f.plate(iron, t, y + 0.611, 0.026, 0.014, 0.881)
          for (let j = 1; j <= 4; j++) f.plate(iron, f.m, y + 0.173 * j + 0.178, 0.029, f.length, 0.011)
        }
      } else {
        const H = id === craft ? 0.491 : 1.649
        box(0x354827, x, v, y + H / 2 - 0.14, e - w, s - n, H + 0.201)
        const count = Math.ceil((s - n) / 0.354)
        for (let j = 0; j < count; j++) {
          const z = n + ((s - n) * (j + 0.5)) / count,
            h = H + 0.071 * Math.cos(j * 8)
          box(
            j % 3 === 0 ? 0x526435 : 0x495934,
            x,
            z,
            y + h - 0.165,
            e - w + 0.054,
            (s - n) / count + 0.012,
            0.311
          )
          if (near) box(j % 2 ? 0x425631 : 0x536831, e - 0.055, z, y + h * 0.5, 0.189, 0.282, h * 0.691)
        }
      }
    }
  }
  function columns() {
    for (const [u, v] of pillars[id] ?? []) {
      const h = id === mcneal ? 23.23 : id === prairie ? 21.04 : 22.51,
        w = id === mcneal ? 0.264 : id === prairie ? 0.431 : 0.164
      box(trim, u, v, (floor + h) / 2, w, w, h - floor)
      if (id === prairie) continue
      box(trim, u, v, h - 0.179, w + 0.206, w + 0.206, 0.237)
      box(trim, u, v, floor + 0.438, w + 0.173, w + 0.173, 0.875)
      box(trim, u, v, floor + 0.898, w + 0.239, w + 0.239, 0.094)
      if (near) {
        for (const y of [floor + 0.113, floor + 0.783, h - 0.33, h - 0.106])
          box(cream, u, v, y, w + 0.21, w + 0.21, 0.066)
        if (id === macken) {
          const front = local(u + w / 2, v + 1, u + w / 2, v - 1)
          front.plate(ash, 1, floor + 0.45, 0.09, 0.182, 0.485)
          front.plate(trim, 1, floor + 0.45, 0.095, 0.126, 0.423)
          corbel(front, 1, h - 0.067, 0.015)
        }
      }
    }
    if (id === mcneal) {
      box(trim, -733.87, 594.39, 23.008, 0.458, 13.227, 0.449)
      box(cream, -733.89, 594.39, 23.23, 0.762, 13.279, 0.092)
      box(ash, -733.89, 594.39, 22.788, 0.538, 13.279, 0.062)
    }
  }
  function octagon() {
    const upper = baySection(1)
    g.cap(
      upper.map((p) => point(...p)),
      29.07,
      0x939590
    )
    for (let i = 0; i < 3; i++) {
      const a = bay[i],
        b = bay[i + 1],
        f = local(...a, ...b)
      wall(f, floor, 26.72)
      for (const y of [19.682, 23.433]) victorian(f, f.m, y, 1.07, 2.274, y > 22)
      g.quad(at(...a, 26.72), at(...b, 26.72), at(...upper[i + 1], 29.07), at(...upper[i], 29.07), tin)
      f.box(trim, f.m, 26.602, 0, f.length, 0.231, 0.142)
      if (near) corbel(f, 0.194, 26.424, 0.085)
    }
    const f = local(...bay[1], ...bay[2])
    dormer(f, f.m)
  }
  function dormer(f: Face, x: number) {
    f.box(trim, x, 27.562, -0.38, 0.942, 1.571, 0.794)
    f.plate(glass, x, 27.516, 0.028, 0.687, 1.096)
    radial(f, glass, x, 28.064, 0.029, 0.344, 0.249, true)
    f.plate(trim, x, 27.621, 0.034, 0.041, 1.348)
    f.plate(trim, x, 27.763, 0.035, 0.689, 0.053)
    for (const s of [-1, 1])
      f.box(trim, x + s * 0.286, 28.342, -0.338, 0.709, 0.119, 0.889, 0, -s * 0.566)
  }
  function mackenDetail() {
    octagon()
    const east = local(-736.03, 632.05, -736.03, 623.88)
    for (const v of dormers) dormer(east, 632.05 - v)
    if (near) {
      for (let v = 624.07; v < 632; v += 0.792) {
        box(trim, -735.893, v, 26.403, 1.203, 0.084, 0.161)
        box(trim, -736.271, v, 26.209, 0.349, 0.082, 0.371)
      }
    }
    const f = local(-732.99, 622.26, -732.99, 619.1)
    radial(f, trim, f.m, 27.794, 0.124, 0.474, 0.474)
    radial(f, glass, f.m, 27.794, 0.128, 0.348, 0.348)
    f.plate(trim, f.m, 27.794, 0.134, 0.073, 0.745)
    f.plate(trim, f.m, 27.794, 0.135, 0.745, 0.073)
    for (const s of [-1, 1]) f.box(trim, f.m + s * 0.393, 26.992, 0.163, 0.861, 0.099, 0.11, 0, s * 0.518)
    for (const i of [2, 4]) {
      const [r, , h] = stacks[i],
        p = ring(id, r)
      for (let k = 0; k < 4; k++) {
        if (k === (i === 2 ? 0 : 1)) continue
        const front = face(g, p, k)
        guard(front, h, trim, -0.079, true)
        for (let x = 0.113; x < front.length; x += 0.523)
          front.box(trim, x, h - 0.322, -0.182, 0.082, 0.108, 0.476, 0.721)
      }
    }
    // On the street the mansard shingles stay red below the shallow
    // metal cap. Alternate the exposure width on the long east face.
    if (near) {
      const f = east
      for (let k = 1; k < 13; k++) {
        const y = 26.72 + k * 0.179,
          d = (-k * 0.179 * 0.72) / 2.35 + 0.011
        for (let x = 0.776 + (k % 2) * 0.109; x < f.length - 0.635; x += 0.228) {
          const p = (r: number, h: number) => f.at(x + r, y + h, d - (h * 0.72) / 2.35)
          g.quad(p(-0.112, 0), p(0.112, 0), p(0.071, 0.053), p(-0.071, 0.053), 0x843739)
        }
      }
    }
  }
  function skylights() {
    const [[, , e], [u], y, h] = roofs[1]
    for (const v of [609.04, 611.31]) {
      const corner = (x: number, t: number, offset: number) =>
        at(x, v + t, y + ((h - y) * (e - x)) / (e - u) + offset)
      const pane = (w: number, offset: number, c: number) => {
        const x = -735.67 - w,
          X = -735.67 + w
        g.quad(
          corner(x, -w, offset),
          corner(x, w, offset),
          corner(X, w, offset),
          corner(X, -w, offset),
          c
        )
      }
      pane(0.537, 0.052, iron)
      pane(0.453, 0.069, 0x566768)
      pane(0.399, 0.077, 0x344549)
    }
  }
  function cornice(r: Rect, y: number, h: number, k: number) {
    if (id === prairie && k === 0) {
      slab(r, y + 0.147, 0.147, shadow)
      slab(r, h, 0.09, tin)
      for (let i = 1; i < 4; i++) {
        const f = face(g, ring(id, r), i)
        f.plate(finish, f.m, (h + y) / 2, 0, f.length, h - y)
        if (i === 2) for (const x of [1.667, 4.942]) pane(f, x, 22.021, 2.804, 1.534, 2, true)
        if (i === 3) pane(f, f.m, 22.173, 1.171, 1.393, 1, true)
      }
    } else if (id === craft) {
      slab(r, h, h - y, trim)
      slab(r, h, 0.107, ash)
    } else {
      slab(r, h, h - y, id === macken && k === 6 ? 0x616c6b : trim)
      slab(r, h - 0.023, 0.064, ash)
    }
  }
  skirt()
  for (const [k, [r, h]] of wing.entries()) {
    const p = ring(id, r)
    g.cap(p, h - 0.002, shadow)
    for (let i = 0; i < 4; i++) {
      const f = face(g, p, i)
      wall(f, id === mcneal && k === 3 ? 16.607 : floor, h)
      if (id === prairie) foursquare(f, k, i)
      if (id === macken) mackenWall(f, k, i)
      if (id === craft) cottage(f, i)
      if (id === mcneal) revival(f, k, i)
    }
  }
  const topCover =
    id === macken
      ? ninthDetails(
          b,
          g,
          ground,
          near,
          light,
          { ...plans[id], tin: 0x99a19e },
          groundPoint,
          align,
          ring,
          { noVent: true, seams: true }
        ).roof
      : roof
  for (const [k, R] of roofs.entries()) {
    if (id === macken && k >= 3 && k < 7) topCover(R, k)
    else roof(R, k)
  }
  for (const [k, [r, y, h]] of stacks.entries()) cornice(r, y, h, k)
  for (const [k, r] of porches.entries()) deck(r, k)
  columns()
  if (id === macken) mackenDetail()
  if (id === craft) skylights()
  steps()
  garden()
  probeWindows(g, start, probe)
}
