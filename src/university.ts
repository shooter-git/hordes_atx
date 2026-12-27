import { raw } from './column'
import { Batch, type V } from './mesh'
import plan from './data/university.json'
import { dials, clockHeight, shaftCenter } from './universityPlan'
import type { Point } from './world'

const limestone = 0xe0ceac,
  edge = 0xf0debc,
  ochre = 0xbb9468,
  shade = 0x90795b
const bronze = 0x443730,
  gold = 0xc68b35,
  glass = 0x3e4a4c
const tau = Math.PI * 2

// The parts share an elevation datum with the City perimeter. Use the
// multi-part map for setbacks and the university's published peak height.
function solid(g: Batch, p: number[][], lo: number, hi: number, color: number) {
  for (let i = 0; i < p.length; i++) {
    const [x, z] = p[i],
      [X, Z] = p[(i + 1) % p.length]
    g.quad([x, lo, z], [X, lo, Z], [X, hi, Z], [x, hi, z], color)
  }
  g.cap(p as Point[], hi, color)
}

export function mainTower(g: Batch, light: Batch, peak: number) {
  const first = g.pos.length / 3
  const [x, z] = shaftCenter
  solid(g, plan.base.p, 20.8, plan.base.h, limestone)
  solid(g, plan.shaft.p, plan.base.h, plan.shaft.h, limestone)
  solid(g, plan.ledge.p, plan.shaft.h, plan.ledge.h, limestone)
  solid(g, plan.clock.p, plan.shaft.h, plan.clock.h, 0xdac6a3)
  for (const [h, w, d, t, col] of [
    [23.16, 22.6, 21, 0.36, edge],
    [24.16, 20.1, 17.9, 0.68, shade],
    [24.66, 20.35, 18.33, 0.43, edge],
    [67.34, 19.54, 17.34, 0.42, ochre],
    [68.08, 19.98, 17.86, 0.73, edge],
    [69.8, 19.62, 17.32, 0.5, shade],
    [70.3, 20.37, 18, 0.58, limestone],
    [71.97, 20.2, 17.85, 0.32, edge],
  ])
    g.box(col, x, h, z, w, t, d)
  for (let side = 0; side < 4; side++) {
    const a = (side * tau) / 4,
      depth = side % 2 ? 9.43 : 8.28
    const panel = (c: number, u: number, y: number, v: number, w: number, h: number, d: number) =>
      g.box(
        c,
        x + Math.cos(a) * u + Math.sin(a) * v,
        y,
        z + Math.cos(a) * v - Math.sin(a) * u,
        w,
        h,
        d,
        a
      )
    for (const sign of [-1, 1]) {
      panel(edge, sign * 5.45, 46, depth + 0.12, 0.68, 42.8, 0.69)
      panel(ochre, sign * 5.89, 46, depth + 0.04, 0.14, 42.8, 0.33)
      panel(edge, sign * 7.4, 46, depth + 0.12, 0.51, 42.8, 0.55)
      panel(shade, sign * 6.43, 68.84, depth + 0.09, 1.24, 0.96, 0.31)
      panel(ochre, sign * 6.43, 68.84, depth + 0.28, 0.91, 0.7, 0.13)
    }
    for (let i = -1; i <= 1; i++) {
      const u = i * 3.52
      panel(bronze, u, 46.1, depth + 0.03, 1.91, 41.96, 0.23)
      for (let k = 0; k < 15; k++) {
        const y = 26.45 + k * 2.79
        panel(k % 4 === 0 ? 0x455359 : glass, u, y, depth + 0.18, 1.58, 2.13, 0.1)
        panel(0x776957, u, y, depth + 0.255, 0.077, 2.23, 0.074)
        panel(0x776957, u, y + 0.34, depth + 0.255, 1.7, 0.08, 0.074)
        panel(gold, u, y - 1.23, depth + 0.23, 1.66, 0.115, 0.16)
        panel(0x635445, u, y - 1.43, depth + 0.22, 1.44, 0.19, 0.13)
      }
    }
    for (let i = -11; i <= 11; i++) {
      panel(edge, i * 0.703, 71.16, depth + 0.34, 0.15, 1.34, 0.18)
      panel(ochre, i * 0.703, 69.68, depth + 0.34, 0.27, 0.54, 0.4)
    }
  }
  for (const face of dials) {
    const { x, z, angle: a } = face
    const at = (u: number, h: number, v: number): V => [
      x + Math.cos(a) * u + Math.sin(a) * v,
      h,
      z + Math.cos(a) * v - Math.sin(a) * u,
    ]
    const disk = (m: Batch, c: number, r: number, v: number, t: number) =>
      m.cyl(
        c,
        ...at(0, clockHeight, v),
        r,
        t,
        Math.abs(Math.sin(a)) < 0.5 ? Math.PI / 2 : 0,
        Math.abs(Math.sin(a)) > 0.5 ? Math.PI / 2 : 0,
        48
      )
    // Nested disk caps would compete for depth from the Mall. Each
    // annulus here meets its neighbor only along the common edge.
    disk(light, 0xffdda2, 1.93, 0.16, 0.25)
    const rim = (r: number, v: number, i: number) =>
      at(r * Math.sin((i * tau) / 48), clockHeight + r * Math.cos((i * tau) / 48), v)
    for (let j = 0; j < 48; j++) {
      for (const [r, v, R, V, col] of [
        [1.93, 0.285, 2.06, 0.36, bronze],
        [2.06, 0.36, 2.34, 0.45, gold],
        [2.34, 0.45, 2.48, 0.04, shade],
      ])
        g.quad(rim(r, v, j), rim(r, v, j + 1), rim(R, V, j + 1), rim(R, V, j), col)
    }
    const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
    for (const [j, label] of numerals.entries()) {
      const t = (j * tau) / 12
      for (let k = 0; k < label.length; k++) {
        const mark = label[k],
          u = 0.148 * (k - (label.length - 1) * 0.5)
        for (const sign of mark === 'I' ? [0] : [-1, 1]) {
          const offset = u + (mark === 'V' ? sign * 0.049 : 0)
          g.box(
            bronze,
            ...at(
              1.68 * Math.sin(t) + offset * Math.cos(t),
              clockHeight + 1.68 * Math.cos(t) - offset * Math.sin(t),
              0.391
            ),
            0.051,
            0.322,
            0.045,
            a,
            0,
            -t - sign * 0.316
          )
        }
      }
    }
    for (const sign of [-1, 1]) {
      g.box(edge, ...at(sign * 2.92, 76.14, 0.045), 0.69, 8.17, 0.49, a)
      g.box(ochre, ...at(sign * 2.92, 79.44, 0.13), 0.94, 0.38, 0.77, a)
      g.box(limestone, ...at(sign * 2.92, 80.04, 0.19), 1.21, 0.81, 0.78, a)
    }
    for (const h of [72.66, 79.1, 80.62]) g.box(edge, ...at(0, h, 0.12), 7.46, 0.31, 0.56, a)
  }
  // The crown has four narrow projections, leaving deep notches on the
  // diagonals. Frame the recesses with limestone piers and a metal cap.
  solid(g, plan.crown.p, 80.85, 90.83, 0x514335)
  solid(g, plan.crown.p, 90.83, 91.54, edge)
  const topX = -1.39,
    topZ = -28.99
  for (let i = 0; i < plan.crown.p.length; i++) {
    const [x, z] = plan.crown.p[i],
      [X, Z] = plan.crown.p[(i + 1) % plan.crown.p.length]
    const d = Math.hypot(X - x, Z - z),
      angle = -Math.atan2(Z - z, X - x)
    const n = d > 3.1 ? 3 : 1
    for (let j = 0; j < n; j++) {
      const px = x + ((X - x) * j) / n,
        pz = z + ((Z - z) * j) / n
      g.box(limestone, px, 85.95, pz, 0.44, 10.1, 0.54, angle)
      for (const h of [81.38, 89.62, 90.34]) g.box(ochre, px, h, pz, 0.69, 0.44, 0.74, angle)
    }
    for (const h of [81.12, 90.68, 91.53])
      g.box(h === 91.53 ? gold : edge, (x + X) / 2, h, (z + Z) / 2, d + 0.26, 0.31, 0.38, angle)
    const dx = topX + (x - topX) * 0.59,
      dz = topZ + (z - topZ) * 0.59
    g.quad(
      [x, 91.65, z],
      [X, 91.65, Z],
      [topX + (X - topX) * 0.59, peak - 0.39, topZ + (Z - topZ) * 0.59],
      [dx, peak - 0.39, dz],
      0x826444
    )
  }
  g.cap(
    plan.crown.p.map(([x, z]) => [topX + (x - topX) * 0.59, topZ + (z - topZ) * 0.59]),
    peak - 0.39,
    0x897658
  )
  g.cyl(gold, topX, peak - 0.195, topZ, 0.56, 0.39)
  // Reserve a small UV band for the painted floodlight falloff. Use
  // local height so lighting follows the masonry on all four elevations.
  const pos = raw(g.pos),
    uv = raw(g.uv)
  for (let i = first; i < g.pos.length / 3; i++) {
    const u = Math.abs(pos[3 * i] - x),
      v = Math.abs(pos[3 * i + 2] - z)
    uv[2 * i] = 5200 + Math.min(u, v)
    uv[2 * i + 1] = pos[3 * i + 1]
  }
}

export function southHall(g: Batch) {
  const facade = 27.62,
    center = -0.41
  // Trim the upper hall and roof equipment back to the interior
  // light courts in the City polygon. The west opening intersects the
  // northwest corner of the separate mapped hall part.
  const hall = plan.hall.p
  const west = plan.courts[0]
  solid(
    g,
    [
      hall[0],
      hall[1],
      [-12.88, 12.03],
      [west[1][0] + 0.12, 12.03],
      [west[0][0] + 0.12, 4.86],
      ...hall.slice(3),
    ],
    20.9,
    24.35,
    0xc99573
  )
  for (const ring of plan.courts) {
    for (let j = 0; j < ring.length; j++) {
      const [x, z] = ring[j],
        [X, Z] = ring[(j + 1) % ring.length]
      const d = Math.hypot(X - x, Z - z),
        angle = -Math.atan2(Z - z, X - x)
      g.quad([x, 1, z], [X, 1, Z], [X, 21, Z], [x, 21, z], 0xb59b76)
      g.box(edge, (x + X) / 2, 21.24, (z + Z) / 2, d + 0.12, 0.49, 0.32, angle)
    }
    g.cap(ring as Point[], 2.18, 0x675f50)
  }
  g.box(limestone, center, 13, facade - 0.69, 39.4, 22.74, 1.38)
  // Sills on the raised south elevation. The plaza is two metres above
  // the reference height at the center of the Main Building.
  const gallery = (x: number, z: number, base: number, r: number) => {
    const start = base + 4.13
    g.box(bronze, x, base + 2.08, z, r * 2, 4.23, 0.122)
    g.cyl(0x3d4744, x, start, z, r, 0.12, Math.PI / 2, 0, 28)
    for (let j = 0; j <= 8; j++) {
      const a = (j * Math.PI) / 8,
        cos = Math.cos(a),
        sin = Math.sin(a)
      const beam = (t: number, off: number): V => [
        x + r * cos * t - sin * off,
        start + r * sin * t + cos * off,
        z + 0.117,
      ]
      g.quad(beam(0, -0.036), beam(1, -0.036), beam(1, 0.036), beam(0, 0.036), 0x98704f)
    }
    g.box(ochre, x, start, z + 0.153, 2 * r, 0.138, 0.12)
    for (const s of [-1, 1]) {
      const u = x + s * r * 0.47
      g.box(0x52605c, u, base + 2.13, z + 0.09, r * 0.83, 3.66, 0.068)
      for (const side of [-1, 1])
        g.box(0x865f40, u + side * r * 0.406, base + 2.14, z + 0.18, 0.11, 3.83, 0.164)
      g.box(0xb9874e, x + s * 0.238, base + 1.66, z + 0.315, 0.082, 0.61, 0.091)
      for (const y of [base + 1.41, base + 1.93])
        g.box(0x94613b, x + s * 0.235, y, z + 0.229, 0.13, 0.104, 0.218)
      g.box(0x916f52, u, base + 2.31, z + 0.15, 0.064, 2.14, 0.11)
      g.box(0x554636, x + s * r * 0.47, base + 0.7, z + 0.15, r * 0.83, 0.79, 0.12)
      g.box(shade, x + s * (r + 0.061), base + 2.09, z + 0.075, 0.18, 4.2, 0.261)
      g.box(limestone, x + s * (r + 0.35), base + 2.08, z + 0.18, 0.49, 4.17, 0.47)
      g.box(edge, x + s * (r + 0.35), start, z + 0.26, 0.85, 0.32, 0.68)
      for (const h of [base + 0.35, base + 1.23, base + 3.4])
        g.box(ochre, x + s * r * 0.47, h, z + 0.176, r * 0.93, 0.071, 0.093)
    }
    for (let i = 0; i < 17; i++) {
      const a = ((i + 0.5) * Math.PI) / 17
      g.box(
        i === 8 ? edge : i % 2 ? 0xc5ad88 : 0xd3bd98,
        x + (r + 0.23) * Math.cos(a),
        start + (r + 0.23) * Math.sin(a),
        z + 0.25,
        ((r + 0.23) * Math.PI) / 17,
        i === 8 ? 0.74 : 0.43,
        0.51,
        0,
        0,
        a - Math.PI / 2
      )
    }
  }
  for (let i = -3; i <= 3; i++) {
    const x = center + i * 5.48
    gallery(x, facade + 0.08, 1.74, 1.97)
    g.box(shade, x, 13.63, facade + 0.089, 2.61, 5.83, 0.18)
    g.box(0x4e5351, x, 13.58, facade + 0.205, 2.11, 5.27, 0.081)
    g.box(0x715d46, x, 13.58, facade + 0.27, 0.122, 5.27, 0.094)
    for (const y of [12.48, 14.46, 15.36]) g.box(0x715d46, x, y, facade + 0.27, 2.16, 0.11, 0.091)
    for (const s of [-1, 1]) {
      g.box(edge, x + s * 1.41, 13.79, facade + 0.15, 0.35, 6.04, 0.63)
      g.box(0xc7af87, x + s * 1.41, 16.44, facade + 0.24, 0.56, 0.49, 0.83)
    }
    g.box(limestone, x, 16.97, facade + 0.21, 3.53, 0.7, 0.74)
    g.box(shade, x, 17.02, facade + 0.6, 2.38, 0.33, 0.053)
    g.box(edge, x, 10.72, facade + 0.26, 3.32, 0.47, 0.88)
    g.box(0xc48768, x, 21.38, facade + 0.04, 5.45, 4.64, 0.16)
    g.box(0x564938, x, 21.29, facade + 0.24, 2.29, 3.02, 0.34)
    g.box(0x796044, x, 21.3, facade + 0.43, 0.13, 3.03, 0.091)
    for (const s of [-1, 1]) g.box(edge, x + s * 1.34, 21.29, facade + 0.25, 0.39, 3.73, 0.49)
    g.box(limestone, x, 23, facade + 0.27, 3.17, 0.47, 0.65)
    for (let j = -3; j <= 3; j++) g.box(ochre, x + j * 0.41, 20.05, facade + 0.63, 0.142, 1.16, 0.15)
    g.box(limestone, x, 20.59, facade + 0.64, 3.07, 0.171, 0.27)
  }
  for (const h of [8.29, 8.82, 9.62, 18.12, 18.78, 23.89, 24.34])
    g.box(h === 8.82 || h === 18.12 ? shade : edge, center, h, facade + 0.1, 40.23, 0.38, 1.34)
  // The paired door leaves face the upper terrace. Keep the
  // center unobstructed and frame the outer bays with simple cloth flags.
  for (const sign of [-1, 1]) {
    const pole = center + sign * 11
    g.box(0x493e36, pole, 6.9, 28.31, 0.078, 4.27, 0.078)
    g.box(0x493e36, pole + sign * 0.67, 8.59, 28.31, 1.51, 0.071, 0.071)
    for (let j = 0; j < 6; j++) {
      const edge = (k: number, h: number): V => [
        pole + sign * (0.091 + k * 0.198),
        h - 0.11 * Math.sin(0.45 * k),
        28.33 + 0.095 * Math.cos(1.58 * k),
      ]
      g.quad(
        edge(j, 4.72),
        edge(j + 1, 4.72),
        edge(j + 1, 8.54),
        edge(j, 8.54),
        j % 3 ? 0xb4502c : 0xa54829
      )
    }
  }
  const front = plan.hall.p[6][1] + 1.77
  const ridge = 18.45
  g.quad([-23.9, 24.48, front], [21, 24.48, front], [16, 27.16, ridge], [-19, 27.16, ridge], 0x8d5a49)
  g.quad([-19, 27.16, ridge], [16, 27.16, ridge], [21, 24.48, 14.32], [-23.9, 24.48, 14.32], 0x7d4f40)
  for (const s of [-1, 1]) {
    // Three transverse openings on each return wall of the court.
    const wall = s < 0 ? -19.98 : 19.09
    for (let j = 0; j < 3; j++) {
      const z = 29.81 + j * 4.4
      g.box(limestone, wall, 11.21, z, 0.4, 19.59, 4.41)
      for (const h of [5.07, 13.54]) {
        g.box(shade, wall - s * 0.26, h, z, 0.21, 5.7, 2.49)
        g.box(glass, wall - s * 0.38, h, z, 0.12, 5.29, 2.14)
        g.box(ochre, wall - s * 0.47, h, z, 0.101, 5.29, 0.104)
        for (const y of [-1.45, 0.45, 1.64]) g.box(ochre, wall - s * 0.47, h + y, z, 0.095, 0.087, 2.14)
        for (const y of [-2.95, 2.95]) g.box(edge, wall - s * 0.28, h + y, z, 0.64, 0.33, 2.93)
      }
    }
    for (const h of [8.82, 9.62, 18.12, 20.52]) g.box(edge, wall, h, 34.41, 1.19, 0.42, 14.55)
    const x = s === 1 ? 21 : -23.9
    g.quad(
      [x, 24.48, 14.32],
      [x, 24.48, front],
      [x - 5 * s, 27.16, ridge],
      [x - 5 * s, 27.16, ridge - 0.01],
      0x825140
    )
    for (let j = 0; j < 3; j++) {
      const a = center + s * (22.72 + j * 5.05)
      g.box(limestone, a, 11.32, 41.29, 5.06, 19.64, 0.72)
      gallery(a, 41.75, 2.08, 1.77)
      g.box(0x493f36, a, 13.59, 41.74, 1.96, 5.38, 0.31)
      g.box(ochre, a, 16.58, 41.86, 2.67, 0.37, 0.49)
      g.box(edge, a, 10.75, 41.88, 2.7, 0.36, 0.54)
    }
    for (const h of [8.8, 18.11, 20.52]) g.box(edge, center + s * 27.61, h, 41.34, 15.64, 0.61, 1.7)
    // The wings end in flat terraces behind a coping, front and sides.
    g.box(edge, center + s * 27.61, 21.16, 41.3, 15.88, 0.42, 1.87)
    for (const u of [20.1, 35.5]) g.box(edge, center + s * u, 21.2, 33.4, 0.5, 0.5, 14.4)
    g.box(0xa79d8e, center + s * 27.8, 21, 33.3, 14.9, 0.12, 14.1)
    g.box(edge, s < 0 ? -34.9 : 34.3, 21.2, 14.9, 0.5, 0.5, 22.4)
  }
  // The wings follow the narrow arms of the City outline. Separate
  // roof runs leave the terraces and the landing on the east side open.
  const tiles = (u: number, start: number, end: number, span: number) => {
    const pitch = 2.31
    for (const sign of [-1, 1]) {
      const x = u + (sign * span) / 2
      g.quad(
        [x, 21.32, start],
        [x, 21.32, end],
        [u, 21.32 + pitch, end - 4],
        [u, 21.32 + pitch, start + 4],
        sign === 1 ? 0x8f5b49 : 0x825140
      )
      g.box(0xe4cda7, x, 21.13, (start + end) / 2, 0.45, 0.51, end - start)
      const z = sign === 1 ? end : start
      g.quad(
        [u - span / 2, 21.32, z],
        [u + span / 2, 21.32, z],
        [u + 0.014, 21.32 + pitch, z - sign * 4],
        [u - 0.014, 21.32 + pitch, z - sign * 4],
        0x8d5a49
      )
      g.box(0xcca888, u, 21.1, z, span, 0.49, 0.43)
      // Narrow bands of weathered tile break up the long sloping surfaces.
      for (let j = 1; j < 15; j++) {
        const t = j / 15
        g.box(
          j % 3 === 0 ? 0x9c6552 : 0x84513f,
          x + (u - x) * t,
          21.324 + pitch * t,
          (start + end) / 2,
          0.097,
          0.06,
          end - start - t * 8
        )
      }
    }
    g.box(0x9c6552, u, 21.32 + pitch, (start + end) / 2, 0.3, 0.28, end - start - 7.78)
  }
  tiles(-27.86, -41.27, 3.9, 16.12)
  tiles(27.6, -41.13, 0.5, 16.11)
  // Between tile and terrace: a white membrane in the west, a garden in the east.
  g.box(0xd8d6d0, -27.2, 21, 14.3, 6, 0.12, 18.4)
  for (const [z, d] of [[14.3, 7.8], [21.3, 3.3]]) g.box(0x55643f, 25.5, 21, z, 3.8, 0.12, d)
  // Low curbs and skylight ribs over the inner roof.
  for (const u of [-9.1, 8.14]) {
    g.box(0xbca485, u, 21.43, -6.48, 11.91, 0.88, 14.34)
    for (let i = 0; i < 6; i++) {
      g.box(0x586461, u + (i - 2.5) * 1.83, 21.91, -6.48, 1.68, 0.16, 13.74)
      for (const sign of [-1, 1])
        g.box(0x96a4a4, u + (i - 2.5) * 1.83, 22.016, -6.48 + sign * 3.42, 1.45, 0.081, 6.48)
    }
  }
  for (let i = -21; i <= 21; i++) g.box(0x986150, center + i * 0.91, 24.51, front, 0.32, 0.27, 0.49)
}
