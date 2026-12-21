import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { probeWindows } from './windowGrid'
import type { Building, Point } from './world'
import {
  corner,
  lower,
  middle,
  ninth,
  ninthRect,
  north,
  office,
  rise,
  south,
  uphill,
  westNinthPlates,
} from './westNinthPlan'
import {
  cream,
  face,
  glass,
  iron,
  level,
  mechanical,
  parking,
  pearl,
  pier,
  sand,
  shelf,
  shop,
  silver,
  slate,
  steel,
  stone,
  windows,
  type Ground,
  type Pass,
  type Plates,
} from './lavacaDetails'

const white = 0xe7e7de,
  copper = 0x914127,
  pale = 0xd8cec0,
  indigo = 0x304456,
  oak = 0x976345
function every(p: Point[], o: Pass, fn: (f: Face, j: number) => void) {
  for (let i = 0; i < p.length; i++) fn(face(o.g, p, i), i)
}
function balcony(f: Face, x: number, w: number, y: number, near: boolean, shade: number) {
  // The slab and the guard stop short of the adjacent column.
  if (!near) {
    f.plate(shade, x, y + 0.61, 0.116, w, 1.13)
    f.plate(pearl, x, y + 0.09, 0.13, w, 0.18)
    return
  }
  shelf(f, pearl, x, w, y, 0.15, 1.04, 0x998776)
  f.plate(shade, x, y + 0.67, 1, w - 0.07, 0.98)
  f.plate(cream, x, y + 1.19, 1.02, w, 0.054)
  for (const s of [-1, 1]) {
    const k = x + s * w * 0.49
    f.g.quad(
      f.at(k, y + 0.15, 0),
      f.at(k, y + 0.15, 1),
      f.at(k, y + 1.19, 1),
      f.at(k, y + 1.19, 0),
      silver
    )
  }
  for (let i = 0; i < 6; i++) f.plate(white, x + w * (i / 5 - 0.5), y + 0.66, 1.025, 0.025, 1.02)
}
function suites(
  f: Face,
  y: number,
  Y: number,
  rows: number,
  near: boolean,
  brick: boolean,
  offset: number
) {
  const w = f.length,
    n = Math.max(1, Math.round(w / (brick ? 2.39 : 2.58))),
    pitch = w / n
  const color = brick ? copper : white
  if (brick) stone(f, color, y, Y, true)
  else f.plate(color, f.m, (y + Y) / 2, 0, w, Y - y)
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * pitch
    const recessed = i > 0 && i < n - 1 && (i + offset) % 4 === 2
    const width = pitch * (recessed ? 0.98 : brick ? 0.75 : 0.61)
    const depth = recessed ? 0.022 : 0.064
    windows(
      f,
      brick ? 0x30414c : 0x3d5660,
      x,
      width,
      y + 0.18,
      Y - 0.29,
      depth,
      brick ? 2 : 1,
      rows,
      offset + i * 7
    )
    for (let t = 0; t < rows; t++) {
      const b = y + (t * (Y - y)) / rows
      if (recessed) balcony(f, x, pitch * 0.97, b + 0.045, near, brick ? 0x857769 : 0xa6a8a6)
      else {
        f.plate(color, x, b + 0.075, 0.089, width + 0.015, 0.413)
        if (near) f.plate(steel, x, b + 2.56, 0.098, width, 0.049)
      }
    }
    if (near && !recessed) {
      f.plate(iron, x - width / 2, (Y + y) / 2, 0.075, 0.073, Y - y)
      f.plate(iron, x + width / 2, (Y + y) / 2, 0.075, 0.073, Y - y)
    }
  }
}
// Alternating perforated pale screens over the dark parking openings.
function screen(f: Face, near: boolean, bottom: number, seed: number) {
  const top = 36.71,
    w = f.length,
    n = Math.ceil(w / (near ? 0.62 : 1.19))
  f.plate(iron, f.m, (top + bottom) / 2, 0.04, w, top - bottom)
  for (let i = 0; i < n; i++) {
    const x = (w * (i + 0.5)) / n
    if (!near) {
      f.plate(i % 3 === 0 ? 0xc9c9c8 : white, x, (bottom + top) / 2, 0.076, (0.93 * w) / n, top - bottom)
      continue
    }
    const gaps = ((i * 7 + seed * 3) % 17) % 4
    for (let j = 0; j < 3; j++) {
      const h = (top - bottom) / 3,
        span = w / n
      const slot = gaps === j || (i + 3 * j) % 11 === 4
      const c = [white, 0xdcdad5, 0xc9c9c8, 0xd7d9db][(i * 7 + j + seed) % 4]
      f.plate(c, x, bottom + (j + 0.5) * h, 0.075, span * (slot ? 0.73 : 0.982), h - 0.035)
    }
    f.plate(silver, x - (0.45 * w) / n, (bottom + top) / 2, 0.084, 0.024, top - bottom)
  }
  for (const y of [bottom, top - 0.12]) shelf(f, pearl, f.m, w, y, 0.12, 0.19)
}
function terrace(o: Pass, p: Point[]) {
  const { g, near } = o
  every(p, o, (f, j) => {
    if (j === 4 || j === 5) return
    f.plate(steel, f.m, 46.98, 0.043, f.length, 0.95)
    f.plate(silver, f.m, 47.51, 0.055, f.length, 0.066)
    if (near) {
      const n = Math.ceil(f.length / 1.5)
      for (let i = 0; i < n; i++) f.plate(white, (i * f.length) / n, 46.96, 0.062, 0.056, 1.1)
    }
  })
  // Pool outline follows the gap in the deck returns, with limestone coping.
  g.cap(ninthRect(8.87, 69.78, 14.28, 79.32), 46.397, cream)
  g.cap(ninthRect(9.11, 70.03, 14.07, 79.04), 46.426, 0x328b99)
  if (!near) return
  const axis = wall(g, ninth(5.3, 69.5), ninth(16.9, 69.5), 46.36)
  // A shallow raised rim separates the tile from the terrace surface.
  for (const sx of [3.674, 8.885]) axis.box(cream, sx, 0.076, 5.05, 0.194, 0.154, 9.55)
  for (const dz of [0.402, 9.708]) axis.box(cream, 6.279, 0.078, dz, 5, 0.15, 0.209)
  for (let i = 0; i < 6; i++) {
    const dx = 3.18 + i * 2.26
    axis.box(0xa59a87, dx, 0.023, -1.36, 0.03, 0.023, 3.21)
  }
  for (const x of [2.22, 10.46])
    for (let i = 0; i < 5; i++) {
      const d = 1.42 + i * 1.76
      axis.box(steel, x, 0.12, d, 0.75, 0.22, 1.33)
      axis.box(cream, x, 0.27, d, 0.74, 0.095, 1.46)
      axis.box(pale, x, 0.48, d - 0.57, 0.74, 0.11, 0.62, 0.708)
    }
  for (const i of [0, 1, 2, 3]) {
    const x = 2 + i * 2.53
    axis.box(slate, x, 0.31, -4.09, 2.35, 0.62, 1.56)
    for (let k = 0; k < 4; k++) {
      const d = 0.496 * (k - 1.5)
      g.oval(
        k % 2 ? 0x5b733a : 0x344b30,
        ...axis.at(x + d, 1.026, -4.09),
        0.536,
        0.53,
        0.69,
        0.3,
        0.04,
        0.3 * k,
        true
      )
    }
  }
}

// The south elevation shifts two of its stacks halfway up. Treat pairs of
// floor-to-ceiling windows and occupied balconies as equal-width modules.
function riseSouth(f: Face, deck: number, top: number, near: boolean) {
  const pitch = f.length / 26,
    h = (top - deck) / 12
  f.plate(white, f.m, (deck + top) / 2, 0, f.length, top - deck)
  for (let row = 0; row < 12; row++) {
    const y = deck + h * row
    const balconyBays = [2, 12, 22, row >= 6 ? 6 : 9, row >= 2 ? 14 : 16, row >= 4 ? 18 : 20]
    for (let bay = 0; bay < 26; bay++) {
      const recessed = balconyBays.includes(bay)
      const span = recessed ? pitch * 2 : pitch,
        x = pitch * bay + span * 0.5
      if (recessed) {
        windows(f, 0x324451, x, span - 0.12, y + 0.08, y + h - 0.13, 0.031, 3, 1, bay * 71 + row)
        balcony(f, x, span - 0.14, y + 0.024, near, 0x8a8b89)
        if (near)
          for (const sign of [-1, 1])
            pier(f, white, x + sign * (span * 0.5 - 0.062), 0.14, y, y + h, 0.75)
        bay++
      } else {
        const w = pitch * 0.557
        windows(f, 0x526673, x, w, y + 0.161, y + h - 0.206, 0.041, 1, 1, bay * 77 + row)
        f.plate(row % 2 ? 0x96a6aa : 0xd9dedc, x, y + h * 0.73, 0.061, w, 0.093)
        if (near) f.plate(0x9a9b9a, x, y + 0.14, 0.071, w + 0.093, 0.064)
      }
    }
  }
}
function apartments(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p, , top], [pod, , deck], [tower, , Y]] = q
  const west = face(g, p, 1),
    front = face(g, p, 2),
    east = face(g, p, 7)
  shop(o, west, west.length - 10.38, 20.43, 23.29, 5, 4)
  shop(o, front, 11.7, 22.78, 23.3, 6, 9)
  shop(o, east, east.m, east.length - 0.73, 35.65, 2, 1)
  if (o.displayOnly) return
  g.cap(p, top, slate)
  every(p, o, (f, j) => {
    stone(f, 0x9c715c, 15.61, top, true)
    if (j === 7 || j === 6) return
    if (j === 5) {
      windows(f, indigo, f.m, f.length - 0.41, 31.54, 35.09, 0.073, 5)
      for (let i = 0; i <= 4; i++)
        pier(f, white, 0.15 + (i * (f.length - 0.3)) / 4, 0.29, 30, 35.19, 0.218)
    }
    const bottom = j === 5 ? 35.17 : j === 8 || j === 4 ? 31.97 : 23.41
    screen(f, near, bottom, j)
    if (j === 1 || j === 2) {
      const x = j === 1 ? west.length - 10.38 : 11.7
      shelf(f, iron, x, j === 1 ? 20.55 : 22.83, 23.06, 0.21, 1.18)
      if (near && o.light) f.plate(0xffe2a9, x, 23.146, 1.198, 19.23, 0.037, o.light)
    }
  })
  g.cap(pod, deck, 0xb5ab99)
  every(pod, o, (f, j) => {
    if (j !== 4 && j !== 5) suites(f, top, deck, 3, near, true, j)
  })
  terrace(o, pod)
  g.cap(tower, Y, slate)
  riseSouth(wall(g, tower[1], tower[3], 0), deck, Y, near)
  every(tower, o, (f, j) => {
    if (j === 1) return
    if (j !== 0) suites(f, top, deck, 3, near, j >= 5, j)
    if (j === 2) return
    if (j === 6) {
      // Dark red vertical fins and the exposed concrete pier face Ninth.
      stone(f, copper, deck, Y, true)
      const n = 15,
        w = f.length / n
      for (let i = 0; i < n; i++) {
        const x = (i + 0.5) * w
        windows(
          f,
          0x2c505d,
          x,
          w * (i % 3 === 1 ? 0.82 : 0.42),
          deck + 0.06,
          Y - 0.24,
          0.052,
          i % 3 === 1 ? 2 : 1,
          12,
          i
        )
        pier(f, 0x7c321e, x - w * 0.47, 0.23, deck, Y - 0.5, 0.28)
      }
      pier(f, 0xb3a99a, f.length * 0.117, 4.45, deck, Y + 0.61, 0.41)
      shelf(f, white, f.m, f.length, Y - 0.32, 0.31, 0.67)
    } else if (f.length > 1.8) suites(f, deck, Y, 12, near, false, j)
    else stone(f, white, deck, Y)
  })
  for (const m of q.slice(3)) mechanical(o, m)
}

function offices(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p, , base], [park, , parkingTop], [tower, , top], [step, , crest]] = q
  const east = face(g, p, 2)
  shop(o, east, east.m, 13.6, 33.21, 4, 14)
  if (o.displayOnly) return
  // The parking deck wraps the west half of the corner. Follow the hill
  // with the number of exposed openings rather than tilting the bands.
  g.cap(p, base, slate)
  every(p, o, (f, j) => {
    if (j !== 2) {
      parking(f, 17.41, base, 5, near, white)
      if (near && j === 3) {
        // Dark drainage joints and water marks under the parking slabs.
        for (let i = 0; i < 10; i++) {
          const x = (f.length * (i + 0.24)) / 10
          for (let k = 1; k <= 5; k++) {
            const y = 17.41 + ((base - 17.41) * k) / 5
            f.plate(0xa7a399, x, y - 0.551, 0.125, 0.048, 1.089)
            f.plate(0xd4d0c6, x - 0.139, y - 0.71, 0.133, 0.132, 0.38 + 0.083 * ((k + i) % 4))
          }
        }
      }
    } else {
      stone(f, white, 24.05, base)
      for (const x of [5.4, f.length - 5.4]) {
        windows(f, indigo, x, 8.9, 30.54, 32.67, 0.057, 4)
        if (near) for (let k = -1; k < 2; k++) pier(f, white, x + 2.32 * k, 0.27, 29.87, 32.95, 0.191)
      }
      shelf(f, pale, f.m, 14.11, 32.34, 0.72, 1.25)
      if (near)
        for (let i = 0; i < 39; i++) f.plate(oak, f.m + (i - 19) * 0.348, 32.66, 1.289, 0.178, 0.677)
      for (const s of [-1, 1]) {
        const x = f.m + 6.67 * s
        pier(f, white, x, 0.51, 26.21, 33.48, 0.819)
        const t = f.m + 10.72 * s,
          y = level(f, t, o.ground)
        f.box(white, t, y + 0.19, 1.12, 5.71, 0.64, 1.17)
        f.box(0x385033, t, y + 0.617, 1.12, 5.58, 0.33, 1.04)
        if (near)
          for (let k = 0; k < 8; k++)
            g.oval(
              k % 2 ? 0x465835 : 0x4c5d31,
              ...f.at(t + (k - 3.5) * 0.697, y + 0.79, 1.04),
              0.497,
              0.247,
              0.466,
              0.21,
              k,
              0.23,
              true
            )
      }
    }
  })
  g.cap(park, parkingTop, slate)
  every(park, o, (f) => stone(f, white, base, parkingTop))
  // 812 San Antonio has plain end walls, cool horizontal glass on its
  // longer faces, and a smaller, offset top storey.
  for (const [r, y, Y, count] of [
    [tower, base, top, 6],
    [step, top, crest, 1],
  ] as const) {
    g.cap(r, Y, steel)
    every(r, o, (f, j) => {
      f.plate(white, f.m, (y + Y) / 2, 0, f.length, Y - y)
      if (j % 2 === 0) {
        const n = Math.round(f.length / 1.72)
        for (let i = 0; i < count; i++) {
          const floor = y + (i * (Y - y)) / count
          windows(f, 0x3c5470, f.m, f.length - 0.29, floor + 0.55, floor + 2.645, 0.049, n, 1, j * 34 + i)
          if (near) {
            shelf(f, 0xc3c2ba, f.m, f.length - 0.26, floor + 0.409, 0.134, 0.113)
            f.plate(steel, f.m, floor + 0.47, 0.134, f.length - 0.24, 0.051)
          }
        }
        if (near)
          for (let i = 1; i < n; i++) f.plate(steel, (i * f.length) / n, (y + Y) / 2, 0.083, 0.05, Y - y)
      }
      if (near && j % 2 === 1) {
        // Subtle joints and runoff beneath the metal coping on the two blind ends.
        for (let k = 1; k < count; k++)
          f.plate(0xcccac6, f.m, y + (k * (Y - y)) / count, 0.025, f.length, 0.036)
        for (let k = 0; k < 8; k++) {
          const x = ((k + 0.6) * f.length) / 8,
            len = 0.58 + 0.22 * ((k * 3 + j) % 7)
          f.plate(0xdeddd8, x, Y - 0.2 - len * 0.5, 0.042, 0.15 + k * 0.016, len)
        }
      }
      shelf(f, white, f.m, f.length, Y - 0.21, 0.211, 0.113)
    })
  }
  mechanical(o, q[4], pearl)
  if (near)
    for (const [x, y] of [
      [22.3, parkingTop],
      [35, parkingTop],
      [44.3, base],
      [55.4, base],
    ]) {
      const axis = wall(g, ninth(x, 1.2), ninth(x, 32.4), y)
      for (let i = 0; i < 13; i++) {
        const x = i * 2.48,
          h = 0.032
        g.quad(
          axis.at(x, h, -2.1),
          axis.at(x + 0.09, h, -2.1),
          axis.at(x + 0.09, h, 2.1),
          axis.at(x, h, 2.1),
          cream
        )
      }
    }
}

function roof(g: Batch, [p, y, Y]: Plates[number], axis: number, c: number, inset = 0) {
  const [a, b, d, e] = [0, 1, 2, 3].map((j) => p[(j + axis) % 4])
  const at = (p: Point, h: number): V => [p[0], h, p[1]]
  const ridge = (t: number): V => [
    ((a[0] + b[0]) * (1 - t)) / 2 + ((e[0] + d[0]) * t) / 2,
    Y,
    ((a[1] + b[1]) * (1 - t)) / 2 + ((e[1] + d[1]) * t) / 2,
  ]
  const l = ridge(inset),
    r = ridge(1 - inset)
  g.quad(at(e, y!), at(a, y!), l, r, c)
  g.quad(at(b, y!), at(d, y!), r, l, c)
  for (const [i, j, apex] of [
    [a, b, l],
    [d, e, r],
  ] as const) {
    const k = g.pos.length / 3
    for (const point of [at(i, y!), at(j, y!), apex]) g.vertex(...point, inset ? c : 0xb3ada0)
    g.idx.push(k, k + 1, k + 2)
    if (!inset) {
      const f = wall(g, i, j, 0),
        rise = Y - y!,
        w = Math.hypot(f.m, rise)
      for (const s of [-1, 1])
        f.box(
          white,
          f.m + s * f.m * 0.5,
          (Y + y!) / 2,
          0.054,
          w + 0.19,
          0.141,
          0.21,
          0,
          -s * Math.atan2(rise, f.m)
        )
      f.plate(iron, f.m, y! + rise * 0.48, 0.044, 0.49, 0.37)
      for (let m = 0; m < 4; m++)
        f.plate(cream, f.m, y! + rise * 0.48 + (m - 1.5) * 0.085, 0.065, 0.52, 0.045)
    }
  }
}
function sash(
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  near: boolean,
  trim = cream
) {
  windows(f, glass, x, w, y, y + h, 0.057, n)
  for (const s of [-1, 1]) {
    f.plate(trim, x + s * w * 0.5, y + h / 2, 0.114, 0.102, h)
    f.plate(trim, x, y + (h * (s + 1)) / 2, 0.123, w + 0.16, 0.113)
  }
  f.plate(trim, x, y + 0.53 * h, 0.079, w, 0.049)
  if (n > 1) for (let j = 1; j < n; j++) pier(f, trim, x + (j / n - 0.5) * w, 0.105, y, y + h, 0.133)
  if (near) shelf(f, trim, x, w + 0.21, y - 0.136, 0.102, 0.18)
}
function cottageApproach(o: Pass, f: Face, door: number, porch: number, span: number) {
  const { near, g, b, ground } = o
  const point = (offset: number, d: number, above: number): V => {
    const [x, , z] = f.at(door + offset, 0, d)
    return [x, ground(x, z) + above, z]
  }
  // Shortest at 807, where the wider paving reaches the building line.
  const end = b.id === south ? 2.47 : b.id === middle ? 3.79 : 3.23
  const n = near ? 4 : 2
  for (let i = 0; i < n; i++) {
    const a = 1.93 + ((end - 1.93) * i) / n,
      z = 1.93 + ((end - 1.93) * (i + 1)) / n
    const plate = (side: number, t: number) => point(side * 0.694, t, 0.092)
    g.quad(plate(-1, a), plate(-1, z), plate(1, z), plate(1, a), i % 2 === 0 ? 0xbfb4a6 : 0xb9afa0)
  }
  if (near) {
    const f0 = point(-0.8, 1.94, 0)
    const y = ground(f0[0], f0[2])
    for (const x of [door - 0.823, door + 0.823]) {
      for (const d of [1.18, 2.12]) {
        const h = d > 2 ? y : porch
        g.cyl(iron, ...f.at(x, h + 0.392, d), 0.019, 0.968, 0, 0, 6)
      }
      f.box(
        iron,
        x,
        (porch + y) * 0.5 + 0.876,
        1.65,
        0.047,
        0.049,
        Math.hypot(0.94, porch - y),
        Math.atan2(porch - y, 0.94)
      )
    }
  }
  // Stagger the clumps on the street side of the rail. Keep the
  // path and the sidewalk clear of projecting leaves.
  for (const side of [-1, 1]) {
    if (side < 0 && b.id === south) continue
    const width = side > 0 ? span * 0.735 - 0.91 : door - 0.97
    if (width < 0.6) continue
    const n = near ? Math.ceil(width / 0.52) : Math.ceil(width / 0.73)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * width) / n + 0.96
      const size = 0.31 + 0.057 * ((i + Math.round(door)) % 4)
      g.oval(
        [0x455927, 0x435022, 0x506633, 0x394923][i % 4],
        ...point(side * x, side < 0 ? 0.716 : 1.405 + 0.136 * (i % 2), size * 0.77),
        near ? 0.401 : 0.535,
        size,
        0.397,
        0.29,
        i * 0.743,
        0.173,
        true
      )
      if (near)
        g.oval(
          i % 2 ? 0x667737 : 0x617738,
          ...point(side * x + 0.069, side < 0 ? 0.89 : 1.631, size * 1.44),
          0.228,
          0.196,
          0.23,
          0.125,
          i,
          0.172,
          true
        )
    }
  }
}
function cottage(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, near, b } = o,
    [[p, , eaves]] = q,
    top = b.id === north,
    bottom = b.id === south
  const siding = top ? 0x939e95 : bottom ? 0xa0aba3 : 0x89918a
  const plinth = top ? 20.31 : bottom ? 19.78 : 20.04
  // Three 1927 Craftsman bungalows with painted horizontal siding, white
  // posts and trim. The single roof plane at 811 turns above the porch.
  every(p, o, (f, j) => {
    stone(f, 0x88817a, 16.27, plinth)
    f.plate(siding, f.m, (plinth + eaves) / 2, 0, f.length, eaves - plinth)
    if (near)
      for (let i = plinth + 0.08; i < eaves - 0.08; i += 0.153)
        f.plate(0x6d7871, f.m, i, 0.018, f.length, 0.018)
    pier(f, white, 0.053, 0.107, plinth, eaves, 0.084)
    shelf(f, cream, f.m, f.length + 0.145, eaves - 0.146, 0.15, 0.233)
    if (f.length < 3.4) return
    if (j === (bottom ? 4 : 0)) {
      const span = top ? 5.31 : bottom ? f.length : 6.09
      const t = f.length - span * 0.5
      if (f.length - span > 2.56) sash(f, (f.length - span) / 2, plinth + 0.696, 2.49, 1.684, 2, near)
      f.plate(0x394037, t, plinth + 1.314, 0.049, span - 0.29, 2.63)
      f.box(pearl, t, plinth - 0.16, 0.497, span, 0.31, 1.32)
      f.box(cream, t, eaves - 0.231, 0.488, span + 0.19, 0.213, 1.47)
      const entry = t - span * 0.235
      f.plate(0x624635, entry, plinth + 1.07, 0.146, 1.04, 2.14)
      f.plate(glass, entry, plinth + 1.57, 0.167, 0.75, 0.84)
      if (near) {
        f.box(0xb29361, entry + 0.394, plinth + 0.959, 0.179, 0.064, 0.114, 0.093)
        f.plate(cream, entry, plinth + 1.57, 0.193, 0.047, 0.85)
        f.plate(cream, entry, plinth + 1.57, 0.195, 0.75, 0.05)
        f.plate(0x815835, entry, plinth + 0.633, 0.161, 0.639, 0.749)
      }
      for (const s of [-1, 1]) pier(f, white, entry + s * 0.546, 0.096, plinth, plinth + 2.291, 0.21)
      sash(f, t + span * 0.195, plinth + 0.692, 1.84, 1.581, 2, near)
      for (const x of [t - span / 2 + 0.176, t + span / 2 - 0.176]) {
        f.box(white, x, (plinth + eaves) / 2, 1.02, 0.201, eaves - plinth, 0.233)
        f.box(cream, x, eaves - 0.427, 1.02, 0.314, 0.186, 0.361)
        if (near) f.box(cream, x, eaves - 0.686, 1.22, 0.08, 0.84, 0.089, 0.641)
      }
      cottageApproach(o, f, entry, plinth, span)
      const [xs, , zs] = f.at(entry, 0, 2.11)
      const y = o.ground(xs, zs) + 0.093
      for (let i = 0; i < 4; i++) {
        const step = Math.max(0.089, (plinth - y + 0.035) / 4)
        f.box(pale, entry, plinth - step * (i + 0.5), 1.27 + i * 0.273, 1.39, step + 0.018, 0.29)
      }
      const w = span * 0.735 - 1.01
      f.box(cream, t + span / 2 - w / 2 - 0.143, plinth + 0.867, 1.08, w, 0.081, 0.096)
      const count = near ? 18 : 7
      for (let i = 0; i < count; i++)
        f.plate(white, t + span / 2 - 0.181 - (w * i) / count, plinth + 0.456, 1.077, 0.059, 0.81)
    } else {
      const n = Math.max(1, Math.round(f.length / 3.83))
      for (let k = 0; k < n; k++)
        sash(
          f,
          (f.length * (k + 0.5)) / n,
          plinth + 0.774,
          k === 0 ? 1.56 : 1.04,
          1.48,
          k === 0 ? 2 : 1,
          near
        )
    }
  })
  g.cap(p, eaves, slate)
  roof(g, q[1], top ? 1 : 0, 0x736a61)
  if (q[2]) roof(g, q[2], 0, 0x736a61)
  if (top) {
    const front = face(g, p, 0)
    front.box(0x775544, 4.15, 26.09, -4.85, 0.533, 2.203, 0.71)
    front.box(0x90786c, 4.15, 27.203, -4.85, 0.687, 0.145, 0.887)
  }
}

function eighth(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, near, b } = o,
    [[p, , Y]] = q
  const high = b.id === corner,
    low = b.id === lower
  const floor = high ? 30.52 : low ? 22.98 : 27.88
  const finish = high ? 0xe0d4ba : low ? 0xdbd4c3 : 0xd8cdb8
  const trim = high ? 0xf1e9da : cream
  g.cap(p, Y, steel)
  every(p, o, (f, j) => {
    stone(f, sand, 18.16, floor)
    if (high) f.plate(finish, f.m, (Y + floor) / 2, 0, f.length, Y - floor)
    else stone(f, finish, floor, Y)
    if (high && near) {
      // Alternating painted eave brackets under the south-facing gable.
      if (j === 15)
        for (const sign of [-1, 1])
          for (let i = 1; i <= 6; i++) {
            const u = i * 0.592,
              h = Y + 2.83 - u * 0.624
            f.box(0x61483a, 5.46 + u * sign, h - 0.162, -0.11, 0.176, 0.225, 0.782)
          }
      if (f.length > 4.75) {
        f.plate(0xb7a98e, f.m, Y - 0.261, 0.172, f.length, 0.061)
        for (const t of [0.19, f.length - 0.19]) pier(f, 0x978770, t, 0.069, floor, Y, 0.16)
      }
    }
    shelf(f, trim, f.m, f.length + 0.039, Y - 0.214, 0.215, 0.261)
    if (f.length < 2.66) return
    const n = Math.max(1, Math.round(f.length / (high ? 3.51 : 3.09)))
    const row = (Y - floor - 0.3) / 2
    const front = high ? j === 15 : low ? j === 1 : j === 2
    const y = level(f, f.m, o.ground)
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * f.length) / n
      for (let j = 0; j < 2; j++) {
        const base = floor + j * row
        if (front && i === Math.floor(n / 2) && j === 0) {
          const bottom = Math.min(base, level(f, x, o.ground) + 0.03)
          shelf(f, pearl, x, 1.91, bottom - 0.177, 0.18, 0.66)
          f.plate(oak, x, bottom + 1.31, 0.095, 1.34, 2.62)
          sash(f, x, bottom + 1.01, 0.885, 1.17, 2, near, 0x513525)
          for (const s of [-1, 1]) {
            pier(f, trim, x + s * 0.75, 0.173, bottom - 0.41, bottom + 2.68, 0.231)
            if (near) f.box(trim, x + s * 0.948, bottom + 2.38, 0.37, 0.131, 0.762, 0.123, 0.796)
          }
          if (near) {
            f.box(oak, x, bottom + 0.112, 0.14, 1.38, 0.122, 0.071)
            for (const s of [-1, 1]) f.plate(0x6c432a, x + s * 0.247, bottom + 0.548, 0.129, 0.393, 0.59)
            f.box(0xa58a53, x + 0.476, bottom + 1.08, 0.16, 0.078, 0.264, 0.105)
          }
          shelf(f, trim, x, 2.77, bottom + 2.644, 0.248, 0.91, oak)
          continue
        }
        sash(f, x, base + 0.59, high ? 1.539 : 1.224, high ? 2.18 : 1.893, high ? 2 : 1, near, trim)
        if (high) shelf(f, trim, x, 1.88, base + 2.821, 0.167, 0.186)
      }
      if (y < floor - 2.4 && !(front && i === Math.floor(n / 2)))
        sash(f, x, floor - 1.97, 1.184, 1.49, 2, near, pearl)
      if (front && low && i !== Math.floor(n / 2) && near) {
        for (const side of [-1, 1])
          f.box(0x516364, x + side * 0.826, floor + 1.546, 0.148, 0.303, 1.976, 0.075)
      }
    }
    shelf(f, trim, f.m, f.length, floor + row - 0.231, 0.129, 0.178)
  })
  for (const [i, plate] of q.slice(1).entries())
    roof(
      g,
      plate,
      high && i === 1 ? 1 : 0,
      low ? 0x6e665f : high ? 0x514945 : 0x606266,
      high ? (i === 1 ? 0 : 0.21) : 0.19
    )
}
function render(o: Pass) {
  const q = westNinthPlates(o.b)
  switch (o.b.id) {
    case rise:
      apartments(o, q)
      break
    case office:
      offices(o, q)
      break
    case north:
    case middle:
    case south:
      cottage(o, q)
      break
    case corner:
    case lower:
    case uphill:
      eighth(o, q)
  }
}
export function westNinthExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const first = g.uv.length
  render({ b, g, ground, near, light: lighting })
  probeWindows(g, first, probe)
}
export function westNinthDisplays(b: Building, g: Batch, ground: Ground) {
  render({ b, g, ground, near: true, displayOnly: true })
}
