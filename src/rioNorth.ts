import type { Building } from './world'
import type { Batch, V } from './mesh'
import { avenue as a } from './avenuePlan'
import { wall, type Face } from './frontage'
import {
  at,
  arch,
  face,
  level,
  mechanical,
  pier,
  shelf,
  stone,
  windows,
  iron,
  cream,
  sand,
  silver,
  steel,
  pearl,
  glass,
  slate,
  type Pass,
  type Ground,
  type Plates,
} from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { craftsman, duplex, office, porches, quarters, rioNorthPlates, shed } from './rioNorthPlan'

const white = 0xf6f4f0,
  charcoal = 0x303238,
  bronze = 0x524739,
  brick = 0xb68e73
function triangle(g: Batch, c: number, A: V, B: V, C: V) {
  const i = g.pos.length / 3
  for (const pt of [A, B, C]) g.vertex(...pt, c)
  g.idx.push(i, i + 1, i + 2)
}
function course(o: Pass, A: V, B: V, C: V, D: V) {
  const n = o.near ? Math.max(1, Math.ceil((C[1] - A[1]) / 0.238)) : 1
  function pt(a: V, b: V, i: number): V {
    const t = i / n
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
  }
  for (let i = 0; i < n; i++)
    o.g.quad(pt(A, D, i), pt(B, C, i), pt(B, C, i + 1), pt(A, D, i + 1), 0x5a5553, 1, 1, 0.874)
}
function sash(f: Face, x: number, y: number, w: number, h: number, near: boolean, n = 1, c = cream) {
  f.plate(c, x, y + h / 2, 0.051, w + 0.168, h + 0.187)
  windows(f, glass, x, w, y, y + h, 0.064, n, 2, Math.floor(x * 31))
  if (!near) return
  f.plate(c, x, y + h * 0.51, 0.092, w, 0.047)
  for (let j = 1; j < n; j++) f.plate(c, x + w * (j / n - 0.5), y + h / 2, 0.089, 0.076, h)
  shelf(f, c, x, w + 0.225, y - 0.093, 0.103, 0.167)
}

function transport(o: Pass, P: Plates) {
  const {
    b: { p },
    g,
    near,
    ground,
    light,
  } = o
  for (const [ring, , top] of P.slice(0, 2)) g.cap(ring, top, slate)
  for (const section of P.slice(2)) mechanical(o, section)
  const step = wall(g, P[0][0][2], p[4], 0)
  step.plate(pearl, step.m, 35.76, 0, step.length, 0.3)
  const wheat = 0xcebc94
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    stone(f, wheat, 24.82, 35.92, true)
    shelf(f, cream, f.m, f.length, 35.683, 0.238, 0.276)
    shelf(f, pearl, f.m, f.length, 35.526, 0.117, 0.178)
    f.plate(pearl, f.m, 27.092, 0.041, f.length, 2.939)
    if (i === 3) continue
    const front = i === 0,
      n = front ? 5 : i === 1 || i === 5 ? 6 : i === 2 ? 4 : 2
    const pitch = f.length / n
    if (front) {
      shelf(f, sand, f.m, f.length, 31.968, 0.231, 0.104)
      shelf(f, cream, f.m, f.length, 32.147, 0.12, 0.256)
    }
    for (let j = 0; j < n; j++) {
      const x = pitch * (j + 0.5)
      if (front && j === 2) {
        const floor = level(f, x, ground)
        windows(f, glass, x, 3.886, floor - 0.141, 30.514, 0.086, 3)
        arch(f, x, 30.507, 1.943, 0.616, 0.166, 0.103, sand, near ? 24 : 10)
        for (const d of [-1, 1]) {
          const l = x + d * 0.578
          f.plate(silver, l, 29.754, 0.128, 0.084, 2.727)
          f.plate(cream, l, 29.639, 0.141, 1.148, 0.069)
          if (near) f.box(steel, l + 0.363 * d, 29.194, 0.196, 0.051, 0.371, 0.106)
        }
        if (light && near) f.plate(0xffdda1, x, 31.256, 0.168, 1.18, 0.075, light)
      } else {
        const width = front ? 2.849 : 1.133
        const sill = front ? 28.876 : i === 1 ? 28.77 : 28.483
        sash(f, x, sill, width, front ? 2.257 : 1.908, near, front ? 3 : 1, silver)
        if (front) f.plate(white, x, 30.542, 0.112, width, 0.137)
      }
      const upper = front ? 2.446 : 1.028
      sash(f, x, 32.744, upper, 1.927, near, front ? 2 : 1, cream)
      if (front || i === 1) {
        for (const [y, w] of [
          [31.291, front ? 3.242 : 1.418],
          [34.852, upper + 0.553],
        ]) {
          if (!front && y > 34) continue
          if (front && j === 2 && y < 32) continue
          f.box(pearl, x, y, 0.407, w, 0.065, 0.935, 0.395)
          if (near)
            for (const sign of [-1, 1])
              f.box(silver, x + w * 0.45 * sign, y - 0.079, 0.345, 0.049, 0.038, 0.793, 0.442)
        }
        if (front && j) pier(f, wheat, pitch * j, 0.331, 27.403, 32.029, 0.188)
      }
    }
    if (near && front) {
      for (let j = 0; j < 47; j++)
        f.box(cream, (f.length * (j + 0.5)) / 47, 35.486, 0.177, 0.159, 0.188, 0.128)
    }
  }
}

function apartment(o: Pass, P: Plates) {
  const {
    b: { p },
    g,
    ground,
    near,
    light,
  } = o
  const [crown, deck, top] = P[1]
  g.cap(p, deck!, steel)
  g.cap(crown, top, pearl)
  function pane(f: Face, t: number, y: number, w: number, h: number, shade: boolean) {
    f.plate(charcoal, t, y + h / 2, 0.035, w + 0.128, h + 0.142)
    windows(f, 0x344957, t, w, y, y + h, 0.052, 1, 1, Math.floor(t * 27 + y))
    if (!shade) return
    // Deep grey L-shaped eyebrows throw a shadow on the white stucco.
    if (near) {
      f.box(steel, t, y + h + 0.105, 0.287, w + 0.243, 0.061, 0.631)
      f.box(steel, t - w / 2 - 0.093, y + h / 2, 0.282, 0.057, h + 0.242, 0.604)
      f.plate(iron, t, y + h - 0.335, 0.075, w, 0.068)
    } else {
      shelf(f, steel, t, w + 0.193, y + h + 0.07, 0.063, 0.49)
    }
  }
  // Four residential levels above a glazed shopfront. The northeast
  // apartment is cut back to a shared terrace at the highest level.
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    f.plate(white, f.m, (deck! + 21) / 2, 0, f.length, deck! - 21)
    const street = i === 3
    if (street) {
      for (const s of [-1, 1]) {
        const cx = f.m + s * 6.208
        for (let j = 0; j < 3; j++) {
          const t = cx + (j - 1) * 3.135
          const y = level(f, t, ground)
          windows(f, glass, t, 2.492, y - 0.22, 27.119, 0.067, 2)
          if (near) {
            f.plate(iron, t, (27.119 + y) / 2, 0.096, 0.069, 27.21 - y)
            f.box(silver, t, 27.123, 0.537, 2.636, 0.084, 1.154)
            for (const sign of [-1, 1])
              f.box(iron, t + 1.064 * sign, 27.367, 0.466, 0.036, 0.032, 1.062, 0.403)
          }
        }
      }
      const y = level(f, f.m, ground)
      windows(f, glass, f.m, 2.828, y - 0.183, 38.624, 0.086, 2, 4)
      f.plate(iron, f.m, (y + 38.624) / 2, 0.128, 0.067, 38.62 - y)
      for (const h of [26.806, 27.229, 31.018, 34.248, 37.409])
        f.plate(steel, f.m, h, 0.141, 2.898, 0.109)
      if (near) {
        const address = f.m - 2.087
        for (const i of [-2, -1]) f.plate(iron, address + i * 0.099, 27.756, 0.032, 0.028, 0.142)
        for (const i of [0, 1]) {
          const x = address + i * 0.119
          for (const side of [-1, 1]) {
            f.plate(iron, x + 0.04 * side, 27.756, 0.031, 0.021, 0.148)
            f.plate(iron, x, 27.756 + 0.062 * side, 0.031, 0.084, 0.019)
          }
          if (i) f.plate(iron, x, 27.756, 0.031, 0.078, 0.019)
        }
      }
      if (light && near) f.plate(0xffe5ae, f.m, 26.783, 0.148, 2.49, 0.059, light)
      shelf(f, iron, f.m, f.length, 27.253, 0.093, 0.261)
    }
    if (i === 6) windows(f, glass, f.m, f.length - 0.264, 25.42, 38.615, 0.067, 2, 4)
    if (i === 2) {
      for (let j = 0; j < 7; j++) {
        const x = ((j + 0.5) * f.length) / 7
        for (let k = 0; k < 9; k++) f.plate(steel, x, 25.07 + 0.153 * k, 0.056, 3.749, 0.081)
      }
    }
    if (near) for (const y of [31.034, 34.274, 37.493]) f.plate(0xd6d9d6, f.m, y, 0.012, f.length, 0.028)
  }
  for (let j = 0; j < crown.length; j++) {
    const f = face(g, crown, j)
    f.plate(white, f.m, (deck! + top) / 2, 0, f.length, top - deck!)
    shelf(f, silver, f.m, f.length, top - 0.086, 0.086, 0.09)
    if (j === 4 || j === 5) {
      const w = f.length - 0.391
      windows(f, glass, f.m, w, 39.402, 41.709, 0.024, 3)
      if (near)
        for (let k = 1; k < 3; k++) f.plate(iron, f.m + w * (k / 3 - 0.5), 40.553, 0.071, 0.068, 2.311)
    }
    if (j === 3) {
      const cx = face(g, p, 3).m
      windows(f, glass, cx, 2.828, 38.613, 40.543, 0.086, 2)
      f.plate(iron, cx, 39.563, 0.127, 0.067, 1.959)
    }
  }
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    if (i === 6) continue
    const n = [6, 6, 12, 6, 6, 3, 0, 3][i]
    for (let j = 0; j < n; j++) {
      const t =
        i === 3
          ? f.m + (j < 3 ? -1 : 1) * [9.33, 6.2, 3.07, 3.07, 6.2, 9.33][j]
          : ((j + 0.5) * f.length) / n
      for (let k = 0; k < 4; k++) {
        if (k === 3 && ((i === 3 && j >= 3) || (i === 4 && j < 2))) continue
        pane(f, t, 28.715 + 3.213 * k, i === 3 ? 0.889 : 1.096, 1.581, i === 3)
      }
    }
  }
  if (near) {
    const deckEdge = wall(g, crown[4], p[4], 0)
    // Timber terrace table with paired benches and dark metal feet.
    for (const s of [-1, 0, 1]) {
      const d = -3.182 + s * 1.041,
        top = s ? 39.058 : 39.393,
        W = s ? 0.426 : 1.013
      deckEdge.box(0x805638, 3.29, top, d, 3.067, 0.072, W)
      for (const r of [-1, 1]) {
        const t = 3.29 + r * 1.17
        for (const k of [-1, 1])
          deckEdge.box(iron, t, (38.63 + top) / 2, d + k * W * 0.367, 0.055, top - 38.63, 0.055)
      }
    }
  }
  // Parapet and trailing grasses on the two open terrace faces.
  for (const [A, B] of [
    [crown[4], p[4]],
    [p[4], crown[6]],
  ]) {
    const f = wall(g, A, B, 0)
    pier(f, white, f.m, f.length, 38.617, 39.117, 0.083)
    for (const y of [39.29, 39.521, 39.759]) f.plate(steel, f.m, y, 0.056, f.length, 0.054)
    if (near) {
      f.box(slate, f.m, 38.872, -0.254, f.length, 0.484, 0.498)
      const count = Math.ceil(f.length / 0.173)
      for (let k = 0; k < count; k++) {
        const t = (f.length * (k + 0.5)) / count,
          h = 0.372 + 0.854 * Math.cos(k * 1.802) ** 2
        const plant = [0x77794f, 0x52653f, 0x889477][k % 3],
          sway = 0.138 * Math.cos(2.831 * k)
        g.quad(
          f.at(t - 0.125, 39.256, 0.102),
          f.at(t + 0.137, 39.256, 0.108),
          f.at(t + sway + 0.054, 39.247 - h, 0.157),
          f.at(t + sway - 0.041, 39.247 - h, 0.162),
          plant
        )
        g.quad(
          f.at(t - 0.128, 39.258, 0.104),
          f.at(t + 0.127, 39.251, 0.097),
          f.at(t + 0.129, 39.352 + sway, -0.402),
          f.at(t - 0.113, 39.327 + sway, -0.387),
          plant
        )
        if (k % 6 === 0) f.box(steel, t, 39.447, 0.018, 0.046, 0.675, 0.044)
      }
    }
  }
}

function porch(o: Pass, index: number) {
  const { g, near } = o
  const { left, right, front, back, door, w, y, n, rise, run } = porches[index]
  const c = index ? pearl : brick
  const f = wall(g, a(right, front), a(left, front), 0),
    t = right - door
  const full = right - left,
    depth = back - front
  f.box(c, full / 2, y - 0.88, -depth / 2, full, 1.76, depth)
  f.box(cream, full / 2, y - 0.048, -depth / 2, full, 0.1, depth)
  for (let j = 0; j < n; j++) {
    const z = (run * (j + 0.5)) / n,
      h = y - rise * (j + 1)
    f.box(0xb2abad, t, h - 0.63, z, w, 1.26, run / n)
    for (const s of [-1, 1]) {
      f.box(c, t + s * (w / 2 + 0.087), h - 0.438, z, 0.174, 1.153, run / n)
      if (index && near) f.box(iron, t + s * (w / 2 + 0.087), h + 0.387, z, 0.058, 0.806, 0.058)
    }
  }
  const beam = index ? 29.41 : 28.53
  for (const s of [-1, 1]) {
    const x = s < 0 ? 0.325 : full - 0.325,
      a = t + (s * w) / 2
    const d = index ? 0.483 : 0.562
    f.box(c, x, (beam + y) / 2, -0.274, d, beam - y, d)
    f.box(c, x, y + 0.48, -0.274, 0.673, 0.965, 0.693)
    f.box(cream, x, y + 0.99, -0.274, 0.73, 0.098, 0.731)
    if (index && near)
      f.box(
        bronze,
        a + s * 0.087,
        y + 0.501,
        run / 2,
        0.074,
        0.075,
        Math.hypot(run, n * rise),
        Math.atan2(n * rise, run)
      )
    const span = Math.abs(a - x),
      middle = (a + x) / 2
    f.box(c, middle, y + 0.391, -0.144, span, 0.782, 0.317)
    f.box(pearl, middle, y + 0.821, -0.144, span + 0.034, 0.088, 0.356)
    f.box(c, x + s * 0.136, y + 0.393, -depth / 2, 0.264, 0.784, depth)
    f.box(pearl, x + s * 0.136, y + 0.812, -depth / 2, 0.307, 0.081, depth)
  }
  const rear = wall(g, a(right, back - 0.14), a(left, back - 0.14), 0)
  rear.plate(c, full / 2, (beam + y) / 2, 0.014, full, beam - y)
  const W = index ? 1.538 : 1.014
  rear.plate(0x33312f, t, y + 1.211, 0.062, W + 0.183, 2.496)
  windows(rear, glass, t, 0.764 * W, y + 1.088, y + 2.238, 0.079, index ? 2 : 1, 1)
  if (near) rear.box(silver, t + 0.38 * W, y + 1.043, 0.143, 0.076, 0.094, 0.103)
  if (!index) {
    for (const sign of [-1, 1]) sash(rear, t + 2.046 * sign, y + 0.881, 1.817, 1.725, near, 2, bronze)
    rear.plate(iron, t + 1.024, y + 1.38, 0.118, 0.387, 0.591)
  } else sash(rear, t - 1.651, y + 0.927, 0.854, 1.589, near)
}

function houses(o: Pass, P: Plates) {
  const { g, b, near } = o
  const old = b.id === duplex,
    index = old ? 1 : 0
  const [p, , Y] = P[0]
  const { left, right, front, back } = porches[index]
  const c = old ? 0xc0c5cb : 0xb49580
  g.cap(p, Y, c)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    if (old) {
      f.plate(c, f.m, (Y + 23) / 2, 0, f.length, Y - 23)
      if (near)
        for (let i = 0; i < 22; i++) f.plate(0xadb1b4, f.m, 26.023 + i * 0.173, 0.011, f.length, 0.017)
    } else stone(f, c, 23, Y, true)
    f.plate(pearl, f.m, 25.099, 0.02, f.length, old ? 2.56 : 1.631)
    if (j === p.length - 1 || (old && j === p.length - 2)) continue
    if (old && j === 1) sash(f, f.m, 27.057, 2.62, 2.083, near, 3, white)
    if (old && j === 13) {
      sash(f, f.m, 27.291, 2.414, 1.811, near, 3, white)
      if (near) for (let k = 0; k < 9; k++) f.plate(cream, f.m, 27.356 + 0.073 * k, 0.113, 2.409, 0.044)
    }
    if (old && j === 2) sash(f, f.m, 27.508, 1.01, 1.582, near, 1, white)
    if (f.length < 5.8) continue
    const n = Math.max(2, Math.floor(f.length / 3.485))
    for (let i = 0; i < n; i++) {
      const x = (f.length * (i + 0.5)) / n
      sash(
        f,
        x,
        old ? 27.259 : 26.712,
        old ? 1.26 : 1.166,
        old ? 2.03 : 1.644,
        near,
        old ? 1 : 2,
        old ? white : bronze
      )
    }
    shelf(f, old ? white : bronze, f.m, f.length, Y - 0.154, 0.166, 0.32)
  }
  porch(o, index)
  const frontFace = wall(g, a(right, front), a(left, front), 0)
  if (near) {
    const digits = old ? ['acdefg', 'abcdef', 'acdfg'] : ['acdefg', 'abcdef', 'abcdg']
    for (const [j, strokes] of digits.entries()) {
      const x = frontFace.m + 0.178 * (j - 1),
        y = Y - 0.161
      for (const [k, bar] of ['a', 'g', 'd'].entries())
        if (strokes.includes(bar)) frontFace.plate(iron, x, y + 0.071 * (1 - k), 0.139, 0.109, 0.022)
      for (const [k, bar] of ['b', 'c', 'e', 'f'].entries())
        if (strokes.includes(bar))
          frontFace.plate(
            iron,
            x + (k < 2 ? 0.05 : -0.05),
            y + (k === 0 || k === 3 ? 0.036 : -0.036),
            0.139,
            0.022,
            0.077
          )
    }
  }
  const w = right - left,
    t = w / 2,
    peak = old ? 31.25 : 31.185
  const A = frontFace.at(-0.31, Y, 0.278),
    B = frontFace.at(w + 0.31, Y, 0.278),
    C = frontFace.at(t, peak, 0.278)
  triangle(g, c, A, B, C)
  const apex = frontFace.at(t, peak, -(back - front) - 2)
  for (const [s, end] of [
    [-1, A],
    [1, B],
  ] as const) {
    const bottom = frontFace.at(t + s * (t + 0.31), Y, -(back - front) - 2)
    course(o, end, bottom, apex, C)
    const rise = peak - Y,
      span = t + 0.31
    frontFace.box(
      old ? white : bronze,
      t + (s * span) / 2,
      (peak + Y) / 2,
      0.309,
      Math.hypot(span, rise),
      0.163,
      0.106,
      0,
      -s * Math.atan2(rise, span)
    )
    if (near && !old) frontFace.box(bronze, t + s * 1.86, 29.837, 0.268, 0.111, 0.806, 0.216)
  }
  frontFace.box(
    old ? white : cream,
    t,
    Y - 0.157,
    -(back - front) / 2,
    w + 0.17,
    0.314,
    back - front + 0.265
  )
  if (old) {
    frontFace.plate(bronze, t, 30.492, 0.31, 1.068, 0.341)
    if (near)
      for (let j = 0; j < 4; j++) frontFace.plate(silver, t, 30.373 + j * 0.076, 0.321, 1.056, 0.037)
    const high = at(-651.27, 126.98, 33.53),
      tail = at(-651.22, 131.38, 33.53)
    const nw = at(-657.87, 119.83, 29.91),
      ne = at(-645.12, 119.83, 29.91),
      sw = at(-657.5, 137.44, 29.91),
      se = at(-644.95, 137.44, 29.91)
    triangle(g, slate, nw, ne, high)
    triangle(g, slate, sw, se, tail)
    course(o, nw, sw, tail, high)
    course(o, se, ne, high, tail)
  } else {
    arch(frontFace, t, 29.446, 0.654, 0.61, 0.098, 0.319, bronze)
    if (near)
      for (let j = -2; j <= 2; j++) {
        const angle = j * 0.511
        frontFace.box(
          bronze,
          t + 0.302 * Math.sin(angle),
          29.446 + 0.302 * Math.cos(angle),
          0.341,
          0.033,
          0.62,
          0.025,
          0,
          -angle
        )
      }
    // Transverse gable ties into the longitudinal ridge at the eaves.
    const q = at(-636.62, 128.023, 31.494),
      r = at(-636.56, 132.685, 31.68)
    const se = at(-630.82, 137.433, 28.79),
      sw = at(-642.311, 137.433, 28.79)
    course(o, at(-642.312, 121.176, 28.79), sw, r, q)
    course(o, se, at(-630.82, 121.176, 28.79), q, r)
    triangle(g, slate, se, sw, r)
    const north = at(-636.56, 123.38, 31.185)
    triangle(g, slate, at(-642.312, 121.176, 28.79), at(-630.82, 121.176, 28.79), q)
    triangle(g, slate, north, q, at(-641.474, 123.38, 28.79))
    triangle(g, slate, north, q, at(-631.573, 123.38, 28.79))
    const east = at(-630.801, 128.023, 31.494),
      west = at(-642.329, 128.023, 31.494)
    for (const v of [122.534, 133.512])
      course(o, at(-642.329, v, 28.79), at(-630.801, v, 28.79), east, west)
    for (const u of [-630.801, -642.329])
      triangle(g, c, at(u, 122.534, 28.79), at(u, 133.512, 28.79), at(u, 128.023, 31.494))
  }
}
function store(o: Pass) {
  const {
    g,
    b: { p },
    near,
  } = o
  for (let i = 0; i < 4; i++) {
    const f = face(g, p, i)
    f.plate(0x9c9082, f.m, 26.913, 0, f.length, 3.026)
    if (i === 2) {
      f.plate(steel, f.m, 27.226, 0.042, 1.194, 2.117)
      windows(f, glass, f.m, 0.688, 27.225, 27.937, 0.053, 2)
    }
    if (near)
      for (let k = 1; k < 13; k++) f.plate(0xb9ad9e, (k * f.length) / 13, 27.227, 0.021, 0.023, 2.293)
  }
  const q = p.map(([x, z]): V => [x, 28.413, z])
  const mid = (i: number, j: number): V => [(p[i][0] + p[j][0]) / 2, 28.867, (p[i][1] + p[j][1]) / 2]
  const A = mid(0, 3),
    B = mid(1, 2)
  triangle(g, putty, q[0], q[3], A)
  triangle(g, putty, q[1], q[2], B)
  course(o, q[0], q[1], B, A)
  course(o, q[3], q[2], B, A)
}
const putty = 0x89837b
export function rioNorth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const o = { b, g, ground, near, light },
    P = rioNorthPlates(b),
    start = g.uv.length
  if (b.id === quarters) apartment(o, P)
  if (b.id === office) transport(o, P)
  if (b.id === craftsman || b.id === duplex) houses(o, P)
  if (b.id === shed) store(o)
  probeWindows(g, start, probe)
}
