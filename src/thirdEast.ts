import { avenue, inAvenue } from './avenuePlan'
import {
  fronts,
  shaft301,
  base301,
  upper301,
  atriumCenter,
  ridge301,
  roof301,
  garage301,
  parking301,
  isThirdEast,
  type ThirdPlate,
} from './thirdEastPlan'
import { radial, wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { display } from './shopGlass'
import { probeWindows, windowBand } from './windowGrid'
import type { Building } from './world'

type Ground = (x: number, z: number) => number
const granite = 0xc9a28c,
  champagne = 0xc4ae87,
  quartz = 0xd7b69e,
  silver = 0xc1cccc,
  steel = 0x687575,
  metal = 0x858c8c,
  cream = 0xe3d6bc,
  pale = 0xe7ddd0,
  bronze = 0x5b4432,
  shade = 0x806c5f,
  charcoal = 0x283138,
  white = 0xefede6,
  limestone = 0xd6c3a0,
  ink = 0x192534,
  glass = 0x25455b
function side(g: Batch, q: ThirdPlate, i: number) {
  const p = q[0]
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function face(g: Batch, u: number, v: number, U: number, V: number) {
  return wall(g, avenue(u, v), avenue(U, V), 0)
}
function masonry(f: Face, c: number, y: number, Y: number, d = 0, brick = false) {
  f.plate(c, f.m, (y + Y) / 2, d, f.length, Y - y)
  const u = brick ? 1000 : 3000,
    U = u + f.length / (brick ? 0.245 : 1.32),
    pitch = brick ? 0.089 : 0.643
  f.g.uv.splice(-8, 8, u, y / pitch, U, y / pitch, U, Y / pitch, u, Y / pitch)
}
function shell(g: Batch, p: ThirdPlate, c: number, roof: number, brick = false) {
  for (let i = 0; i < p[0].length; i++) masonry(side(g, p, i), c, p[1] ?? 13, p[2], 0, brick)
  g.cap(p[0], p[2], roof)
}
function pane(
  f: Face,
  c: number,
  t: number,
  y: number,
  d: number,
  w: number,
  h: number,
  count: number,
  phase: number
) {
  f.plate(c, t, y, d, w, h)
  windowBand(f.g, count, Math.floor(y / 3.98), phase)
}
function pier(f: Face, c: number, t: number, lo: number, hi: number, d: number, w: number, back = 0) {
  f.plate(c, t, (lo + hi) / 2, d, w, hi - lo)
  if (c === limestone) {
    const u = 3000.11,
      U = u + w / 1.3,
      y = lo / 0.644,
      Y = hi / 0.644
    f.g.uv.splice(-8, 8, u, y, U, y, U, Y, u, Y)
  }
  for (const s of [-1, 1]) {
    const x = t + (s * w) / 2
    f.g.quad(f.at(x, lo, back), f.at(x, lo, d), f.at(x, hi, d), f.at(x, hi, back), c)
  }
}
function triangle(g: Batch, a: V, b: V, c: V, color: number) {
  const i = g.pos.length / 3
  g.vertex(...a, color)
  g.vertex(...b, color)
  g.vertex(...c, color)
  g.idx.push(i, i + 1, i + 2)
}

function sill(f: Face, t: number, ground: Ground) {
  const [x, , z] = f.at(t, 0, 0.19)
  return ground(x, z) + 0.11
}
function pos(u: number, y: number, v: number): V {
  const [x, z] = avenue(u, v)
  return [x, y, z]
}

// One light granite frame carries the series of uninterrupted blue glass
// ribbons around the orthogonal steps. The inner channel reads as a single
// vertical surface, separated from the spandrels by two deep shadow lines.
function tower(g: Batch, near: boolean) {
  for (const [index, p] of shaft301.entries()) {
    const y = p[1]!,
      top = p[2],
      rows = [14, 3, 2][index],
      pitch = (top - y) / rows
    // Decompose the stepped roof into strips. This avoids collinear
    // triangles at the outside corners after conversion to world axes.
    const strips = [
      [13.54, 1078.12, 1082.42],
      [10.24, 1071.25, 1078.12],
      [13.54, 1067.94, 1071.25],
      [16.87, 1064.96, 1067.94],
    ]
    for (const [k, [u, v, V]] of strips.slice(0, 4 - index).entries()) {
      const U = 85.99 - u
      for (const s of k ? [-1, 1] : [1]) {
        const z = (v: number) => ridge301 + s * (v - ridge301)
        g.quad(pos(u, top, z(v)), pos(u, top, z(V)), pos(U, top, z(V)), pos(U, top, z(v)), 0x968d80)
      }
    }
    for (let i = 0; i < p[0].length; i++) {
      const f = side(g, p, i)
      masonry(f, quartz, y, top)
      const [, v] = inAvenue(...p[0][i]),
        [, V] = inAvenue(...p[0][(i + 1) % p[0].length])
      const slot = Math.abs((v + V) / 2 - ridge301) < 0.05
      const cheek = Math.abs(Math.abs(v - ridge301) - 2.15) < 0.05 && Math.abs(v - V) < 0.05
      const n = Math.max(2, Math.round(f.length / 1.78))
      if (cheek) {
        f.plate(0x3e4c56, f.m, (top + y) / 2, 0.07, f.length, top - y)
        continue
      }
      for (let j = 0; j < rows; j++) {
        const Y = y + (j + 0.5) * pitch
        pane(
          f,
          slot ? 0x365970 : 0x244e6e,
          f.m,
          Y,
          0.11,
          f.length - 0.038,
          slot ? pitch - 0.06 : pitch * 0.652,
          slot ? 4 : n,
          200 + i * 46
        )
        if (near && !slot) f.plate(0x8c796b, f.m, Y - pitch * 0.337, 0.128, f.length, 0.079)
      }
      if (slot || near || n > 12) {
        const cols = slot ? 4 : n
        for (let k = 1; k < cols; k++) {
          const t = (f.length * k) / cols
          if (!slot && n > 12 && k % 5 === 0) {
            pier(f, quartz, t, y, top, 0.22, 1.036)
          } else if (slot) {
            f.plate(steel, t, (y + top) / 2, 0.195, 0.097, top - y)
          } else if (near) {
            for (let k = 0; k < rows; k++)
              f.plate(0x9dacae, t, y + (k + 0.5) * pitch, 0.169, 0.063, pitch * 0.654)
          }
        }
      }
      if (!slot) {
        f.box(granite, f.m, top + 0.385, -0.191, f.length, 0.769, 0.386)
        if (near) f.plate(cream, f.m, top + 0.799, 0.083, f.length, 0.071)
      }
    }
  }
}

// North and south slopes of a longitudinal glass roof. Each sloping
// lite has a dark transom and bright lip. Add an exposed end at each tip.
function skylight(
  g: Batch,
  start: number,
  end: number,
  v: number,
  r: number,
  peak: number,
  near: boolean
) {
  const n = Math.round((end - start) / (near ? 1.82 : 4.42))
  for (const s of [-1, 1]) {
    const pt = (u: number, d: number, h = 0) => pos(u, peak - d + h, v + s * d)
    g.quad(pt(start, 0), pt(start, r), pt(end, r), pt(end, 0), s < 0 ? 0x427294 : 0x62849c)
    for (let k = 0; k <= n; k++) {
      const u = start + ((end - start) * k) / n
      g.quad(
        pt(u - 0.048, 0, 0.081),
        pt(u - 0.048, r, 0.081),
        pt(u + 0.048, r, 0.081),
        pt(u + 0.048, 0, 0.081),
        steel
      )
    }
    for (let k = 0; k < 4; k++) {
      const d = (k * r) / 4
      g.quad(
        pt(start, d, 0.087),
        pt(end, d, 0.087),
        pt(end, d + 0.085, 0.087),
        pt(start, d + 0.085, 0.087),
        silver
      )
    }
  }
  for (const u of peak === roof301 ? [start, end] : [end]) {
    const f = u === start ? face(g, u, v - r, u, v + r) : face(g, u, v + r, u, v - r)
    triangle(g, f.at(0, peak - r, 0), f.at(r, peak, 0), f.at(2 * r, peak - r, 0), glass)
    for (const s of [-1, 1]) {
      for (let k = s === 1 ? 0 : 1; k < 4; k++) {
        const t = r + (s * r * k) / 4,
          y = peak - (r * k) / 4
        g.quad(
          f.at(t, peak - r, 0.034),
          f.at(t + 0.055, peak - r, 0.034),
          f.at(t + 0.055, y, 0.034),
          f.at(t, y, 0.034),
          steel
        )
      }
      for (let k = 0; k < 3; k++) {
        const a = r + (s * r * k) / 3,
          b = r + s * r,
          y = peak - (r * k) / 3
        g.quad(
          f.at(a, y, 0.077),
          f.at(b, peak - r, 0.077),
          f.at(b, peak - r - 0.132, 0.077),
          f.at(a, y - 0.132, 0.077),
          k ? silver : cream
        )
      }
    }
  }
}

// Novum's new west portal. The public glass plane is solid in the city
// model. Behind the fine mullions the floor, walls and chevrons give the
// window display true parallax, without a new interactive entrance.
function portal(g: Batch, ground: Ground, near: boolean, lighting?: Batch) {
  const v = atriumCenter,
    r = 5.34,
    top = 27.65,
    mid = 5.34
  const f = face(g, -18.8, v - r, -18.8, v + r)
  const y = sill(f, mid, ground)
  const rear = face(g, 8.45, v - r, 8.45, v + r)
  const mat = lighting ?? g
  const a = (t: number, Y: number, d: number) => f.at(t, Y, d)
  const width = 2 * r
  g.quad(a(0, y, -27.25), a(width, y, -27.25), a(width, y, 0), a(0, y, 0), 0xcbbda6)
  if (near) {
    for (let k = 0; k < 12; k++) {
      const d = -k * 2.21
      g.quad(
        a(0, y + 0.011, d),
        a(width, y + 0.011, d),
        a(width, y + 0.011, d - 0.023),
        a(0, y + 0.011, d - 0.023),
        shade
      )
    }
    for (let k = 1; k < 8; k++) {
      const t = (k * width) / 8
      g.quad(
        a(t, y + 0.019, 0),
        a(t + 0.019, y + 0.019, 0),
        a(t + 0.019, y + 0.019, -27.2),
        a(t, y + 0.019, -27.2),
        shade
      )
    }
  }
  f.plate(charcoal, mid, y - 0.49, 0.031, width, 1.09)
  for (const s of [-1, 1]) {
    const t = mid + s * r
    const b = s === 1 ? face(g, 8.45, v + r, -18.8, v + r) : face(g, -18.8, v - r, 8.45, v - r)
    masonry(b, 0xd9d2c7, y - 0.36, top)
    for (let j = 0; j < 5; j++) {
      pier(b, pale, 2.7 + j * 5.44, y, top, 0.415, 1.48)
      b.plate(0xffe4ba, 2.7 + j * 5.44, y + 2.3, 0.446, 0.137, 4.6, lighting)
    }
    b.box(0x706051, b.m, 20.29, 0.24, b.length, 0.659, 0.492)
    const z = mid + s * 3.767
    if (near) {
      const [x, base, w] = a(z, y, -1.18)
      g.cyl(0x756d52, x, base + 0.37, w, 0.54, 0.74, 0, 0, 10)
      g.cyl(0x453c27, x, base + 1.388, w, 0.054, 1.61, 0, 0, 6)
      for (let j = 0; j < 4; j++)
        g.oval(
          [0x355031, 0x5b753d, 0x4b6b36, 0x799553][j],
          ...a(z + 0.23 * Math.sin(j * 2), y + 1.95 + 0.21 * j, -1.18 + 0.21 * Math.cos(j * 2)),
          0.87,
          1.04,
          0.84,
          0,
          0.7 * j,
          0,
          true
        )
    }
    f.box(0x494844, t, (top + y) / 2, 0, 0.203, top - y, 0.303)
    g.quad(a(t, top, -0.101), a(t, top, 0.135), a(mid, top + r, 0.135), a(mid, top + r, -0.101), charcoal)
    g.quad(
      a(t, top, 0.171),
      a(t, top - 0.265, 0.171),
      a(mid, top + r - 0.265, 0.171),
      a(mid, top + r, 0.171),
      charcoal
    )
    const count = near ? 13 : 7
    for (let k = 0; k < count; k++) {
      const d = -(0.38 + (26.34 * k) / count)
      g.quad(a(t, top, d), a(t, top - 0.255, d), a(mid, top + r - 0.255, d), a(mid, top + r, d), charcoal)
      g.quad(
        a(t, top - 0.245, d),
        a(t, top - 0.245, d - 0.132),
        a(mid, top + r - 0.245, d - 0.132),
        a(mid, top + r - 0.245, d),
        0x647785
      )
      if (k % 2 === 0)
        mat.quad(
          a(t, top - 0.261, d + 0.032),
          a(t, top - 0.353, d + 0.032),
          a(mid, top + r - 0.353, d + 0.032),
          a(mid, top + r - 0.261, d + 0.032),
          0x558cd8
        )
    }
  }
  // The central artwork uses original color blocks behind the glass.
  triangle(g, rear.at(0, top, 0.071), rear.at(width, top, 0.071), rear.at(mid, 32.99, 0.071), 0x46627a)
  rear.plate(0xc5bba7, mid, (y + top) / 2, 0.01, width, top - y + 0.09)
  rear.plate(ink, mid, 20.11, 0.048, 7.2, 10.88)
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 3; i++) {
      const t = mid + (i - 1) * 2.245,
        Y = 15.925 + j * 2.096
      rear.plate(
        [0x6b376e, 0xad5f44, 0x358292, 0x6689aa, 0x845c71][(i * 3 + j) % 5],
        t,
        Y,
        0.107,
        2.159,
        2,
        lighting
      )
      if (near)
        triangle(
          g,
          rear.at(t - 1, Y - 0.98, 0.162),
          rear.at(t + 1, Y + 0.98, 0.162),
          rear.at(t + 1, Y - 0.98, 0.162),
          0x6d8890
        )
    }
  for (let k = 1; k < 4; k++) {
    const t = k * r * 0.5
    f.plate(0x242e39, t, (top + y) / 2, 0.074, 0.059, top - y)
    const h = r - Math.abs(t - mid)
    f.plate(0x242e39, t, top + h / 2, 0.074, 0.059, h)
  }
  for (const Y of [y + 3.19, 22.373, top]) f.plate(ink, mid, Y, 0.095, width, 0.078)
  f.box(charcoal, mid, y + 3.196, 0.216, width + 0.144, 0.225, 1.132)
  f.plate(0xfff3cd, mid, y + 3.123, 0.792, width - 0.39, 0.037, lighting)
  const door = face(g, -18.45, v - 2.44, -18.45, v + 2.44)
  for (const s of [-1, 1]) {
    door.plate(ink, door.m + s * 2.385, y + 1.53, 0.23, 0.089, 3.094)
    door.box(silver, door.m + 0.18 * s, y + 1.24, 0.242, 0.06, 1.27, 0.11)
  }
}

function base(g: Batch, ground: Ground, near: boolean, lighting?: Batch) {
  const v = atriumCenter,
    r = 5.34
  for (const i of [1, 2, 3]) masonry(side(g, base301, i), granite, 12.35, 23.6)
  for (const [a, b] of [
    [1064.45, v - r],
    [v + r, 1098],
  ]) {
    masonry(face(g, -18.8, a, -18.8, b), granite, 12.35, 23.6)
    masonry(face(g, -15.71, a, -15.71, Math.min(1095.1, b)), quartz, 23.6, 27.65)
    g.cap([avenue(-18.8, a), avenue(-18.8, b), avenue(-15.71, b), avenue(-15.71, a)], 23.6, 0x84756c)
  }
  for (const i of [1, 2, 3]) masonry(side(g, upper301, i), quartz, 23.6, 27.65)
  for (const [u, U, z, Z, y] of [
    [-15.71, 84.1, 1095.1, 1098, 23.6],
    [-15.71, 84.1, 1064.45, 1064.52, 23.6],
    [81.04, 84.1, 1064.52, 1095.1, 23.6],
    [-15.71, 81.04, 1064.52, v - r, 27.65],
    [-15.71, 81.04, v + r, 1095.1, 27.65],
    [8.45, 81.04, v - r, v + r, 27.65],
  ]) {
    g.cap([avenue(u, z), avenue(u, Z), avenue(U, Z), avenue(U, z)], y, 0x99897c)
  }
  for (const s of [-1, 1]) {
    const f = face(g, -18.8, v + s * r, -15.71, v + s * r)
    masonry(f, granite, 23.6, 27.65)
  }
  for (const [a, b] of [
    [1064.45, v - r],
    [v + r, 1098],
  ]) {
    const f = face(g, -18.8, a, -18.8, b)
    f.box(0xac826e, f.m, 23.94, -0.12, f.length, 0.695, 0.723)
    f.plate(pale, f.m, 24.23, 0.267, f.length, 0.103)
  }
  for (const i of [1, 2]) {
    const f = side(g, base301, i)
    f.box(0xb08d80, f.m, 23.832, -0.104, f.length, 0.751, 0.466)
    f.plate(quartz, f.m, 24.177, 0.198, f.length, 0.164)
  }
  portal(g, ground, near, lighting)
  skylight(g, -18.8, 13.54, v, r, 32.99, near)
}

// Street-level panes draw their interiors through the common shop atlas.
// Only the entrance axes supported by the studied fronts receive door trim.
function shops(g: Batch, ground: Ground, near: boolean, interiors = false, lighting?: Batch) {
  const v = atriumCenter,
    r = 5.34
  const list = [
    { f: side(g, fronts.corner, 0), n: 3, p: 0.645, head: 20.22, c: 0x9b6653, kind: 6, door: 1 },
    { f: side(g, fronts.corner, 3), n: 10, p: 0.674, head: 20.22, c: 0x9b6653, kind: 6 },
    { f: side(g, fronts.merchants, 0), n: 3, p: 0.844, head: 19.39, c: 0xbb8670, kind: 7 },
    { f: side(g, fronts.day, 0), n: 4, p: 0.435, head: 18.93, c: pale, kind: 6, door: 0 },
    { f: side(g, fronts.swift, 0), n: 3, p: 0.652, head: 18.41, c: 0xc19d74, kind: 2 },
    { f: face(g, -18.8, 1064.45, -18.8, v - r), n: 2, p: 0.916, head: 18.794, c: granite, kind: 1 },
    { f: face(g, -18.8, v + r, -18.8, 1098), n: 2, p: 0.967, head: 18.794, c: granite, kind: 2 },
    { f: side(g, base301, 1), n: 17, p: 0.864, head: 18.794, c: granite, kind: 6 },
    { f: side(g, base301, 2), n: 6, p: 0.916, head: 18.794, c: granite, kind: 6 },
  ]
  for (const [idx, { f, n, p, head, c, kind, door }] of list.entries()) {
    const pitch = f.length / n,
      w = pitch - p
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) * pitch
      const blank = c === granite && idx > 6 && (k % 4 === 1 || k % 4 === 2)
      const floor = sill(f, t, ground) + (blank ? 0.891 : 0),
        y = (head + floor) * 0.5,
        h = head - floor
      if (interiors) {
        if (!blank) {
          f.plate(white, t, y, 0.073, w, h)
          display(g, kind, w, 19 * idx + 3 * k)
        }
        continue
      }
      f.plate(charcoal, t, y, 0.03, w + 0.127, h + 0.198)
      f.plate(glass, t, y, 0.053, w, h)
      f.plate(bronze, t, floor, 0.188, w + 0.108, 0.166)
      if (c === granite) {
        if (idx === 5 || idx === 6) {
          const extent = w * 0.491
          triangle(
            g,
            f.at(t - extent, head, 0.12),
            f.at(t, head + 1.26, 0.12),
            f.at(t + extent, head, 0.12),
            glass
          )
          for (const s of [-1, 1]) {
            const end = t + s * extent
            g.quad(
              f.at(t, head + 1.26, 0.202),
              f.at(t, head + 1.436, 0.202),
              f.at(end, head + 0.176, 0.202),
              f.at(end, head, 0.202),
              bronze
            )
            if (near)
              g.quad(
                f.at(t, head + 1.26, 0.211),
                f.at(t, head + 1.293, 0.211),
                f.at(end, head + 0.033, 0.211),
                f.at(end, head, 0.211),
                silver
              )
          }
        }
        pane(f, 0x385261, t, 21.246, 0.125, w - 0.319, 1.736, 3, 1320 + idx * 53 + k * 4)
        f.plate(0x896a5a, t, 20.307, 0.18, w - 0.17, 0.133)
        if (near) {
          f.plate(quartz, t, 22.183, 0.167, w - 0.165, 0.143)
          for (let j = 1; j < 3; j++)
            f.plate(bronze, t + (w - 0.319) * (j / 3 - 0.5), 21.251, 0.172, 0.069, 1.734)
        }
      }
      if (!near) continue
      const frame = c === pale ? pale : charcoal
      for (let j = 1; j < 4; j++) f.plate(frame, t + w * (j / 4 - 0.5), y, 0.146, 0.069, h)
      f.plate(frame, t, head - 0.593, 0.154, w, 0.086)
      f.plate(silver, t, head - 0.539, 0.176, w, 0.025)
      if (door === k) {
        const border = c === pale ? 0x892f2b : charcoal
        for (const s of [-1, 1]) {
          f.plate(border, t + s * w * 0.25, floor + 1.203, 0.189, 0.152, 2.486)
          f.box(champagne, t + s * 0.098, floor + 1.129, 0.205, 0.051, 0.649, 0.168)
        }
        f.plate(border, t, floor + 2.448, 0.192, w * 0.5 + 0.14, 0.143)
      }
    }
    if (interiors) continue
    for (let i = 0; i <= n; i++) {
      const t = i * pitch + (i === 0 ? p / 4 : i === n ? -p / 4 : 0)
      const y = sill(f, t, ground) - 0.39,
        top = c === granite ? 23.54 : head + 0.157
      const width = i === 0 || i === n ? p * 0.5 : p
      if (near) pier(f, c, t, y, top, 0.294, width)
      else f.plate(c, t, (y + top) / 2, 0.259, width, top - y)
      if (near) {
        f.plate(shade, t, y + 0.497, 0.313, width, 0.312)
        if (c === granite && i % 3 === 1 && i < n) {
          f.plate(charcoal, t, 18.087, 0.347, 0.275, 1.105)
          f.plate(0xffe4b3, t, 18.087, 0.385, 0.182, 0.889, lighting)
        }
      }
    }
  }
}
export function thirdEastDisplays(b: Building, g: Batch, ground: Ground) {
  if (isThirdEast(b.id)) shops(g, ground, true, true)
}

function cornice(f: Face, y: number, near: boolean) {
  f.box(cream, f.m, y - 0.109, 0.211, f.length + 0.414, 0.216, 0.718)
  f.plate(shade, f.m, y - 0.267, 0.456, f.length + 0.258, 0.124)
  if (near) {
    const n = Math.floor(f.length / 0.482)
    for (let i = 0; i < n; i++) f.plate(cream, ((i + 0.5) * f.length) / n, y - 0.359, 0.297, 0.197, 0.224)
    f.box(cream, f.m, y - 0.49, 0.105, f.length + 0.173, 0.089, 0.499)
  }
}
function fan(f: Face, t: number, y: number, w: number, rise: number, near: boolean, c: number) {
  const n = near ? 9 : 5
  function pt(k: number, inset: number, d: number) {
    const theta = (k * Math.PI) / n
    return f.at(t + (w / 2 - inset) * Math.cos(theta), y + (rise - inset) * Math.sin(theta), d)
  }
  for (let k = 0; k < n; k++) {
    triangle(f.g, f.at(t, y, 0.061), pt(k, 0, 0.061), pt(k + 1, 0, 0.061), glass)
    f.g.quad(
      pt(k, 0, 0.268),
      pt(k + 1, 0, 0.268),
      pt(k + 1, -0.185, 0.268),
      pt(k, -0.185, 0.268),
      k % 3 ? c : 0xdfcba9
    )
    if (near) {
      f.g.quad(pt(k, 0, 0.075), pt(k, 0, 0.268), pt(k + 1, 0, 0.268), pt(k + 1, 0, 0.075), shade)
      if (k > 0 && k % 2 === 0)
        triangle(f.g, f.at(t, y, 0.139), pt(k - 0.06, 0, 0.139), pt(k + 0.06, 0, 0.139), champagne)
    }
  }
  f.plate(cream, t, y + rise + 0.111, 0.293, 0.248, 0.326)
}
function sash(f: Face, t: number, y: number, w: number, h: number, near: boolean, phase: number) {
  f.plate(shade, t, y, 0.053, w + 0.166, h + 0.176)
  pane(f, 0x31434a, t, y, 0.086, w, h, 2, phase)
  f.plate(cream, t, y - h / 2 - 0.064, 0.216, w + 0.35, 0.167)
  if (!near) return
  for (const s of [-1, 1])
    pier(f, cream, t + s * (w + 0.102) * 0.5, y - h / 2, y + h / 2, 0.219, 0.115, 0.049)
  f.plate(metal, t, y, 0.126, 0.062, h)
  f.plate(bronze, t, y + 0.28, 0.142, w, 0.088)
  f.plate(cream, t, y + h / 2 + 0.039, 0.192, w + 0.264, 0.119)
}

function clock(f: Face, t: number, near: boolean, lighting?: Batch) {
  const y = 39.85
  radial(f, bronze, t, y, 0.292, 1.798, 1.798)
  radial(f, cream, t, y, 0.341, 1.618, 1.618, false, lighting)
  const pt = (angle: number, r: number, d: number) =>
    f.at(t + Math.sin(angle) * r, y + Math.cos(angle) * r, d)
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6
    f.g.quad(
      pt(a - 0.053, 1.25, 0.409),
      pt(a + 0.053, 1.25, 0.409),
      pt(a + 0.053, 1.51, 0.409),
      pt(a - 0.053, 1.51, 0.409),
      charcoal
    )
  }
  for (const [a, r] of [
    [-1, 1.02],
    [0.986, 1.329],
  ]) {
    f.g.quad(
      pt(a - 1.57, 0.086, 0.444),
      pt(a + 1.57, 0.086, 0.444),
      pt(a + 0.036, r, 0.444),
      pt(a - 0.036, r, 0.444),
      bronze
    )
  }
  if (near) radial(f, champagne, t, y, 0.477, 0.152, 0.152)
}

function corner(g: Batch, near: boolean, lighting?: Batch) {
  const { corner, clock: cap, highEast, highWest } = fronts
  const tan = 0xc4ac90,
    clay = 0xa77560
  shell(g, corner, tan, 0x938a7f, true)
  shell(g, cap, tan, 0x937d67, true)
  for (const p of [highEast, highWest]) shell(g, p, 0xafa392, 0x7a766d)
  for (const i of [0, 3, 1, 2]) {
    const f = side(g, corner, i),
      n = i === 0 || i === 2 ? 3 : 10
    const pitch = f.length / n
    if (i !== 1) {
      f.box(tan, f.m, 40.524, -0.243, f.length, 1.378, 0.514)
      f.plate(pale, f.m, 41.243, 0.136, f.length, 0.122)
    }
    const low = i === 0 || i === 3
    if (low) {
      f.plate(clay, f.m, 21.997, 0.038, f.length, 3.291)
      f.box(clay, f.m, 23.5, 0.109, f.length, 0.377, 0.44)
    }
    for (let j = 0; j < n; j++) {
      const t = pitch * (j + 0.5)
      if (low) {
        f.plate(0x493d39, t, 21.96, 0.072, pitch - 0.69, 2.036)
        if (near) {
          pier(f, clay, t - pitch * 0.449, 20.143, 23.398, 0.32, 0.583)
          for (let k = 0; k < 10; k++)
            f.plate(0x805443, t - pitch * 0.449, 20.341 + 0.307 * k, 0.343, 0.589, 0.063)
        }
      }
      for (let k = 0; k < 4; k++) {
        const y = 25.714 + 3.931 * k
        if (k === 3 && ((i === 0 && j === 0) || (i === 3 && j === n - 1))) continue
        pane(f, glass, t, y, 0.097, pitch - 0.68, 2.347, 3, 712 + i * 9 + j * 4)
        f.plate(0x76615a, t, y - 1.209, 0.178, pitch - 0.57, 0.137)
        if (near) {
          for (const s of [-1, 1]) f.plate(charcoal, t + (s * (pitch - 0.68)) / 6, y, 0.15, 0.067, 2.36)
          f.plate(steel, t, y + 0.931, 0.177, pitch - 0.666, 0.087)
        }
      }
      if (near) pier(f, tan, t - 0.433 * pitch, 23.611, 40.42, 0.276, 0.567)
    }
    if (low) {
      const t = i === 0 ? 2.47 : f.length - 2.47
      f.plate(tan, t, 39.63, 0.216, 4.694, 6.37)
      clock(f, t, near, lighting)
      f.box(pale, t, 42.364, 0.197, 4.994, 0.184, 0.49)
    }
  }
  const north = side(g, corner, 3)
  const center = 30.23 - 3.185
  north.box(steel, center, 18.997, 0.57, 2.812, 0.164, 1.285)
  north.plate(silver, center, 19.025, 1.221, 2.851, 0.098)
  for (const s of [-1, 1])
    g.quad(
      north.at(center + 1.25 * s, 19.058, 0.087),
      north.at(center + 1.25 * s, 19.08, 1.123),
      north.at(center, 19.358, 1.123),
      north.at(center, 19.358, 0.087),
      0x829399
    )
  const f = side(g, corner, 0)
  const pt = (i: number, d: number) =>
    f.at(f.m + 1.948 * Math.cos((i * Math.PI) / 10), 19.481 + 0.727 * Math.sin((i * Math.PI) / 10), d)
  for (let i = 0; i < 10; i++) {
    g.quad(pt(i, 0.24), pt(i, 1.98), pt(i + 1, 1.98), pt(i + 1, 0.24), 0x8399a0)
    g.quad(pt(i, 0.24), pt(i, 2.02), pt(i + 0.143, 2.02), pt(i + 0.143, 0.24), silver)
    g.quad(pt(i, 1.99), pt(i, 2.035), pt(i + 1, 2.035), pt(i + 1, 1.99), pale)
  }
}

function historic(g: Batch, near: boolean) {
  const { merchants, rear, mid, day, dayRear, dayCap, swift, shade: awning } = fronts
  shell(g, merchants, 0x9c523b, 0x857263, true)
  shell(g, rear, 0x97634c, 0x938678, true)
  shell(g, day, 0xd1b884, 0x92877b, true)
  shell(g, dayRear, 0xbba87a, 0x8a7e70, true)
  shell(g, swift, 0xcbaa81, 0xa49476)
  for (const p of [mid, dayCap, awning]) shell(g, p, 0x8f8d7d, 0x736a62)
  g.cap(awning[0], 19.19, steel)
  const f = side(g, merchants, 0)
  const pitch = f.length / 3
  for (let i = 0; i < 3; i++) {
    const t = (i + 0.5) * pitch
    fan(f, t, 19.39, pitch - 0.846, 1.877, near, 0xbe816a)
    pier(f, 0x857b78, t, 21.866, 25.8, 0.281, 0.281)
    for (const s of [-1, 1]) {
      sash(f, t + s * 1.005, 23.854, 1.57, 3.392, near, 541 + i * 5 + s)
      const x = t + (s * pitch) / 4
      sash(f, x, 27.28, 1.449, 2.022, near, 541 + i * 5 + s)
      fan(f, x, 28.31, 1.468, 0.838, near, limestone)
    }
    if (near) {
      f.box(cream, t, 25.655, 0.19, 0.524, 0.331, 0.331)
      f.box(cream, t, 22.027, 0.19, 0.569, 0.307, 0.351)
      f.plate(0x794131, t, 29.763, 0.064, pitch - 0.683, 0.559)
    }
  }
  for (const y of [21.722, 25.977, 29.293]) f.box(limestone, f.m, y, 0.124, f.length, 0.207, 0.414)
  cornice(f, 30.84, near)
  f.box(limestone, f.m, 30.785, 0.324, f.length, 0.16, 0.781)
  const a = side(g, day, 0)
  const d = a.length / 6
  for (let i = 0; i < 6; i++) {
    const x = d * (i + 0.5)
    sash(a, x, 21.807, 1.312, 2.589, near, 1304 + i * 2)
    fan(a, x, 23.121, 1.35, 0.616, near, pale)
    if (near) pier(a, pale, x - 0.911, 19.558, 24.537, 0.192, 0.224)
  }
  cornice(a, 25.57, near)
  for (const y of [19.616, 24.233]) a.box(pale, a.m, y, 0.123, a.length, 0.231, 0.41)
  a.box(steel, a.m, 18.357, 0.95, a.length - 0.122, 0.14, 2.142)
  a.plate(silver, a.m, 18.367, 2.037, a.length - 0.092, 0.116)
  if (near)
    for (let i = 0; i <= 6; i++) {
      const t = i * d
      g.quad(
        a.at(t - 0.027, 18.407, 1.842),
        a.at(t + 0.027, 18.407, 1.842),
        a.at(t + 0.027, 19.824, 0.21),
        a.at(t - 0.027, 19.824, 0.21),
        charcoal
      )
    }
  const b = side(g, swift, 0)
  for (let i = 0; i < 3; i++) {
    const t = (b.length * (i + 0.5)) / 3
    sash(b, t, 21.158, 1.373, 2.126, near, 1230 + i * 3)
    fan(b, t, 18.407, b.length / 3 - 0.652, 0.32, near, 0xb38c69)
  }
  b.box(0xc7a276, b.m, 23.577, -0.116, b.length, 0.681, 0.423)
  b.box(cream, b.m, 23.949, 0.124, b.length, 0.123, 0.472)
  b.box(bronze, b.length - 0.487, 19.495, 0.571, 0.12, 1.145, 1.034)
  if (near)
    for (const q of [merchants, day, swift]) {
      const h = side(g, q, 0)
      h.plate(charcoal, 0.228, 17.36, 0.359, 0.294, 0.486)
      for (let k = 0; k < 5; k++) h.plate(silver, 0.228, 17.458 - 0.049 * k, 0.38, 0.234, 0.013)
    }
}

// Warm masonry and utility trim along the older rear walls. The flight
// establishes their distinct heights, individual bay details are estimates.
function rearWalls(g: Batch, near: boolean) {
  const walls = [side(g, fronts.rear, 4), side(g, fronts.dayRear, 2), side(g, fronts.swift, 2)]
  for (const [i, f] of walls.entries()) {
    const top = [30.31, 24.29, 23.34][i]
    f.box(0x867464, f.m, top - 0.174, 0.057, f.length, 0.269, 0.353)
    f.plate(shade, f.m, 16.249, 0.033, f.length, 2.677)
    const n = i ? 3 : 6
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.5) * f.length) / n
      if (!i || j === 1) {
        for (let k = 0; k < (i ? 1 : 2); k++) {
          const y = 21.598 + 4.652 * k
          f.plate(0x574d44, t, y, 0.044, 1.327, 2.51)
          pane(f, glass, t, y, 0.092, 1.202, 2.372, 2, 94 + j * 3)
          f.plate(limestone, t, y - 1.278, 0.227, 1.517, 0.162)
          if (near) f.plate(steel, t, y + 0.256, 0.171, 1.26, 0.098)
        }
      }
      if (!near) continue
      if (!(j % 2)) {
        const x = t - 0.976
        f.box(steel, x, (15 + top) / 2, 0.119, 0.134, top - 15, 0.155)
        for (let y = 16.487; y < top - 0.095; y += 2.981) f.plate(charcoal, x, y, 0.224, 0.219, 0.088)
      }
      f.plate(0x48443c, t, 18.147, 0.109, 0.862, 0.564)
      for (let k = 0; k < 4; k++) f.plate(metal, t, 17.975 + 0.116 * k, 0.141, 0.771, 0.053)
    }
  }
  for (const [p, top] of [
    [fronts.highEast, 43.69],
    [fronts.highWest, 43.49],
    [fronts.mid, 33.13],
    [fronts.dayCap, 28.03],
  ] as const) {
    for (const i of [0, 1, 2, 3]) {
      const f = side(g, p, i)
      f.plate(0x535a59, f.m, top - 0.938, 0.039, f.length - 0.685, 1.308)
      if (near)
        for (let k = 0; k < 7; k++)
          f.plate(metal, f.m, top - 0.416 - 0.166 * k, 0.083, f.length - 0.682, 0.068)
    }
  }
}
function garage(g: Batch, near: boolean) {
  const { main, core } = garage301
  shell(g, main, 0xb2a18e, 0x8f8377)
  shell(g, core, 0xa79784, 0x8a7e74)
  for (const [u, U, v, V, y, Y] of parking301) {
    const pt = (x: number, z: number, d = 0) => pos(x, y + ((Y - y) * (z - v)) / (V - v) + d, z)
    g.quad(pt(u, v), pt(u, V), pt(U, V), pt(U, v), 0x9b9285)
    for (const [x, z, X, Z] of [
      [u, v, u, V],
      [u, V, U, V],
      [U, V, U, v],
      [U, v, u, v],
    ])
      g.quad(pos(x, 31.8, z), pt(x, z), pt(X, Z), pos(X, 31.8, Z), shade)
    if (near)
      for (let z = v + 0.616; z < V - 0.49; z += 2.615)
        for (const x of [u + 0.21, U - 5.36]) {
          g.quad(
            pt(x, z, 0.046),
            pt(x, z + 0.127, 0.046),
            pt(x + 5.04, z + 0.127, 0.046),
            pt(x + 5.04, z, 0.046),
            cream
          )
        }
  }
  for (let i = 0; i < main[0].length; i++) {
    const f = side(g, main, i)
    const y = i === 1 || i === 2 ? 32.87 : 36.09
    f.plate(0xae9c87, f.m, (31.79 + y) / 2, 0.009, f.length, y - 31.79)
    f.box(0xd3beaa, f.m, y - 0.176, 0.085, f.length, 0.36, 0.492)
    const n = Math.ceil(f.length / 5.56)
    for (let j = 0; j < n; j++) {
      const p = f.length / n,
        t = p * (j + 0.5)
      if (i === 5 && (j === 3 || j === 5)) {
        f.plate(charcoal, t, 17.74, 0.064, p - 0.37, 4.177)
        if (near) for (let h = 16; h < 19.74; h += 0.203) f.plate(steel, t, h, 0.138, p - 0.467, 0.131)
      }
      for (let k = 0; k < 4; k++) {
        const Y = 21.046 + 3.129 * k
        f.plate(0x746858, t, Y, 0.084, p - 0.515, 0.964)
        if (near) f.plate(0x493f37, t, Y + 0.095, 0.135, p - 0.593, 0.617)
      }
      if (near) pier(f, 0xc1ad95, t - p * 0.473, 14.7, y - 0.352, 0.23, 0.339)
    }
    f.plate(granite, f.m, 20.044, 0.14, f.length, 0.35)
  }
}

export function thirdEastExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  if (!isThirdEast(b.id)) return
  const start = g.uv.length
  tower(g, near)
  skylight(g, 13.54, 72.45, ridge301, 5.74, roof301, near)
  base(g, ground, near, lighting)
  corner(g, near, lighting)
  historic(g, near)
  rearWalls(g, near)
  garage(g, near)
  shops(g, ground, near, false, lighting)
  probeWindows(g, start, probe)
}
