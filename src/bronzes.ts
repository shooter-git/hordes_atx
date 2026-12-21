import { Vector3 } from 'three'
import { type Batch, type V } from './mesh'
import { angle } from './fountainPlan'
type Station = [number, number, number, number, number?]
const bronze = 0x34463c,
  light = 0x5b7562,
  deep = 0x20312c,
  edge = 0x80907b
// Loft a patinated casting along a spine. Project the previous frame
// onto each tangent plane so curved limbs have continuous highlights.
export function bronzes(g: Batch, at: (x: number, y: number, z: number) => V) {
  const cast = (color: number, path: Station[], n = 8, pleats = 0) => {
    const centers = path.map(([x, y, z]) => new Vector3(x, y, z))
    let radial = new Vector3(1, 0, 0)
    path.forEach(([, , , r, d = r], j) => {
      const tangent = centers[Math.min(centers.length - 1, j + 1)]
        .clone()
        .sub(centers[Math.max(0, j - 1)])
        .normalize()
      if (j === 0 && Math.abs(tangent.x) > 0.92) radial.set(0, 0, 1)
      const other = tangent.clone().cross(radial).normalize()
      radial = other.clone().cross(tangent).normalize()
      const start = g.pos.length / 3
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n,
          fold = pleats ? Math.sin(pleats * a + j * 0.46) : 0
        const p = centers[j]
          .clone()
          .addScaledVector(radial, r * Math.cos(a) * (1 + 0.13 * fold))
          .addScaledVector(other, d * Math.sin(a) * (1 + 0.13 * fold))
        g.vertex(...at(p.x, p.y, p.z), color, 0, 0, 0.9 + 0.28 * fold + 0.17 * Math.sin(a * 3 + j * 0.38))
        if (j) {
          const b = start + i,
            c = start + ((i + 1) % n)
          g.idx.push(b - n, c - n, c, b - n, c, b)
        }
      }
      for (let i = 2; i < n; i++) {
        if (j === 0) g.idx.push(start, start + i, start + i - 1)
        if (j === path.length - 1) g.idx.push(start, start + i - 1, start + i)
      }
    })
  }
  const oval = (
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0
  ) => g.oval(c, ...at(x, y, z), w, h, d, rx, ry - angle, rz)
  function head(x: number, y: number, z: number, r: number, helm = false) {
    oval(light, x, y, z, r * 0.77, r * 1.13, r * 0.91)
    oval(bronze, x, y + r * 0.42, z - r * 0.22, r * 0.88, r * 0.87, r * 0.96)
    oval(light, x, y - r * 0.14, z + r * 0.91, r * 0.16, r * 0.32, r * 0.24, -0.32)
    if (helm) {
      oval(deep, x, y + r * 0.54, z, r * 1.25, r * 0.18, r * 1.28)
      oval(bronze, x, y + r * 0.73, z, r, r * 0.72, r)
    }
    for (const s of [-1, 1]) {
      oval(deep, x + s * 0.33 * r, y + r * 0.12, z + r * 0.81, r * 0.22, r * 0.098, r * 0.082)
      oval(edge, x + s * 0.34 * r, y + r * 0.28, z + r * 0.79, r * 0.3, r * 0.09, r * 0.14, 0, s * 0.35)
    }
  }
  // Eagle figurehead and the flared sides of the vessel.
  cast(
    bronze,
    [
      [0, 42.2, -16.2, 0.48, 1.66],
      [0, 42.88, -16.55, 1.37, 2.15],
      [0, 44.19, -16.69, 1.69, 2.38],
      [0, 44.4, -16.65, 1.72, 2.41],
    ],
    16
  )
  cast(light, [
    [0, 43.26, -14.98, 0.29],
    [0, 44.15, -14.39, 0.41],
    [0, 44.41, -14.13, 0.28],
    [0, 44.33, -13.68, 0.083],
    [0, 44.12, -13.65, 0.018],
  ])
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      cast(
        i % 3 ? light : bronze,
        [
          [s * 0.17, 44.11, -14.46, 0.078],
          [s * 0.87, 44.32 - i * 0.071, -14.59, 0.12],
          [s * (1.94 - 0.1 * i), 44.13 - i * 0.121, -15.18, 0.024],
        ],
        6
      )
    // Two lower figures stand behind the central drapery.
    const x = s * 1.09
    for (const side of [-1, 1]) {
      const a = x + side * 0.179
      cast(bronze, [
        [a, 43.11, -17.23, 0.137],
        [a, 43.85, -17.36, 0.109],
        [a, 44.44, -17.45, 0.163],
      ])
      cast(light, [
        [x + side * 0.31, 45.25, -17.42, 0.114],
        [x + side * 0.43, 44.88, -17.34, 0.095],
        [x + side * 0.31, 44.59, -17.04, 0.068],
      ])
    }
    cast(bronze, [
      [x, 44.23, -17.48, 0.371, 0.24],
      [x, 44.58, -17.48, 0.283, 0.2],
      [x, 45.22, -17.44, 0.426, 0.219],
      [x, 45.33, -17.44, 0.154],
      [x, 45.5, -17.44, 0.109],
    ])
    head(x, 45.64, -17.34, 0.181, true)
    // Pinions overlap in two ranks, each terminating in a separate tip.
    for (let i = 0; i < 15; i++) {
      const t = i / 14
      cast(
        i % 3 ? bronze : light,
        [
          [0.18 * s, 46.32, -16.76, 0.13],
          [s * 0.88, 46.84 - t * 0.88, -17.04, 0.169, 0.117],
          [s * (1.61 - 0.39 * t), 47.22 - t * 1.89, -17.26, 0.157, 0.095],
          [s * (2.71 - 1.64 * t), 47.6 - t * 2.79, -17.8, 0.018],
        ],
        7
      )
    }
    for (let i = 0; i < 7; i++)
      cast(
        light,
        [
          [s * 0.22, 46.29, -16.62, 0.1],
          [s * 0.83, 46.82 - i * 0.119, -16.87, 0.137],
          [s * (1.82 - i * 0.14), 47.27 - i * 0.297, -17.12, 0.012],
        ],
        6
      )
    cast(light, [
      [s * 0.287, 46.42, -16.2, 0.134],
      [s * 0.58, 46.62, -16.18, 0.117],
      [s * 0.81, 46.83, -16.08, 0.091],
      [s * 1.02, 47.28, -15.99, 0.067],
      [s * 1.063, 47.38, -15.98, 0.089],
    ])
  }
  cast(
    light,
    [
      [0.04, 44.26, -16.5, 0.81, 0.67],
      [0.05, 44.56, -16.43, 0.69, 0.48],
      [-0.04, 45.13, -16.33, 0.52, 0.372],
      [-0.09, 45.66, -16.28, 0.362, 0.294],
      [0.04, 46, -16.25, 0.26, 0.191],
      [0, 46.34, -16.22, 0.388, 0.238],
      [0, 46.47, -16.21, 0.318, 0.187],
      [0, 46.56, -16.21, 0.121],
      [0, 46.71, -16.21, 0.123],
    ],
    36,
    12
  )
  head(0, 46.88, -16.17, 0.196)
  cast(bronze, [
    [-1.06, 47.18, -16, 0.046],
    [-1.07, 47.62, -16, 0.066],
    [-1.07, 47.71, -16, 0.139],
  ])
  cast(edge, [
    [-1.07, 47.68, -16, 0.117],
    [-1.01, 47.8, -16, 0.096],
    [-1.09, 47.99, -16, 0.011],
  ])
  for (let i = 0; i < 9; i++)
    cast(
      light,
      [
        [1.03, 47.28, -16, 0.028],
        [1.16 + i * 0.018, 47.51, -16, 0.038],
        [1.07 + i * 0.063, 47.94 - i * 0.053, -16.03, 0.006],
      ],
      5
    )
  // Three hippocamps. Turn the outer heads away from the central horse.
  for (const s of [-1, 0, 1]) {
    const x = s * 2.57,
      z = s ? -12.36 : -11.46
    const horse = (u: number, y: number, v: number, r: number, d = r): Station => [
      x + u + v * s * 0.29,
      y,
      z + v,
      r,
      d,
    ]
    cast(
      bronze,
      [
        horse(-s * 0.8, 42.31, -2.64, 0.15),
        horse(-s * 0.56, 42.53, -1.79, 0.362),
        horse(-s * 0.24, 42.78, -0.9, 0.461, 0.599),
        horse(0, 42.88, 0, 0.49, 0.596),
        horse(0, 43.37, 0.14, 0.354, 0.48),
        horse(0, 43.88, 0.48, 0.252, 0.362),
        horse(s * 0.17, 44.03, 0.74, 0.228, 0.299),
        horse(s * 0.29, 43.86, 1.05, 0.169, 0.261),
        horse(s * 0.45, 43.54, 1.37, 0.18, 0.192),
        horse(s * 0.46, 43.48, 1.44, 0.147, 0.13),
      ],
      12
    )
    for (let k = 0; k < 9; k++) {
      const t = k / 9
      cast(
        k % 2 ? light : bronze,
        [
          horse(s * 0.07, 44.12 - 0.91 * t, 0.62 - 0.59 * t, 0.095),
          horse(-0.09, 44.27 - 0.83 * t, 0.32 - 0.77 * t, 0.12),
          horse(-0.071, 44.06 - 0.82 * t, -0.09 - 0.88 * t, 0.014),
        ],
        6
      )
    }
    for (const d of [-1, 1]) {
      const lift = d === s ? 0.28 : 0
      cast(light, [
        horse(0.29 * d, 42.93, 0, 0.193),
        horse(0.36 * d, 42.76 + lift, 0.47, 0.158),
        horse(0.47 * d, 42.89 + lift, 1.06, 0.114),
        horse(0.53 * d, 42.55 + lift, 1.42, 0.082),
        horse(0.49 * d, 42.41 + lift, 1.48, 0.121),
        horse(0.48 * d, 42.37 + lift, 1.63, 0.145),
      ])
      cast(
        light,
        [
          horse(d * 0.13, 44.12, 0.71, 0.094),
          horse(d * 0.18, 44.25, 0.61, 0.069),
          horse(d * 0.206, 44.4, 0.57, 0.012),
        ],
        6
      )
      oval(deep, x + 0.43 * s + d * 0.184, 43.979, z + 0.91, 0.049, 0.041, 0.059)
      oval(deep, x + 0.86 * s + d * 0.118, 43.59, z + 1.455, 0.034, 0.051, 0.057)
      // Low wakes around the submerged tail.
      for (let k = 0; k < 3; k++)
        cast(
          k === 0 ? light : bronze,
          [
            horse(d * (0.31 + k * 0.14), 42.31, -1.91, 0.07),
            horse(d * (0.67 + k * 0.16), 42.49, -0.72, 0.12),
            horse(d * (0.75 + k * 0.16), 42.39, 0.27, 0.058),
          ],
          6
        )
    }
    if (s) {
      const r = x - s * 0.17
      cast(light, [
        [r, 42.92, z - 1.04, 0.28, 0.26],
        [r, 43.57, z - 1.07, 0.245, 0.174],
        [r + s * 0.12, 44.04, z - 0.86, 0.343, 0.231],
        [r + s * 0.16, 44.24, z - 0.78, 0.116],
      ])
      head(r + s * 0.16, 44.38, z - 0.73, 0.161)
      for (const d of [-1, 1]) {
        cast(bronze, [
          [r + 0.26 * d, 44.027, z - 0.89, 0.128],
          [r + 0.41 * d, 43.77, z - 0.49, 0.096],
          [r + 0.31 * d, 43.66, z + 0.12, 0.061],
          [r + 0.29 * d, 43.67, z + 0.18, 0.074],
        ])
        cast(bronze, [
          [r + 0.24 * d, 43.21, z - 1.12, 0.167],
          [x + 0.54 * d, 43.12, z - 0.45, 0.119],
          [x + 0.56 * d, 42.63, z - 0.81, 0.098],
          [x + 0.55 * d, 42.42, z - 1.6, 0.046],
        ])
      }
    }
  }
}
