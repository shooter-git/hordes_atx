import { lettering } from './rioLetters'
import { avenue } from './avenuePlan'
import { wall, type Face } from './frontage'
import {
  at,
  cream,
  face,
  glass,
  iron,
  mechanical,
  parking,
  pearl,
  pier,
  sand,
  shelf,
  shop,
  slate,
  steel,
  stone,
  windows,
  type Pass,
  type Plates,
} from './lavacaDetails'
const ice = 0xdddeda,
  charcoal = 0x353438
function glazing(
  f: Face,
  x: number,
  w: number,
  y: number,
  Y: number,
  n: number,
  seed: number,
  near: boolean
) {
  windows(f, 0x334758, x, w, y, Y, 0.054, n, 1, seed)
  if (near) {
    for (let j = 0; j <= n; j++)
      f.plate(iron, x + (j / n - 0.5) * w, (Y + y) * 0.5, 0.095, 0.078, Y - y)
    f.plate(iron, x, y + 0.115, 0.113, w, 0.181)
    f.plate(steel, x, Y - 0.38, 0.115, w, 0.061)
  }
}
// 701 Rio. The two windows in each white frame span four office levels.
// The ground floor steps back at the south-west corner beneath a timber soffit.
export function workplace(o: Pass, q: Plates) {
  const { b, g, near } = o,
    top = q[0][2],
    base = 22.054
  const low = [
    b.p[0],
    b.p[1],
    avenue(-701.67, 644.6),
    avenue(-698.61, 644.6),
    avenue(-698.58, 653.41),
    avenue(-682.07, 653.67),
    avenue(-682.07, 657.27),
    b.p[3],
  ]
  if (o.displayOnly) {
    for (const i of [4, 6]) {
      const f = face(g, low, i)
      shop(o, f, f.m, f.length - 0.62, base - 0.16, i === 4 ? 4 : 7, 32 + i)
    }
    return
  }
  low.forEach((_, i) => {
    const f = face(g, low, i)
    if (i === 4 || i === 6) {
      stone(f, charcoal, 15.61, base, true)
      shop(o, f, f.m, f.length - 0.62, base - 0.16, i === 4 ? 4 : 7, 32 + i)
    } else if (i === 3 || i === 1) {
      stone(f, charcoal, 15.92, base, true)
      const count = i === 1 ? 6 : 2,
        w = f.length / count
      for (let j = 0; j < count; j++)
        glazing(f, w * (j + 0.5), w - 0.49, 17.58, base - 0.26, 3, 23 + 3 * j, near)
    } else stone(f, 0x64534b, 16.6, base, true)
  })
  g.cap(b.p, base, 0xab7854)
  b.p.forEach((_, i) => {
    const f = face(g, b.p, i),
      n = i % 2 ? 5 : 8,
      pitch = f.length / n
    stone(f, i === 0 || i === 3 ? 0xbdbbb5 : ice, base, top, true)
    f.box(charcoal, f.m, base + 0.12, -0.014, f.length, 0.368, 0.236)
    for (let j = 0; j < n; j++) {
      const openLeft = i === 2 && j === 0,
        openRight = i === 1 && j === n - 1
      const w = pitch - (openLeft || openRight ? 0.684 : 1.368),
        t = (j + 0.5) * pitch + (openLeft ? -0.342 : openRight ? 0.342 : 0)
      if (i === 0 && (j === 1 || j === 5)) continue
      for (let k = 0; k < 4; k++) {
        const y = base + 0.673 + k * 4.02
        glazing(f, t, w, y, y + 3.94 - (k === 1 ? 0.633 : 0), 6, 21 * j + k, near)
        if (k === 0 || k === 2) f.plate(iron, t, y + 3.82, 0.142, w, 0.37)
      }
      if (!openLeft)
        pier(
          f,
          i === 0 || i === 3 ? 0xbdbbb5 : ice,
          t - w * 0.5 - 0.385,
          0.744,
          base + 0.386,
          top - 0.378,
          0.217
        )
    }
    shelf(f, 0xa6a19c, f.m, f.length, top - 0.14, 0.152, 0.157)
  })
  g.cap(b.p, top, 0x848380)
  // Corner courtyard planter and the diagonal bronze screen.
  const f = face(g, b.p, 2)
  f.box(0x60514b, 6.06, 17.56, -0.76, 11.86, 0.954, 1.37)
  if (near) lettering(f, '701', 2.52, 17.674, -0.069, 0.467, 0xf7d8a4, o.light)
  f.box(0x444d2c, 6.06, 18.07, -0.76, 11.56, 0.107, 1.11)
  for (let i = 0; i < 11; i++)
    g.oval(
      i % 2 ? 0x5c712e : 0x525e36,
      ...f.at(0.719 + i * 1.03, 18.31, -0.67),
      0.566,
      0.383,
      0.516,
      i,
      0,
      0.03,
      true
    )
  for (const x of [1.06, 9.54, 17.49]) f.box(0x7c6858, x, 19.46, -1.18, 0.819, 5.21, 0.916)
  if (near) {
    for (let i = 0; i < 9; i++) {
      const x = 3.19 + i * 0.723
      f.box(0xb59469, x, 20.05, -1.72, 0.067, 3.95, 0.104)
      for (let j = 0; j < 4; j++)
        f.box(
          0xbb9761,
          x + 0.356,
          18.58 + j * 0.975,
          -1.709,
          0.061,
          1.23,
          0.076,
          0,
          (i + j) % 2 ? 0.633 : -0.633
        )
    }
    for (let i = 0; i < 16; i++)
      f.box(0x735038, 9.43, base - 0.073, -0.25 - i * 0.208, 18.77, 0.099, 0.049)
    if (o.light)
      for (let i = 0; i < 7; i++)
        o.light.box(0xffda99, ...f.at(1.59 + 2.48 * i, base - 0.142, -2.28), 0.197, 0.046, 0.194)
  }
  mechanical(o, q[1], steel)
}
function balcony(f: Face, x: number, y: number, w: number, c: number, near: boolean, d = 1.06) {
  f.box(c, x, y - 0.084, d * 0.51, w, 0.201, d)
  f.plate(iron, x, y + 0.874, d, w, 0.066)
  f.plate(steel, x, y + 0.204, d, w, 0.049)
  for (const s of [-1, 1]) {
    const t = x + s * w * 0.472
    f.plate(iron, t, y + 0.45, d, 0.071, 0.88)
    if (near) f.box(iron, t, y + 0.884, d * 0.495, 0.069, 0.066, d)
  }
  if (near)
    for (let j = 1; j <= 8; j++) f.plate(steel, x + w * (j / 9 - 0.5), y + 0.531, d, 0.031, 0.653)
}
function deck(o: Pass, u: number, v: number, w: number, d: number, y: number, c: number) {
  const { g, near } = o
  g.box(cream, ...at(u, v, y + 0.032), w + 0.24, 0.169, d + 0.26, -0.306)
  g.box(c, ...at(u, v, y + 0.151), w, 0.089, d, -0.306)
  if (!near) return
  for (let i = 0; i < 7; i++)
    g.box(
      i % 2 ? 0x6cb6b1 : 0x549998,
      ...at(u + w * (i / 8 - 0.385), v, y + 0.201),
      0.08,
      0.018,
      d * 0.913,
      -0.306
    )
  for (let i = 0; i < 5; i++) {
    const x = u + w * (i / 5 - 0.39)
    g.box(sand, ...at(x, v - d * 0.5 - 1.54, y + 0.237), 0.753, 0.21, 1.83, -0.306)
    g.box(cream, ...at(x, v - d * 0.5 - 2.207, y + 0.482), 0.753, 0.173, 0.77, -0.306, 0.562)
  }
}
function sevenPodium(o: Pass) {
  const { g, b, near } = o,
    base = 35.79
  const entrance = face(g, b.p, 10)
  if (o.displayOnly) {
    shop(o, entrance, entrance.m, entrance.length - 0.8, 20.8, 8, 62)
    return
  }
  b.p.forEach((_, i) => {
    const f = face(g, b.p, i)
    if (i === 10 || i === 11) {
      stone(f, 0xa3a09a, 13.69, 20.94)
      if (i === 10) shop(o, f, f.m, f.length - 0.8, 20.8, 8, 62)
      else {
        for (let j = 0; j < 6; j++)
          glazing(f, ((j + 0.5) * f.length) / 6, f.length / 6 - 0.61, 16.31, 20.66, 3, 8 + j, near)
      }
      parking(f, 20.94, base, 6, near, 0xc6c4bd)
      if (i === 10) {
        f.box(iron, 11.4, 20.91, 0.718, 12.77, 0.22, 1.66)
        f.box(0x855e46, 11.4, 20.77, 0.718, 12.44, 0.077, 1.608)
      }
    } else if (f.length > 5) parking(f, 14.37, base, 7, near)
    else stone(f, pearl, 13.5, base)
    shelf(f, ice, f.m, f.length, 35.58, 0.228, 0.139)
  })
  g.cap(b.p, base, 0xaea79d)
}
export function apartments(o: Pass, q: Plates) {
  sevenPodium(o)
  if (o.displayOnly) return
  const { g, near } = o,
    base = q[0][2],
    p = q[1][0]
  // Sixteen balcony levels and a separate tall glazed crown.
  p.forEach((pt, i) => {
    const f = face(g, p, i)
    const n = Math.max(1, Math.round(f.length / 1.28))
    windows(f, 0x507984, f.m, f.length, base, 86.09, 0.012, n, 16, i * 113)
    for (let k = 0; k < 16; k++) {
      const y = base + (k * (86.09 - base)) / 16
      f.plate(ice, f.m, y + 0.104, 0.071, f.length, 0.201)
    }
    for (let j = 0; j < n; j++)
      f.plate(
        j === 0 ? ice : 0x93a7a9,
        (j * f.length) / n,
        60.94,
        0.086,
        j === 0 ? 0.193 : 0.058,
        50.31
      )
    const m = i === 0 || i === 1 ? 3 : i >= 2 && i <= 9 ? i % 2 : Math.round(f.length / 11.4)
    for (let j = 0; j < m; j++) {
      const x = ((j + 0.5) * f.length) / m
      windows(f, glass, x, 2.32, base, 86.1, 0.144, 2, 16, 100 + j + i)
      for (const s of [-1, 1]) pier(f, ice, x + s * 1.292, 0.269, base, 86.1, 0.227)
      for (let k = 0; k < 16; k++)
        balcony(f, x, base + (k * (86.09 - base)) / 16, 2.477, 0x9b9e9e, near, 0.997)
    }
    shelf(f, ice, f.m, f.length, 85.71, 0.22, i >= 2 && i <= 9 ? 1.49 : 0.216)
  })
  g.cap(p, 85.93, pearl)
  const upper = q[2][0]
  upper.forEach((_, i) => {
    const f = face(g, upper, i),
      n = Math.max(1, Math.round(f.length / 1.28))
    glazing(f, f.m, f.length, 85.93, 92.23, n, 53 + i, near)
    pier(f, ice, 0.165, 0.33, 85.93, 92.23, 0.344)
    shelf(
      f,
      ice,
      f.m,
      f.length,
      91.98,
      0.107,
      i === 0 ? 0.805 : i === 1 ? 0.96 : i === 14 ? 1.037 : i >= 2 && i <= 9 ? 1.327 : 1.068
    )
  })
  g.cap(upper, 92.31, slate)
  for (const part of q.slice(3, 7)) mechanical(o, part)
  for (const [r, y, Y] of q.slice(7)) {
    for (let i = 0; i < 4; i++) {
      const f = face(g, r, i)
      f.plate(0x9c9a91, f.m, (y! + Y) / 2, 0, f.length, Y - y!)
      if (near && i === 0)
        for (let j = 0.24; j < f.length; j += 1.74)
          f.plate(steel, j, (y! + Y) / 2, 0.009, 0.105, Y - y!)
    }
    g.cap(r, Y, pearl)
  }
  deck(o, -653.82, 715.81, 15.88, 3.68, base, 0x427f84)
}
function hotelWing(o: Pass, [p, y, Y]: Plates[number], c: number, k: number) {
  const { g, near } = o
  p.forEach((_, i) => {
    const f = face(g, p, i)
    if (i === 3 && k !== 1) {
      stone(f, c, 34.28, Y, true)
      return
    }
    stone(f, c, y!, Y, k !== 1)
    const n = k === 1 ? (i % 2 ? 15 : 5) : i % 2 ? 4 : 6,
      rows = k === 1 ? 4 : 5
    const pitch = f.length / n
    for (let j = 0; j < n; j++) {
      const x = pitch * (j + 0.5)
      for (let r = 0; r < rows; r++) {
        const h = 20.31 + r * 3.405
        const w = Math.min(pitch * 0.594, 2.284)
        if (i === 1 && j === n - 1 && k === 2 && r < 3) continue
        f.plate(iron, x, h + 1.297, 0.058, w + 0.184, 2.743)
        windows(f, glass, x, w, h + 0.057, h + 2.532, 0.086, 2, 1, 65 * j + 4 * r)
        if (near) {
          if (i === 1 && k !== 1) {
            f.plate(iron, x, h + 1.271, 0.12, 0.073, 2.43)
            for (const sign of [-1, 1])
              pier(f, 0x453c37, x + sign * (w * 0.5 + 0.051), 0.117, h - 0.081, h + 2.56, 0.165)
          }
          shelf(f, iron, x, w + 0.152, h - 0.06, 0.117, 0.192)
          f.plate(iron, x, h + 2.177, 0.11, w, 0.087)
        }
        if (
          (i === 1 && j === (k === 3 ? 0 : n - 1) && k !== 1 && r >= 2) ||
          (i === 0 && j === n - 1 && r > 0 && k === 2)
        )
          balcony(f, x, h, w + 0.762, iron, near, 1.24)
      }
    }
    shelf(f, charcoal, f.m, f.length, Y - 0.144, 0.144, 0.169)
  })
  g.cap(p, Y, steel)
}
export function courtyard(o: Pass, q: Plates) {
  const { b, g, near } = o
  const restaurant = wall(g, avenue(-680.29, 765.45), avenue(-646.85, 765.55), 0)
  if (o.displayOnly) {
    shop(o, restaurant, restaurant.m, restaurant.length - 0.66, 19.41, 9, 157)
    return
  }
  b.p.forEach((_, i) => {
    const f = face(g, b.p, i)
    if (i >= 8 && i < 19) return
    stone(f, i === 3 ? 0xc7b292 : 0xbcb7ae, 13.8, 19.72)
    if (f.length > 9 && i !== 19)
      glazing(f, f.m, f.length - 0.91, 15.72, 19.31, Math.round(f.length / 1.31), 33 * i, near)
  })
  g.cap(b.p, 19.72, pearl)
  stone(restaurant, 0x414345, 13.82, 19.72)
  shop(o, restaurant, restaurant.m, restaurant.length - 0.66, 19.41, 9, 157)
  // Stepped planter edges and slab returns under the two projections.
  for (const k of [10, 14]) {
    const f = face(g, b.p, k)
    f.box(iron, f.m, 19.63, -0.069, f.length, 0.21, 0.156)
    for (const s of [-1, 1])
      f.box(steel, f.m + s * (f.m - 0.112), 17.084, -0.14, 0.144, 5.144, 0.145)
    if (near)
      for (let j = 0; j < 6; j++)
        f.box(0x695b48, f.m, 19.623, -0.4 - j * 0.355, f.length, 0.11, 0.088)
  }
  restaurant.box(iron, restaurant.m, 19.34, 0.281, restaurant.length, 0.16, 0.766)
  for (let i = 0; i < 5; i++)
    restaurant.box(0x9cabb1, 2.18 + 3.15 * i, 15.23, 1.42, 2.93, 0.59, 0.847)
  // Vehicle portal at the east end, under the lighter court parapet.
  const opening = face(g, b.p, 18),
    t = opening.m - 1.04
  stone(opening, 0xbab4a3, 13.44, 19.72)
  opening.plate(0x191a1a, t, 16.79, 0.078, 9.281, 4.818)
  for (const x of [t - 4.72, t + 4.72]) pier(opening, 0xbfb6a8, x, 0.489, 14, 19.931, 0.22)
  opening.box(0xcac3b6, t, 19.66, -0.294, 10.61, 1.323, 1.501)
  if (near) {
    lettering(opening, '604', t + 4.178, 19.719, 0.48, 0.298, iron)
    for (let i = 0; i < 15; i++) {
      const h = 0.132 + 0.076 * (i % 6)
      opening.plate(0xafa99e, t + 4.11 - i * 0.619, 20.27 - h * 0.5, 0.467, 0.121, h)
    }
    for (const x of [t - 4.12, t + 4.12]) opening.box(steel, x, 18.92, 0.197, 0.35, 0.099, 0.192)
  }
  for (let j = 0; j < 5; j++)
    opening.box(iron, t + 4.031 - j * 0.91, 15.145, 0.66, 0.083, 0.959, 0.083)
  for (let j = 1; j <= 3; j++) hotelWing(o, q[j], [0, 0x999695, 0xae8362, 0x904931][j], j)
  const pavilion = q[4][0]
  for (let j = 0; j < 4; j++) {
    const f = face(g, pavilion, j)
    glazing(f, f.m, f.length, 19.72, 23.39, 5, 10 * j, near)
    shelf(f, 0xb7b5ab, f.m, f.length, 23.38, 0.35, 0.619)
    if (j === 1) balcony(f, f.m, 19.72, f.length, iron, near, 1.62)
  }
  g.cap(pavilion, 23.73, slate)
  mechanical(o, q[5])
  deck(o, -655.35, 750.78, 10.7, 4.44, 19.72, 0x397c77)
}
