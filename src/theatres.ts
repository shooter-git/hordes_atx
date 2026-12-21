import { endFace, panel, radial, rail, wall, type Face } from './frontage'
import { type Batch } from './mesh'
import type { Point } from './world'
const cream = 0xffedce,
  stone = 0xdecbb0,
  iron = 0x25232a,
  brass = 0xc99352,
  gold = 0xffcb63,
  bulbs = 0xffedaf,
  red = 0xa3221c,
  wine = 0x711c22

function blade(f: Face, light: Batch, main: boolean, t: number) {
  const { box, plate } = f
  // The published 12 ft 6 in by 48 ft includes the flared crown.
  const tip = main ? 22.5 : 14.51,
    bottom = main ? tip - 14.6304 : 4.79
  const fan = main ? 1.72 : 0.23,
    top = tip - fan,
    h = top - bottom,
    cy = (top + bottom) / 2
  const w = main ? 2.86 : 2.02,
    d = main ? 2.53 : 1.91
  for (const y of [bottom + 0.32, cy - 1.36, main ? 14.44 : top - 2.9]) {
    box(iron, t, y, d / 2, 0.23, 0.18, d)
    box(iron, t, y, 0.21, 0.7, 0.62, 0.34)
  }
  box(main ? 0x15392c : 0x42141b, t, cy, d, 0.58, h, w)
  for (const s of [-1, 1]) {
    box(main ? brass : iron, t, cy, d + s * (w / 2), 0.66, h, 0.1)
    plate(main ? bulbs : 0x66ebdc, t + s * 0.21, cy, d + w / 2 + 0.059, 0.045, h, light)
    const side = endFace(f, t + s * 0.29, d, w, s)
    panel(side, light, main ? 'palace' : 'arts', w / 2, cy, 0.029, w - 0.055, h - 0.04)
    if (main) {
      const r = 3.81 / 2
      radial(side, red, w / 2, top, 0.04, r, fan, true)
      for (let i = 0; i < 15; i++) {
        const a = ((i + 0.5) * Math.PI) / 15
        const point = (u: number, b: number) =>
          side.at(w / 2 + r * u * Math.cos(b), top + fan * u * Math.sin(b), 0.065)
        light.quad(
          point(0.27, a - 0.082),
          point(0.94, a - 0.045),
          point(0.94, a + 0.045),
          point(0.27, a + 0.082),
          i % 2 ? gold : bulbs
        )
      }
      radial(side, brass, w / 2, top, 0.089, 0.6, 0.55, true)
      radial(side, bulbs, w / 2, top, 0.1, 0.42, 0.38, true, light)
    } else {
      side.box(iron, w / 2, top + 0.105, -0.29, w, 0.23, 0.58)
    }
  }
  if (main) {
    for (let j = 0; j < 18; j++) {
      const edge = (i: number, s: number) =>
        f.at(
          t + s * 0.29,
          top + fan * Math.sin((i * Math.PI) / 18),
          d + 1.905 * Math.cos((i * Math.PI) / 18)
        )
      f.g.quad(edge(j, -1), edge(j, 1), edge(j + 1, 1), edge(j + 1, -1), j % 2 ? gold : red)
    }
  }
}

function marquee(f: Face, light: Batch, main: boolean) {
  const { box, plate } = f,
    t = main ? f.m : 5.4,
    w = main ? 17.95 : 10.2,
    d = main ? 3.44 : 2.28
  const h = main ? 3.92 : 3.61,
    c = main ? wine : iron
  box(c, t, h, d / 2, w, 1.22, d)
  panel(f, light, main ? 'restoration' : 'winter', t, h, d + 0.025, w - 0.24, 1.06)
  for (const s of [-1, 1]) {
    const y = h + s * 0.65
    box(c, t, y, d / 2, w + 0.26, 0.19, d + 0.21)
    box(main ? brass : red, t, y + 0.045, d / 2, w + 0.34, 0.052, d + 0.28)
    for (let i = 0; i <= Math.floor(w / 0.145); i++)
      plate(bulbs, t - w / 2 + i * 0.145, y - 0.025, d + 0.121, 0.068, 0.068, light)
    const end = endFace(f, t + (s * w) / 2, d / 2, d, s)
    panel(end, light, main ? 'closed' : 'shows', d / 2, h, 0.02, d - 0.17, 1)
    const tx = t + s * w * 0.315,
      anchor = main ? 0.93 : 0.11,
      dy = main ? 1.71 : 2.66,
      dz = d - 0.28 - anchor
    // Both endpoints are relative to this wall, including its yaw.
    box(
      iron,
      tx,
      h + 0.64 + dy / 2,
      anchor + dz / 2,
      0.086,
      Math.hypot(dy, dz),
      0.086,
      -Math.atan2(dz, dy)
    )
    box(brass, tx, h + 0.64 + dy, anchor, 0.26, 0.32, 0.25)
  }
  for (let j = 0; j < 3; j++) {
    const z = ((j + 0.5) * d) / 3
    box(0x8e6339, t, h - 0.762, z, w, 0.05, 0.16)
    for (let k = 0; k < Math.floor(w / 0.35); k++)
      light.cyl(bulbs, ...f.at(t - w / 2 + 0.22 + k * 0.35, h - 0.81, z), 0.052, 0.062, 0, 0, 6)
  }
  if (main) {
    // Adjacent rays share their boundaries, avoiding coplanar overlaps.
    const ray = (j: number, u: number) =>
      f.at(t + u * 4.32 * Math.sin(j * 0.094), h + 0.69 + u * 1.76 * Math.cos(j * 0.094), d + 0.035)
    radial(f, wine, t, h + 0.69, d + 0.015, 4.32, 1.76, true)
    for (let i = -16; i < 16; i++) {
      f.g.quad(ray(i, 0.25), ray(i, 1), ray(i + 1, 1), ray(i + 1, 0.25), i % 2 ? red : brass)
      if (i % 2 === 0)
        for (let j = 0; j < 5; j++) {
          const a = (i + 0.5) * 0.094,
            u = 0.52 + j * 0.105
          plate(
            bulbs,
            t + u * 4.32 * Math.sin(a),
            h + 0.69 + u * 1.76 * Math.cos(a),
            d + 0.037,
            0.07,
            0.07,
            light
          )
        }
    }
    for (const [r, c, z] of [
      [1.27, brass, 0.04],
      [1.16, wine, 0.061],
      [0.99, red, 0.08],
    ])
      radial(f, c, t, h + 1.86, d + z, r, r)
    for (let j = 0; j < 5; j++) {
      const a = (j * 2 * Math.PI) / 5,
        point = (u: number, b: number) => f.at(t + u * Math.sin(b), h + 1.86 + u * Math.cos(b), d + 0.107)
      light.quad(point(0, a), point(0.39, a + 0.628), point(0.87, a), point(0.39, a - 0.628), cream)
    }
    for (const s of [-1, 1]) box(iron, t + s * 0.24, 6.27, 2.59, 0.11, 3.61, 0.13)
  }
  blade(f, light, main, t)
}

function entrance(f: Face, light: Batch, main: boolean) {
  const { box, plate, m } = f,
    center = main ? m : 5.4
  const w = main ? 17.4 : 9.95
  box(main ? stone : iron, center, 1.33, 0.08, w, 4.42, 0.17)
  box(0x545f62, center, 0.02, 0.17, w, 0.95, 0.18)
  for (const s of [-1, 1]) {
    const x = center + s * w * 0.41
    box(iron, x, 1.56, 0.226, 1.52, 2.21, 0.14)
    panel(
      f,
      light,
      main ? (s < 0 ? 'history' : 'revival') : s < 0 ? 'jazz' : 'cinema',
      x,
      1.56,
      0.31,
      1.39,
      2.06
    )
  }
  for (let i = 0; i < 6; i++) {
    const x = center + (i - 2.5) * (main ? 1.28 : 0.98),
      w = main ? 1.24 : 0.95
    box(main ? 0x774133 : 0x392c29, x, 1.02, 0.19, w, 3.47, 0.128)
    plate(main ? 0x283639 : 0x966741, x, 1.49, 0.267, w - 0.19, 1.94)
    for (let j = 0; j < 3; j++) plate(brass, x, 1.13 + j * 0.53, 0.287, w - 0.18, 0.034)
    plate(brass, x, 0.285, 0.292, w - 0.19, 0.21)
    box(brass, x + (i % 2 ? -1 : 1) * w * 0.32, 1.22, 0.339, 0.043, 0.46, 0.085)
  }
  if (!main) return
  box(wine, m, 1.08, 0.78, 1.98, 3.07, 1.61)
  for (let i = 0; i < 11; i++) plate(0x402324, m, 1.02 + i * 0.111, 1.598, 1.85, 0.091)
  for (const s of [-1, 1]) {
    box(brass, m + s * 0.96, 1.1, 1.58, 0.079, 3.09, 0.122)
    const end = endFace(f, m + s, 0.8, 1.58, s)
    end.plate(0x1b2b32, 0.79, 1.665, 0.012, 1.4, 1.25)
  }
  box(brass, m, 0.94, 1.6, 2.04, 0.09, 0.21)
  box(brass, m, 2.62, 0.83, 2.16, 0.43, 1.77)
  panel(f, light, 'tickets', m, 2.62, 1.733, 1.49, 0.35)
}
function balconies(f: Face) {
  const { box, plate, m, length: L } = f
  for (const s of [-1, 1]) {
    const x = m + s * (m - 0.56)
    box(stone, x, 6.72, 0.22, 0.85, 15.23, 0.52)
    box(0x556366, x, 0.02, 0.32, 1, 1.33, 0.76)
    plate(cream, x, 8.63, 0.51, 0.32, 10.95)
  }
  for (const [h, w, r, d] of [
    [4.91, L, 0.39, 0.43],
    [12.82, L, 0.24, 0.34],
    [14.03, L, 0.27, 0.42],
    [14.51, L, 0.42, 0.79],
    [14.84, L, 0.17, 0.93],
  ])
    box(stone, m, h, d / 2, w, r, d)
  for (let i = 0; i < 42; i++) box(cream, ((i + 0.5) * L) / 42, 14.23, 0.48, 0.25, 0.33, 0.39)
  const bays = [4, 3, 4]
  for (let i = 0; i < 3; i++) {
    const x = m + (i - 1) * 5.94
    radial(f, stone, x, 12.13, 0.18, 2.37, 1.58, true)
    radial(f, cream, x, 12.13, 0.207, 2.18, 1.43, true)
    radial(f, 0xc69e74, x, 12.14, 0.22, 1.95, 1.21, true)
    for (let j = -3; j <= 3; j++) {
      const a = j * 0.39
      box(stone, x + 0.94 * Math.sin(a), 12.16 + 0.69 * Math.cos(a), 0.27, 0.15, 0.79, 0.16, 0, -a)
    }
    radial(f, stone, x, 12.49, 0.42, 0.45, 0.49)
    for (const s of [-1, 1]) {
      box(cream, x + s * 2.05, 9.22, 0.24, 0.38, 5.95, 0.55)
      box(stone, x + s * 2.05, 11.91, 0.29, 0.68, 0.41, 0.66)
      box(0x9e7956, x + s * 1.39, 6.05, 0.44, 0.39, 0.99, 0.83)
      box(stone, x + s * 1.39, 6.19, 0.78, 0.48, 0.62, 0.51, -0.58)
    }
    for (const y of [9.56, 11.9]) box(cream, x, y, 0.28, 4.2, 0.32, 0.51)
    for (const [n, y, H] of [
      [4, 8.08, 2.76],
      [bays[i], 10.71, 1.86],
    ]) {
      const pitch = 3.76 / n
      for (let j = 0; j < n; j++) {
        const a = x + (j + 0.5 - n / 2) * pitch
        box(0xd8cdb8, a, y, 0.13, pitch - 0.015, H, 0.24)
        plate(0x263844, a, y, 0.27, pitch - 0.136, H - 0.18)
        plate(0x466174, a, y + H * 0.36, 0.284, pitch - 0.14, H * 0.19)
        plate(cream, a, y + H * 0.24, 0.295, pitch - 0.09, 0.061)
        plate(stone, a, y, 0.31, 0.035, H - 0.18)
      }
    }
    box(stone, x, 6.53, 0.64, 4.69, 0.32, 1.39)
    rail(f, x, 6.69, 1.25, 4.42, 1.09, iron)
    for (const s of [-1, 1])
      rail(endFace(f, x + s * 2.21, 0.73, 1.05, s), 0.525, 6.69, 0, 1.05, 1.09, iron)
  }
}
function porch(f: Face) {
  const { box, plate, length: L, m } = f
  // Worn oak shop doors below three arched sash windows.
  box(0xad7553, m, 4.12, 0.1, L, 9.81, 0.2)
  box(0xb78055, m, 8.99, 0.05, L, 0.61, 0.27)
  for (let j = 0; j < 3; j++) {
    const x = ((j + 0.5) * L) / 3
    for (const y of [2.92, 7.56]) {
      radial(f, 0x77503c, x, y, 0.226, 0.95, 0.94, true)
      radial(f, 0x2f3033, x, y, 0.25, 0.79, 0.79, true)
      box(stone, x, y + 0.79, 0.28, 0.23, 0.4, 0.24)
      for (const s of [-1, 1]) {
        box(0xc6a485, x + s * 0.42, y - 1.64, 0.26, 0.83, 3.26, 0.14)
        plate(0x302c2b, x + s * 0.42, y - 0.84, 0.343, 0.62, 1.38)
        plate(0x97775d, x + s * 0.42, y - 2.22, 0.343, 0.61, 0.92)
      }
    }
    for (let i = 0; i < 11; i++) {
      const u = (i - 5) / 5,
        y = 2.73 - 0.42 * u * u
      box(cream, x + (u * L) / 6.6, (4.33 + y) / 2, 2.78, L / 33 + 0.001, 4.33 - y, 0.08)
      radial(f, iron, x + (u * L) / 6.6, y + 0.19, 2.83, 0.049, 0.058)
    }
  }
  for (let j = 0; j <= 3; j++) {
    const t = 0.11 + (j * (L - 0.22)) / 3
    box(0xcbb699, t, 1.99, 2.74, 0.167, 4.71, 0.17)
    box(stone, t, 0.064, 2.74, 0.31, 1.02, 0.31)
    box(stone, t, 2.11, 2.74, 0.27, 0.17, 0.26)
    box(0x8e543d, t, 8.42, 0.18, 0.36, 1.69, 0.27)
  }
  box(cream, m, 4.39, 1.43, L, 0.22, 2.88)
  for (let j = 0; j < 24; j++) {
    const t = ((j + 0.5) * L) / 24
    box(cream, t, 4.98, 2.78, 0.082, 1, 0.093)
    box(cream, t, 5.03, 2.78, 0.192, 0.192, 0.095, 0, 0.785)
  }
  box(stone, m, 5.53, 2.78, L, 0.14, 0.19)
}
export function theatreDetails(lots: Point[][], y: number[], g: Batch, light: Batch) {
  const front = (i: number) => wall(g, lots[i][0], lots[i][1], y[i])
  const state = front(1),
    f = front(2)
  balconies(f)
  entrance(f, light, true)
  marquee(f, light, true)
  for (let i = 0; i < 3; i++)
    state.box(0xf0e6d3, state.m, 11.79 + 0.26 * i, 0.09, state.length - i * 3, 0.4, 0.46)
  for (let i = 0; i < 4; i++) {
    const h = 6.15 + i * 1.65
    for (const t of [1.42, state.length - 1.42]) state.box(iron, t, h, 0.09, 2.86, 0.41, 0.24)
  }
  for (const t of [4.23, 10.79]) {
    state.box(stone, t, 8.47, 0.09, 1.34, 3.02, 0.21)
    state.plate(0x253746, t, 8.47, 0.217, 1.13, 2.77)
    for (let i = 0; i < 4; i++) state.plate(cream, t, 7.69 + i * 0.49, 0.253, 1.18, 0.061)
  }
  entrance(state, light, false)
  marquee(state, light, false)
  porch(front(3))
}
export function terrace(f: Face, light: Batch) {
  rail(f, f.m, 4.81, 3.24, f.length - 0.12, 1.1, iron)
  for (const s of [-1, 1])
    rail(endFace(f, f.m + s * (f.m - 0.06), 1.94, 2.6, s), 1.3, 4.81, 0, 2.6, 1.1, iron)
  for (let i = 0; i < 12; i++) {
    const t = ((i + 0.5) * f.length) / 12
    f.g.cyl(iron, ...f.at(t, 5.19, 1.97), 0.053, 0.79)
    f.g.cyl(0x8b5434, ...f.at(t, 5.61, 1.97), 0.445, 0.072)
    for (const s of [-1, 1]) {
      f.box(iron, t + s * 0.68, 5.06, 1.97, 0.39, 0.54, 0.46)
      f.box(0x623722, t + s * 0.89, 5.44, 1.97, 0.075, 0.68, 0.45)
    }
  }
  for (let i = 0; i < 119; i++)
    light.oval(
      bulbs,
      ...f.at(((i + 0.5) * f.length) / 119, 5.88, 3.31),
      0.049,
      0.049,
      0.049,
      0,
      0,
      0,
      true
    )
}

// Visible roof changes along the party lines. The front cornice is
// several metres below the stage house at the back of the lot.
export function theatreRoof(g: Batch, p: Point[], ground: number, state: boolean) {
  const front = wall(g, p[0], p[1], ground)
  const section = (d: number): Point[] =>
    [0, 1].map((k): Point => {
      const a = p[k],
        b = p[3 - k]
      const depth = (b[0] - a[0]) * (p[1][1] - p[0][1]) - (b[1] - a[1]) * (p[1][0] - p[0][0])
      const u = (d * front.length) / depth
      return [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])]
    })
  const line = (a: number | undefined, b: number | undefined, top: number) => {
    const [l, r] = a === undefined ? p : section(a)
    const [L, R] = b === undefined ? [p[3], p[2]] : section(b)
    const loop = [l, r, R, L],
      base = state ? ground + 9.58 : ground + 14.74
    g.cap(loop, top, 0x655e55)
    for (let j = 0; j < 4; j++) {
      const f = wall(g, loop[j], loop[(j + 1) % 4], base)
      f.plate(state ? 0xb4a796 : 0x924f3c, f.m, (top - base) / 2, 0, f.length, top - base)
      f.box(0x9a9186, f.m, top - base - 0.07, 0.022, f.length, 0.14, 0.134)
    }
  }
  if (state) {
    front.box(0xe7ded0, front.m, 10.63, -0.168, front.length, 2.53, 0.36)
    for (const t of [0.109, front.length - 0.109]) front.box(0xd9d1c8, t, 10.52, -0.85, 0.217, 2.35, 1.49)
    line(9.5, undefined, ground + 12.2)
    return
  }
  line(2.85, 11.55, 39.11)
  line(11.55, 38.55, 37.63)
  line(38.55, undefined, ground + 19.2024)
  const L = front.length
  const roof = (t: number, u: number) =>
    front.at(t, 14.89 + (39.11 - ground - 14.89) * u, 0.43 - 3.34 * u)
  g.quad(roof(0, 0), roof(L, 0), roof(L, 1), roof(0, 1), 0x36564f)
  for (const t of [0.01, L - 0.01]) {
    const a = roof(t, 0),
      b = roof(t, 1),
      c = front.at(t, 14.79, -2.91)
    const i = g.pos.length / 3
    for (const v of [a, b, c]) g.vertex(...v, 0x614739)
    g.idx.push(i, i + 1, i + 2)
  }
  for (let j = 0; j < 32; j++) {
    const t = (L * j) / 32
    g.quad(
      roof(t, 0),
      front.at(t + 0.05, 14.93, 0.46),
      front.at(t + 0.05, 39.15 - ground, -2.87),
      roof(t, 1),
      0x679381
    )
  }
}
