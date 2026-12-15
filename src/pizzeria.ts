import { tables } from './theatrePlan'
import { panel, radial, type Face } from './frontage'
import { type Batch, type V } from './mesh'
import type { Point } from './world'
type Grade = (x: number, z: number) => number
const red = 0xb32c1c,
  wine = 0x761c1a,
  iron = 0x272123,
  cream = 0xf6e5c4,
  brass = 0xb68c54

// Heights in this section are above the local sidewalk. Re-evaluate the
// grade at each seat, string socket and counter endpoint.
export function restaurant(f: Face, light: Batch, grade: Grade, dine: boolean, side: boolean) {
  const { at, box, plate, m, length: L, g } = f
  const y = at(0, 0, 0)[1]
  const pavement = (t: number, d: number) => {
    const [x, , z] = at(t, 0, d)
    return grade(x, z) - y
  }
  const reach = side ? 1.47 : dine ? 2.13 : 1.67
  const eave = side ? 3.01 : dine ? 2.99 : 3.03
  const drop = 0.38
  box(wine, m, 1.23, 0.05, L - 0.12, 3.47, 0.19)
  for (const t of [0.2, 3.14, L - 0.2]) box(red, t, 1.34, 0.157, 0.32, 3.69, 0.26)
  const start = side ? 0.42 : 3.33,
    end = L - 0.42
  const bays = side ? 9 : dine ? 7 : 6
  for (let i = 0; i < bays; i++) {
    const w = (end - start) / bays,
      t = start + w * (i + 0.5)
    const lo = 0.66 + pavement(t, 0.32)
    plate(0x344043, t, (lo + 2.79) / 2, 0.198, w - 0.08, 2.79 - lo)
    box(iron, t - w / 2, 1.59, 0.236, 0.074, 2.55, 0.102)
    plate(0x1c2226, t, 2.47, 0.327, w, 0.071)
    plate(cream, t, 2.51, 0.328, w, 0.026)
    box(0x4b2520, t, lo - 0.055, 0.21, w, 0.13, 0.19)
  }
  if (!side) {
    const x = 1.67,
      h = pavement(x, 0.36)
    box(iron, x, 1.15, 0.15, 2.56, 3.42, 0.068)
    for (const s of [-1, 1]) {
      const t = x + s * 0.57
      box(red, t, h + 1.16, 0.195, 1.09, 2.4, 0.05)
      plate(0x22363a, t, h + 1.57, 0.228, 0.93, 1.34)
      box(brass, x + s * 0.15, h + 1.14, 0.253, 0.04, 0.41, 0.076)
      plate(wine, t, h + 0.48, 0.23, 0.86, 0.63)
    }
    if (dine) {
      panel(f, light, 'address', x, h + 2.57, 0.247, 1.21, 0.27)
      panel(f, light, 'open', L - 1.53, 1.76, 0.293, 1.12, 0.62)
    } else {
      const t = m + 0.18
      // Open centre reveals the kitchen through the service hatch.
      for (const sign of [-1, 1]) box(0x44271c, t + sign * 2.13, 1.57, 0.315, 0.11, 1.82, 0.19)
      box(0x40281c, t, 2.25, 0.317, 4.36, 0.52, 0.2)
      box(0x40281c, t, 0.835, 0.317, 4.36, 0.34, 0.2)
      f.plate(brass, t, 1.945, 0.39, 4.12, 0.032)
      box(brass, t, 1.015, 0.5, 4.48, 0.067, 0.6)
      panel(f, light, 'slice', t, 2.28, 0.422, 2.44, 0.48)
      panel(f, light, 'menu', t + 3.1, 1.72, 0.294, 1.23, 1.56)
      for (let k = -2; k <= 2; k++) {
        g.cyl(0xedbc66, ...at(t + k * 0.72, 1.0815, 0.6), 0.299, 0.066, 0, 0, 14)
        for (let j = 0; j < 7; j++)
          g.cyl(
            j % 2 ? red : wine,
            ...at(t + k * 0.72 + Math.cos(j) * 0.178, 1.1235, 0.6 + Math.sin(j) * 0.18),
            0.046,
            0.018,
            0,
            0,
            7
          )
      }
      for (const s of [-1, 1]) box(iron, t + s * 1.97, 1.37, 0.72, 0.043, 0.66, 0.043)
      box(brass, t, 1.67, 0.57, 4.22, 0.045, 0.41)
    }
  }
  // Corrugated sheet with narrow folded returns and socket-to-socket spans.
  const angle = Math.atan2(drop, reach)
  box(
    dine ? 0xa43422 : 0x75211c,
    m,
    eave + drop * 0.5,
    reach / 2,
    L,
    0.087,
    Math.hypot(reach, drop),
    angle
  )
  const folds = Math.ceil(L / 0.23)
  for (let i = 0; i < folds; i++)
    box(
      dine ? 0xd1533b : 0x993a2a,
      ((i + 0.5) * L) / folds,
      eave + 0.062 + drop * 0.5,
      reach / 2,
      0.026,
      0.041,
      Math.hypot(reach, drop),
      angle
    )
  box(wine, m, eave - 0.08, reach, L, 0.246, 0.12)
  box(cream, m, eave - 0.142, reach + 0.075, L, 0.044, 0.041)
  const n = side ? 18 : 24,
    step = (L - 0.66) / n,
    d = reach - 0.18
  const cable = (j: number) => eave - 0.18 - 0.118 * Math.sin((Math.PI * (j % 6)) / 6)
  for (let j = 0; j <= n; j++) {
    const t = 0.33 + j * step,
      h = cable(j)
    if (j % 6 === 0) {
      box(iron, t, eave - 0.144, d * 0.5, 0.073, 0.08, d + 0.08)
      box(
        iron,
        t,
        eave - 0.431,
        d * 0.39,
        0.069,
        0.075,
        Math.hypot(0.78 * d, 0.58),
        -Math.atan2(0.58, 0.78 * d)
      )
    }
    if (j < n) {
      const dh = cable(j + 1) - h
      box(
        iron,
        t + step / 2,
        h + dh / 2,
        d,
        Math.hypot(step, dh) + 0.012,
        0.025,
        0.03,
        0,
        Math.atan2(dh, step)
      )
    }
    g.cyl(iron, ...at(t, h - 0.05, d), 0.038, 0.124, 0, 0, 7)
    light.oval(j % 7 === 0 ? 0xffb85a : 0xffdfa4, ...at(t, h - 0.154, d), 0.058, 0.078, 0.058)
  }
  if (side) return
  if (dine) {
    for (let i = 0; i < 7; i++) {
      const span = (L - 4.2) / 7,
        l = 3.62 + i * span,
        r = l + span,
        t = (l + r) / 2
      const h = pavement(t, 1.15)
      const a = 0.994 + pavement(l, 1.15),
        b = 0.994 + pavement(r, 1.15)
      box(
        0x604335,
        t,
        (a + b) / 2,
        0.56,
        Math.hypot(span, b - a),
        0.085,
        0.58,
        0,
        Math.atan2(b - a, span)
      )
      g.cyl(iron, ...at(t, h + 0.326, 1.15), 0.057, 0.586)
      g.cyl(iron, ...at(t, h + 0.072, 1.15), 0.204, 0.12)
      g.cyl(red, ...at(t, h + 0.63, 1.15), 0.219, 0.086)
    }
    for (const t of tables) {
      const h = pavement(t, 2.57)
      g.cyl(iron, ...at(t, h + 0.423, 2.57), 0.072, 0.83)
      g.cyl(0x976044, ...at(t, h + 0.86, 2.57), 0.46, 0.075)
      for (const s of [-1, 1]) {
        const a = t + s * 0.81,
          b = pavement(a, 2.57)
        box(red, a, b + 0.54, 2.57, 0.44, 0.082, 0.44)
        box(red, a + s * 0.204, b + 0.78, 2.57, 0.065, 0.48, 0.45)
        for (const u of [-1, 1])
          for (const v of [-1, 1]) box(iron, a + 0.17 * u, b + 0.257, 2.57 + 0.16 * v, 0.035, 0.52, 0.035)
      }
    }
  }
  const top = dine ? 4.115 : 4.33,
    w = dine ? 11.45 : 8.43
  for (const s of [-1, 1]) box(iron, m + s * w * 0.369, 3.97, 0.18, 0.117, 1.58, 0.23)
  box(0x492423, m, top, 0.38, w, 1.38, 0.23)
  panel(f, light, dine ? 'pizza' : 'takeout', m, top, 0.514, w - 0.11, 1.27)
}

export function paintedWall(f: Face, light: Batch) {
  const { m, length: L, box } = f
  box(cream, m, 1.24, 0.016, L, 3.55, 0.064)
  if (L > 10) {
    panel(f, light, 'mural', m, 1.67, 0.094, 9.3, 2.38)
    for (const s of [-1, 1])
      for (let j = 0; j < 4; j++)
        f.plate(
          [red, 0xdf7b29, 0xc2a343, 0x17545a][j],
          m + s * (m / 2 + 2.32),
          1.3 + j * 0.33,
          0.064,
          m - 4.68,
          0.33
        )
  } else panel(f, light, 'pies', m, 1.83, 0.065, L - 1.19, 2.19)
  for (const s of [-1, 1]) radial(f, wine, m + s * (m - 0.42), 2.78, 0.062, 0.094, 0.094)
}

// Interpolate from the dining room's south wall to the parallel parking
// return. Split into short segments so the pavement follows the hill.
export function parking(g: Batch, grade: Grade, a: Point, b: Point) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    L = Math.hypot(dx, dz)
  function at(x: number, z: number, lift = 0.042): V {
    const u = a[0] + (x * dx - z * dz) / L,
      v = a[1] + (x * dz + z * dx) / L
    return [u, grade(u, v) + lift, v]
  }
  function patch(x: number, z: number, X: number, Z: number, c: number, lift?: number) {
    g.quad(at(x, z, lift), at(x, Z, lift), at(X, Z, lift), at(X, z, lift), c)
  }
  for (let x = -5; x < 20; x++) for (let z = 0; z < 11.8; z++) patch(x, z, x + 1, z + 1, 0x57524c)
  for (let i = 0; i <= 5; i++)
    for (let j = 1; j < 6; j++) patch(5.28 + 2.7 * i, j, 5.36 + 2.7 * i, j + 1, 0xdecba0, 0.063)
  for (let j = 0; j < 12; j++) patch(-5, j, -3.2, j + 1, 0xbdb09a, 0.079)
}
