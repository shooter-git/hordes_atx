import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import { rail, wall, radial, type Face } from './frontage'
import {
  at,
  face,
  stone,
  windows,
  glass,
  iron,
  cream,
  silver,
  slate,
  steel,
  type Ground,
} from './lavacaDetails'
import { lettering } from './rioLetters'
import { probeWindows } from './windowGrid'
import { avenue, inAvenue } from './avenuePlan'
import {
  row,
  stages,
  stagePoint,
  stageY,
  cornerPoint,
  plan,
  canopies,
  marquee,
  signEdge,
  barBase,
  back,
  section,
  rect,
  oldRidge,
  westRake,
  verge,
  projection,
  rowY,
  coping,
  plant,
  columns,
  returns,
  isWestSixthHillEast,
  terrace,
} from './westSixthHillEastPlan'
const copper = 0x744432,
  amber = 0xffcb69,
  bronze = 0x583932,
  ash = 0x827567,
  cedar = 0x9d6543,
  graphite = 0x25282a
export function westSixthHillEast(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const { id, p } = b
  if (!isWestSixthHillEast(id)) return
  const uv = g.uv.length
  function bar(f: Face, c: number, t: number, y: number, d: number, w: number, h: number, depth: number) {
    if (near) f.box(c, t, y, d, w, h, depth)
    else f.plate(c, t, y, d + depth / 2, w, h)
  }
  function soffit(poly: Point[], y: number) {
    // cap normalizes either input winding to face upwards.
    const first = g.idx.length
    g.cap(poly, y, iron)
    for (let i = first; i < g.idx.length; i += 3) {
      const a = g.idx[i + 1]
      g.idx[i + 1] = g.idx[i + 2]
      g.idx[i + 2] = a
    }
  }
  function slab(poly: Point[], y: number, Y: number, c: number, edge = c) {
    g.cap(poly, Y, c)
    soffit(poly, y)
    for (let k = 0; k < poly.length; k++) {
      const f = face(g, poly, k)
      f.plate(edge, f.m, (y + Y) / 2, 0, f.length, Y - y)
    }
  }
  function door(f: Face, t: number, y: number, number: string, wide = true) {
    const w = wide ? 1.796 : 1.048
    f.box(iron, t, y + 1.156, 0.047, w + 0.216, 2.347, 0.113)
    windows(f, 0x263842, t, w, y + 0.127, y + 2.191, 0.114, wide ? 2 : 1, 1, 34)
    if (wide) f.plate(steel, t, y + 1.14, 0.128, 0.071, 2.157)
    f.plate(steel, t, y + 0.212, 0.127, w, 0.225)
    f.box(iron, t, y + 2.364, 0.173, w + 0.297, 0.131, 0.357)
    if (light) f.plate(0xffebbb, t, y + 2.314, 0.354, w * 0.664, 0.022, light)
    if (near) {
      for (const s of wide ? [-1, 1] : [1]) {
        const x = t + s * (wide ? 0.101 : 0.334)
        f.box(silver, x, y + 1.066, 0.186, 0.039, 0.562, 0.04)
        for (const h of [0.82, 1.315]) f.box(silver, x, y + h, 0.156, 0.038, 0.04, 0.067)
      }
      if (number) lettering(f, number, t, y + 2.36, 0.354, 0.104, cream)
    }
  }
  function glazing(f: Face, x: number, y: number, w: number, h: number, n: number, c = iron) {
    f.plate(c, x, y + h / 2, 0.014, w + 0.164, h + 0.141)
    windows(f, glass, x, w, y, y + h, 0.028, n, 1, Math.round(x * 9))
    for (let i = 1; i < n; i++) bar(f, c, x + w * (i / n - 0.5), y + h / 2, 0.071, 0.056, h, 0.104)
    bar(f, c, x, y + h * 0.773, 0.068, w, 0.068, 0.102)
    bar(f, c, x, y - 0.08, 0.076, w + 0.219, 0.129, 0.171)
    if (near) {
      for (const s of [-1, 1])
        f.box(c, x + s * (w / 2 + 0.049), y + h / 2, 0.071, 0.094, h + 0.177, 0.103)
      f.plate(0x879190, x, y + h - 0.066, 0.041, w, 0.051)
    }
  }
  function office() {
    g.cap(p, rowY, 0xbdbcb4)
    for (let i = 0; i < 4; i++) {
      const f = face(g, p, i)
      const long = i === 1 || i === 3
      const n = long ? 18 : 4
      const pitch = f.length / n
      const doors = stages
        .filter((q) => q.id === row && (q.dz > 0 ? 1 : 3) === i)
        .map((q) => {
          const [x, z] = stagePoint(q, 0, -q.landing)
          const [u, , v] = f.at(0, 0, 0),
            [U, , V] = f.at(f.length, 0, 0)
          return { t: ((x - u) * (U - u) + (z - v) * (V - v)) / f.length, q }
        })
      stone(f, 0x998a77, 11, 15.04)
      f.plate(0xd5cebc, f.m, (15.04 + rowY) / 2, 0, f.length, rowY - 15.04)
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) * pitch
        const [x, , z] = f.at(t, 0, 0)
        const y = ground(x, z)
        const portal = doors.find((d) => Math.abs(t - d.t) <= pitch * 0.5)
        if (portal) {
          const { q, t: X } = portal
          door(f, X, q.top, i === 1 ? '' : j > 12 ? '703' : '701', i === 3)
          f.box(steel, X, q.top + 2.573, 0.51, 2.368, 0.119, 1.084)
          bar(f, graphite, X, q.top + 2.51, 1.034, 2.337, 0.055, 0.065)
          for (const s of [-1, 1])
            f.box(steel, X + s * 0.969, q.top + 2.874, 0.479, 0.041, 0.046, 1.067, 0.561)
        } else {
          const frame = Math.min(18.926, 19.619 - y * 0.041)
          const sill = Math.max(15.353, y + (i === 1 ? 1.383 : 0.49))
          const gap = Math.min(pitch * 0.426, ...doors.map((d) => Math.abs(t - d.t) - 1.325))
          if (gap > 0.475 && !(i === 1 && j % 4 === 2)) {
            glazing(f, t, sill, 2 * gap, frame - sill, long && i !== 1 ? 2 : 1)
            if (i === 3 && near) {
              for (let k = 0; k < 5; k++)
                f.plate(0x535c5f, t, frame - 0.187 - k * 0.062, 0.046, gap * 1.845, 0.022)
            }
          } else if (near) {
            const w = Math.max(0.562, Math.min(1.361, gap * 2))
            f.plate(slate, t, y + 1.483, 0.023, w, 0.646)
            for (let k = 0; k < 6; k++) f.plate(ash, t, y + 1.204 + k * 0.11, 0.036, w - 0.066, 0.042)
          }
        }
        if (j && !doors.some((d) => Math.abs(d.t - j * pitch) < 1.379))
          bar(f, 0xe5dfcd, j * pitch, (y + 19.27) / 2 - 0.124, 0.061, 0.294, 19.52 - y, 0.186)
      }
      bar(f, iron, f.m, 19.421, 0.06, f.length, 0.441, 0.157)
      f.plate(0xafa794, f.m, 19.713, 0.017, f.length, 0.064)
      if (near) for (let k = 0; k < 3; k++) f.plate(steel, f.m, 19.31 + k * 0.106, 0.149, f.length, 0.019)
    }
    for (const [r, h] of coping) slab(rect(r, true), rowY, h, 0x9a9b95, 0xc7bdac)
    for (const [r, h] of plant) equipment(rect(r, true), rowY, h)
  }
  function equipment(poly: Point[], y: number, h: number) {
    slab(poly, y, h, 0x9c9d97, 0x999b98)
    const f = face(g, poly, 1)
    f.plate(steel, f.m, h - (h - y) * 0.413, 0.014, f.length - 0.147, (h - y) * 0.617)
    if (!near) return
    for (let j = 0; j < 6; j++)
      f.plate(silver, f.m, h - (h - y) * (0.17 + j * 0.093), 0.024, f.length - 0.161, 0.029)
    const d = face(g, poly, 0).length
    for (const s of [-1, 1]) {
      const t = f.m * (1 + s * 0.456),
        w = Math.min(f.m * 0.711, d * 0.56)
      f.box(iron, t, h + 0.014, -d * 0.5, w, 0.033, w)
      for (let j = -2; j <= 2; j++) f.box(steel, t + w * j * 0.161, h + 0.036, -d * 0.5, 0.025, 0.013, w)
    }
  }
  // Keep a concrete surface under the two mapped shade roofs. Split at
  // the terrain knots so the whole curb leading up to the steps is supported.
  function concrete(poly: Point[]) {
    const uv = poly.map((p) => inAvenue(...p))
    const xs = uv.map((a) => a[0]),
      zs = uv.map((a) => a[1])
    const point = (u: number, v: number): V => at(u, v, ground(...avenue(u, v)) + 0.051)
    const next = (t: number, end: number) => Math.min(end, 2 * (Math.floor(t / 2) + 1))
    const w = Math.min(...xs) - 0.078,
      e = Math.max(...xs) + 0.078,
      n = Math.min(...zs) - 0.078,
      s = Math.max(...zs) + 0.078
    for (let u = w; u < e; u = next(u, e))
      for (let v = n; v < s; v = next(v, s)) {
        const U = next(u, e),
          V = next(v, s)
        g.quad(point(u, v), point(u, V), point(U, V), point(U, v), 0x978e7f)
      }
  }
  function steps() {
    for (const q of stages)
      if (q.id === id) {
        const f = wall(g, stagePoint(q, 0, 0), stagePoint(q, 1, 0), 0)
        const rise = q.top - q.y,
          d = q.d / q.n,
          L = Math.hypot(q.d, rise),
          deck = q.landing
        if (q !== terrace) {
          f.box(ash, 0, q.top - 1.051, -deck / 2, q.w, 2.002, deck)
          f.box(0xb3aa96, 0, q.top - 0.062, -deck / 2, q.w, 0.124, deck)
        }
        for (let j = 0; j < q.n; j++) {
          const y = stageY(q, j),
            h = y - q.y + 0.29
          f.box(0xab9b85, 0, y - h / 2, d * (j + 0.5), q.w, h, d)
          if (near) f.box(cream, 0, y - 0.022, d * (j + 1), q.w + 0.02, 0.041, 0.055)
        }
        for (const s of [-1, 1]) {
          const x = (s * q.w) / 2
          f.box(
            iron,
            x,
            q.top - rise * 0.5 + 0.92,
            q.d * 0.5,
            0.047,
            0.066,
            L + 0.081,
            Math.atan(rise / q.d)
          )
          if (q !== terrace) {
            f.box(iron, x, q.top + 0.919, -deck * 0.5, 0.048, 0.068, deck)
            f.box(iron, x, q.top + 0.453, -deck + 0.102, 0.043, 0.911, 0.046)
            if (near) f.box(iron, x, q.top + 0.384, -deck * 0.5, 0.039, 0.043, deck)
          }
          for (let i = 0; i <= q.n; i++)
            if (near || !i || i === q.n)
              f.box(iron, x, q.top - (rise * i) / q.n + 0.399, (q.d * i) / q.n, 0.041, 1.06, 0.041)
        }
      }
  }
  function bulbs(f: Face, h: number, d: number) {
    const n = Math.max(3, Math.ceil(f.length / (near ? 0.29 : 0.62)))
    for (let k = 0; k < n; k++) {
      const t = (f.length * (k + 0.5)) / n,
        y = h - Math.sin(t * 2.64) ** 2 * 0.185
      if (near) f.plate(iron, t, (h + y) / 2 + 0.021, d, 0.014, h - y + 0.071)
      f.plate(0xffce71, t, y, d + 0.003, 0.057, 0.058)
      f.plate(0xffdfa6, t, y, d + 0.009, 0.071, 0.073, light ?? g)
    }
  }
  function balustrade(f: Face, y: number, c: number) {
    if (near) {
      rail(f, f.m, y, 0, f.length, 1.029, c)
      return
    }
    for (const h of [0.164, 0.552, 1.029]) f.plate(c, f.m, y + h, 0, f.length, 0.058)
    for (let x = 0.144; x < f.length; x += 0.336) f.plate(c, x, y + 0.514, 0, 0.034, 1.02)
  }
  function arcade(f: Face, h: number) {
    const n = Math.max(1, Math.round(f.length / 2.481)),
      w = f.length / n
    for (let j = 0; j < n; j++) {
      const x = w * (j + 0.5)
      f.plate(0x302a26, x, h - 1.539, 0.023, w - 0.189, 2.783)
      windows(f, 0x2b3031, x, w - 0.248, h - 2.242, h - 0.447, 0.046, 2, 1, j + 244)
      bar(f, bronze, x, h - 2.335, 0.121, w, 0.179, 0.283)
      bar(f, copper, x - w * 0.5, h - 1.902, 0.096, 0.169, 3.843, 0.225)
      if (near) {
        f.box(iron, x, h - 1.321, 0.07, 0.046, 1.831, 0.036)
        for (let k = 0; k < 4; k++)
          f.plate(k % 2 ? cedar : copper, x, h - 2.541 - 0.132 * k, 0.068, w - 0.158, 0.121)
      }
    }
  }
  function pub() {
    const outline = plan(b)
    g.cap(outline, barBase, slate)
    for (let i = 0; i < outline.length; i++) {
      const f = face(g, outline, i),
        L = f.length
      const [x, , z] = f.at(f.m, 0, 0)
      const y = ground(x, z)
      stone(f, 0xa78765, 11, barBase)
      f.plate(iron, f.m, barBase - 0.15, 0.026, L, 0.292)
      if (i === 17) {
        door(f, f.m, 15.265, '700')
        for (const sign of [-1, 1]) {
          const t = f.m + sign * 1.793
          glazing(f, t, 15.76, 1.12, 1.697, 1, bronze)
          f.box(copper, t, 15.589, 0.109, 1.346, 0.164, 0.236)
        }
      } else if (i === 14) {
        door(f, 2.365, terrace.top, '')
        glazing(f, 4.272, 15.764, 1.057, 1.82, 1, bronze)
      } else if (i === 15) arcade(f, barBase)
      else if (i === 22 || i === 23 || i === 24) {
        if (L > 5.3) arcade(f, barBase)
        else if (L > 3.01) glazing(f, f.m, 16.16, L - 1.056, 1.904, 2, bronze)
      } else if (i === 0) {
        door(f, 3.05, y + 0.146, '', false)
        for (const t of [7.49, 10.311, 13.29]) glazing(f, t, 16.388, 1.574, 1.216, 2)
      } else if (i === 12 || i === 13) {
        if (L > 3.42) arcade(f, barBase)
      } else if (L > 3.075 && i !== 3)
        glazing(f, f.m, 16.441, Math.min(2.501, L - 0.849), 1.119, 2, bronze)
      if (near && L > 1.21) {
        f.box(iron, f.m, barBase - 0.361, 0.073, L, 0.088, 0.133)
        if (i === 15 || i === 17 || i === 22 || i === 23) bulbs(f, barBase - 0.448, 0.162)
      }
    }
    const shade = canopies(b)
    for (const r of shade) {
      concrete(r)
      slab(r, 18.369, 18.774, 0x94908b, bronze)
      for (let i = 0; i < 3; i++) {
        const f = face(g, r, i)
        f.plate(iron, f.m, 18.694, 0.012, f.length, 0.087)
        bulbs(f, 18.349, 0.014)
        for (let t = 0.293; t < f.length; t += 1.191) bar(f, bronze, t, 18.318, 0.02, 0.117, 0.143, 0.238)
      }
    }
    for (const [r, h] of back) {
      const poly = rect(r)
      if (h < 22) {
        equipment(poly, barBase, h)
        continue
      }
      slab(poly, barBase, h, 0x908e84, 0x84715d)
      for (let i = 0; i < 4; i++) {
        const f = face(g, poly, i)
        if (f.length > 4.5 && (i === 2 || i === 3) && h > 22.32) {
          const count = Math.ceil(f.length / 3.69)
          for (let j = 0; j < count; j++)
            glazing(f, (f.length * (j + 0.5)) / count, 19.571, f.length / count - 0.55, 1.944, 2, bronze)
        }
        f.plate(iron, f.m, h - 0.121, 0.019, f.length, 0.131)
      }
    }
    for (const [r, y] of verge) slab(rect(r), y - 0.131, y, 0x929391, iron)
    upper()
    sign()
    // The shaded terrace and the adjoining planted recess share the
    // 15 m plateau distinguishable from the lower sidewalk returns.
    slab(rect([-746.57, 761.335, -733.46, 765.74]), 12, terrace.top, 0x88664a, bronze)
    for (const [x, z] of columns) g.box(iron, x, 16.745, z, 0.157, 3.331, 0.157, -0.306)
    for (const [a, b] of returns) {
      const f = wall(g, a, b, 0)
      balustrade(f, terrace.top, iron)
      if (f.length > 6) {
        for (const x of [1.131, 3.429, 6.214, 8.611]) {
          f.box(copper, x, 15.298, 0.056, 1.26, 0.421, 0.533)
          for (let j = -2; j <= 2; j++)
            f.box(
              j % 2 ? 0x526332 : 0x40562f,
              x + j * 0.211,
              15.483 + 0.031 * j,
              0.042,
              0.246,
              0.296,
              0.43
            )
        }
      }
    }
  }
  function upper() {
    // Join the standing-seam gable, the lower west plane and street
    // balcony at the same breaks used for walkable roof support.
    const west = -748.13
    soffit(rect([west, 743.01, oldRidge + projection, 761.31]), barBase)
    for (let i = 1; i < section.length; i++) {
      const [v, y] = section[i - 1],
        [V, Y] = section[i]
      g.quad(
        at(westRake, v, y),
        at(westRake, V, Y),
        at(oldRidge + projection, V, Y),
        at(oldRidge + projection, v, y),
        0x999d9c
      )
      g.quad(
        at(oldRidge + projection, V, Y - 0.103),
        at(oldRidge + projection, v, y - 0.103),
        at(oldRidge + projection, v, y),
        at(oldRidge + projection, V, Y),
        iron
      )
      for (const [u, z, h, Z, H] of [
        [west, v, y, V, Y],
        [oldRidge, V, Y, v, y],
      ]) {
        g.quad(at(u, z, barBase), at(u, Z, barBase), at(u, Z, H), at(u, z, h), 0x654b3a)
        const f = wall(g, avenue(u, z), avenue(u, Z), 0)
        f.box(
          iron,
          f.m,
          (h + H) / 2 - 0.069,
          0.005,
          Math.hypot(H - h, Z - z) - (i === 1 ? 0.028 : 0),
          0.156,
          0.061,
          0,
          Math.atan((H - h) / f.length)
        )
      }
      if (near)
        for (let x = west + 0.23; x < oldRidge - 0.05; x += 0.451)
          g.quad(
            at(x, v, y + 0.023),
            at(x, V, Y + 0.023),
            at(x + 0.023, V, Y + 0.023),
            at(x + 0.023, v, y + 0.023),
            0xbdc0bb
          )
    }
    for (const [i, s] of [
      [0, -1],
      [section.length - 1, 1],
    ]) {
      const [v, h] = section[i]
      const f = wall(g, avenue(s > 0 ? west : oldRidge, v), avenue(s > 0 ? oldRidge : west, v), 0)
      f.plate(bronze, f.m, (barBase + h) / 2, 0, f.length, h - barBase)
      if (s < 0) continue
      for (let j = 0; j < 5; j++)
        glazing(f, ((j + 0.5) * f.length) / 5, 19.118, f.length / 5 - 0.279, 2.763, 2, graphite)
      f.box(iron, f.m, 22.181, 0.039, f.length, 0.203, 0.226)
      for (let j = 0; j < 8; j++) bar(f, bronze, 0.24 + 2.119 * j, 22.01, 0.146, 0.135, 0.119, 0.291)
      bulbs(f, 21.993, 0.253)
    }
    const east = wall(g, avenue(oldRidge, 761.31), avenue(oldRidge, 743.01), 0)
    for (const t of [1.521, 4.288, 6.967, 10.361, 13.852, 16.677])
      glazing(east, t, 19.181, 2.343, 1.857, 2, graphite)
    const center = 761.31 - 752.49
    radial(east, iron, center, 22.177, 0.078, 1.062, 1.062)
    radial(east, 0xf4dbad, center, 22.177, 0.085, 0.926, 0.926)
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6
      east.box(
        iron,
        center + 0.811 * Math.cos(a),
        22.177 + 0.811 * Math.sin(a),
        0.098,
        0.163,
        0.043,
        0.019,
        0,
        a
      )
    }
    for (const [angle, L] of [
      [2.377, 0.493],
      [0.422, 0.714],
    ])
      east.box(
        graphite,
        center + L * 0.5 * Math.cos(angle),
        22.177 + L * 0.5 * Math.sin(angle),
        0.121,
        L,
        0.059,
        0.024,
        0,
        angle
      )
    radial(east, bronze, center, 22.177, 0.146, 0.079, 0.079)
  }
  function sign() {
    // An original illuminated marquee below the exposed clock. All copy
    // is generic and the entry between the two supports remains open.
    const f = wall(g, cornerPoint(0, 0), cornerPoint(1, 0), 0)
    for (const t of [-2.01, 2.01]) {
      const low = ground(...cornerPoint(t, 2.102)) - 0.072
      f.box(bronze, t, (18.398 + low) / 2, 2.102, 0.362, 18.398 - low, 0.369)
      f.box(copper, t, low + 0.432, 2.102, 0.467, 0.874, 0.463)
      if (near)
        for (let j = 0; j < 5; j++)
          f.box(0x805942, t, low + 1.16 + j * 0.488, 2.284, 0.313, 0.309, 0.027, 0, 0.7854)
    }
    const front = 2.424
    for (const [i, { y, w }] of marquee.entries()) {
      const a = signEdge(i),
        b = signEdge(i + 1),
        Y = y + 0.241,
        back = front - 0.244
      g.quad(f.at(-a, y, front), f.at(a, y, front), f.at(b, Y, front), f.at(-b, Y, front), 0xb5261d)
      g.quad(f.at(a, y, back), f.at(-a, y, back), f.at(-b, Y, back), f.at(b, Y, back), 0x743526)
      g.quad(f.at(a, y, front), f.at(a, y, back), f.at(b, Y, back), f.at(b, Y, front), 0x87271e)
      g.quad(f.at(-a, y, back), f.at(-a, y, front), f.at(-b, Y, front), f.at(-b, Y, back), 0x87271e)
      if (!i) g.quad(f.at(-a, y, back), f.at(a, y, back), f.at(a, y, front), f.at(-a, y, front), bronze)
      if (i === marquee.length - 1)
        g.quad(f.at(-b, Y, front), f.at(b, Y, front), f.at(b, Y, back), f.at(-b, Y, back), bronze)
      for (const side of [-1, 1]) {
        const x = side * (w - 0.147)
        if (near) {
          const d = front + 0.008
          g.quad(
            f.at(side * a - 0.018, y, d),
            f.at(side * a + 0.018, y, d),
            f.at(side * b + 0.018, Y, d),
            f.at(side * b - 0.018, Y, d),
            0xe08a45
          )
          radial(f, 0x612f1f, x, y + 0.119, front + 0.011, 0.079, 0.079)
        }
        f.plate(amber, x, y + 0.119, front + 0.015, 0.082, 0.079)
        if (light) f.plate(0xffdc81, x, y + 0.119, front + 0.021, 0.101, 0.101, light)
      }
      if (near && i === 7) f.box(iron, 0, y, front - 0.298, 4.528, 0.123, 0.158)
    }
    for (const [word, h, size] of [
      ['WEST', 19.158, 0.528],
      ['SIXTH', 18.434, 0.451],
    ] as const) {
      lettering(f, word, 0, h, front + 0.029, size, cream, light)
    }
  }
  if (id === row) office()
  else pub()
  steps()
  probeWindows(g, uv, probe)
}
