import { lettering } from './rioLetters'
import type { Batch } from './mesh'
import type { Building } from './world'
import { probeWindows } from './windowGrid'
import {
  face,
  glass,
  iron,
  level,
  pearl,
  pier,
  sand,
  shelf,
  shop,
  slate,
  steel,
  stone,
  windows,
  type Ground,
  type Pass,
  type Plates,
} from './lavacaDetails'
import { apartments, courtyard, workplace } from './rioModern'
import { homes } from './rioHouses'
import {
  ranchArc,
  ranchSlope,
  club,
  corner,
  hotel,
  ranch,
  rio,
  rioPlates,
  seven,
  trailer,
} from './rioPlan'
import type { Face } from './frontage'
const rust = 0x9a523b,
  dark = 0x3d3a3a,
  teal = 0x365b57,
  gold = 0xd09449
function canopy(o: Pass, f: Face, x: number, y: number, w: number, d: number, color: number) {
  f.box(color, x, y, d * 0.49, w, 0.171, d)
  f.box(iron, x, y - 0.126, d * 0.47, w, 0.081, d * 0.921)
  const n = Math.ceil(w / 3.65)
  for (let i = 0; i <= n; i++) {
    const t = x + (i / n - 0.5) * (w - 0.272)
    f.box(iron, t, y - 2.14, d - 0.168, 0.127, 4.181, 0.133)
    if (o.near) f.box(color, t, y - 0.501, d - 0.606, 0.084, 1.213, 0.079, 0.749)
  }
  if (o.near && o.light)
    for (let i = 0; i < n * 3; i++) {
      const t = x + ((i + 0.5) / (n * 3) - 0.5) * w
      f.plate(0xffb144, t, y - 0.261, d - 0.179, 0.076, 0.119, o.light)
    }
}
// The measured southeast return rises steadily towards the alley. The
// arched roof over the north frontage runs perpendicular to that pitch.
function ranchRoofs(o: Pass, q: Plates) {
  const { g, near } = o
  for (let k = 2; k < q.length; k++) {
    const [p, h, H] = q[k]
    const arc = k <= 9,
      slope = k >= 11
    const heights = p.map((_, j) =>
      arc
        ? ranchArc(-624.76 + (k - 2 + (j >= 2 ? 1 : 0)) * 0.88)
        : slope
          ? ranchSlope(705.83 + (k - 11 + (j === 1 || j === 2 ? 1 : 0)) * 1.8325)
          : H
    )
    for (let i = 0; i < 4; i++) {
      if (arc && ((i === 0 && k > 2) || (i === 2 && k < 9))) continue
      if (slope && ((i === 3 && k > 11) || (i === 1 && k < 18))) continue
      const f = face(g, p, i),
        Y = heights[i],
        Z = heights[(i + 1) % 4]
      g.quad(
        f.at(0, h!, 0),
        f.at(f.length, h!, 0),
        f.at(f.length, Z, 0),
        f.at(0, Y, 0),
        arc ? 0xa58869 : 0x72554b
      )
      if (near)
        g.quad(
          f.at(0, Y - 0.125, 0.021),
          f.at(f.length, Z - 0.125, 0.021),
          f.at(f.length, Z, 0.021),
          f.at(0, Y, 0.021),
          steel
        )
      if ((i === 1 && k === 18) || (k === 9 && i === 2)) {
        const n = k === 18 ? 6 : 4
        for (let j = 0; j < n; j++)
          windows(
            f,
            glass,
            (f.length * (j + 0.5)) / n,
            f.length / n - 0.62,
            21.38,
            Math.min(Y, Z) - 0.44,
            0.061,
            2,
            1,
            34 + j
          )
      }
    }
    const vertex = (j: number): [number, number, number] => [p[j][0], heights[j], p[j][1]]
    g.quad(vertex(0), vertex(1), vertex(2), vertex(3), arc ? (k % 2 ? 0x796d5d : 0x837566) : slate)
  }
}
function lowPlate(o: Pass, q: Plates) {
  const { g, b, near } = o
  const west = b.id === club,
    bar = b.id === corner,
    food = b.id === trailer
  const roof = q[0][2]
  // The separate kiosk at the alley has too few returns for a roof fit.
  if (food) {
    b.p.forEach((_, i) => {
      const f = face(g, b.p, i)
      stone(f, 0xc9c9c3, 16.02, 18.74)
      f.plate(teal, f.m, 16.81, 0.041, f.length, 0.437)
      f.box(steel, f.m, 18.72, 0, f.length + 0.091, 0.152, 0.107)
      if (i === 3 || i === 0) {
        windows(f, glass, f.m, f.length * 0.66, 16.94, 18.088, 0.079, 2)
        shelf(f, iron, f.m, f.length * 0.77, 16.884, 0.09, 0.296)
        f.box(0x9c5b45, f.m, 18.286, 0.432, f.length * 0.804, 0.088, 0.894, 0.295)
      }
      if (i % 2)
        for (const s of [-1, 1]) f.box(iron, f.m + s * 0.921, 15.984, 0, 0.18, 0.517, 0.194)
    })
    g.cap(b.p, roof, pearl)
    return
  }
  b.p.forEach((_, i) => {
    const f = face(g, b.p, i)
    stone(f, west ? 0x925942 : bar ? 0xa8a098 : 0x976849, 13, roof, west || !bar)
    shelf(f, west ? dark : bar ? pearl : teal, f.m, f.length, roof - 0.209, 0.21, 0.195)
    if (near && f.length > 5) {
      for (let k = 0.7; k < f.length; k += 2.6) {
        const h = 0.22 + ((k * 4.213) % 1) * 0.53
        f.plate(
          west ? 0x814d36 : bar ? 0x8a857f : 0x805338,
          k,
          roof - 0.22 - h * 0.5,
          0.026,
          0.084,
          h
        )
      }
    }
  })
  g.cap(b.p, roof, slate)
  if (b.id === ranch) ranchRoofs(o, q)
  for (let k = 1; k < (b.id === ranch ? 2 : q.length); k++) {
    const [p, y, Y] = q[k]
    p.forEach((_, i) => {
      const f = face(g, p, i)
      const c = west ? dark : bar ? 0xada79a : k === 2 ? 0xa58869 : 0x72554b
      if (west && k !== 4 && i !== 0) {
        // Lightweight roof screens surround a recessed open terrace.
        f.plate(iron, f.m, (y! + Y) * 0.5, 0, f.length, Y - y!)
        const n = Math.ceil(f.length / 2.75)
        for (let j = 0; j < n; j++) pier(f, c, ((j + 0.5) * f.length) / n, 0.153, y!, Y, 0.09)
        f.box(0x635754, f.m, y! + 0.529, 0, f.length, 1.033, 0.147)
      } else {
        stone(f, c, y!, Y, !bar && !west)
        if (!bar && f.length > 3.2 && Y - y! > 3.1) {
          const n = Math.ceil(f.length / 3.62)
          for (let j = 0; j < n; j++)
            windows(
              f,
              glass,
              ((j + 0.5) * f.length) / n,
              f.length / n - 0.64,
              y! + 0.96,
              Y - 0.676,
              0.061,
              2,
              1,
              i * 45 + j
            )
        }
      }
      f.plate(steel, f.m, Y - 0.113, 0.121, f.length, 0.185)
    })
    g.cap(p, Y, west ? dark : slate)
  }
}
function nightlife(o: Pass, q: Plates) {
  const { b, g, near } = o
  if (!o.displayOnly) lowPlate(o, q)
  if (b.id === trailer) return
  if (b.id === club) {
    const west = face(g, b.p, 1),
      south = face(g, b.p, 2)
    shop(o, west, west.m, west.length - 0.946, 19.08, 9, 181)
    shop(o, south, south.m, south.length - 0.694, 19.08, 5, 62)
    if (o.displayOnly) return
    for (const f of [west, south]) {
      const n = f === west ? 9 : 5
      shelf(f, iron, f.m, f.length, 19.16, 0.248, 0.306)
      shelf(f, sand, f.m, f.length, 23.6, 0.199, 0.363)
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) * f.length) / n,
          w = f.length / n - 0.74
        windows(f, glass, t, w, 20.11, 23.037, 0.055, 3, 1, 30 * i)
        if (near) {
          shelf(f, iron, t, w + 0.154, 20.03, 0.097, 0.204)
          for (const sign of [-1, 1]) f.plate(iron, t + (sign * w) / 6, 21.57, 0.101, 0.072, 2.903)
          f.plate(iron, t, 22.507, 0.113, w, 0.09)
          shelf(f, 0x673f34, t, w + 0.38, 23.062, 0.159, 0.152)
        }
      }
    }
    canopy(o, south, south.m, 18.017, south.length - 0.38, 1.578, dark)
    canopy(o, west, west.length - 9.422, 18.017, 18.41, 1.32, dark)
    // Construction was reported in 2026. Use plain temporary infill on
    // part of the frontage rather than advertising an unverified tenant.
    for (let i = 0; i < 7; i++) {
      const t = 1.125 + i * 1.171
      south.plate(i % 2 ? 0x947553 : 0x88694d, t, 16.096, 0.39, 1.156, 2.802)
      if (near) south.plate(0xc59860, t - 0.511, 16.086, 0.406, 0.076, 2.746)
    }
    return
  }
  if (b.id === corner) {
    const east = face(g, b.p, 4),
      south = face(g, b.p, 3)
    shop(o, east, east.m, east.length - 0.635, 18.11, 8, 72)
    shop(o, south, south.m, south.length - 0.529, 18.11, 3, 98)
    if (o.displayOnly) return
    canopy(o, east, east.m, 17.95, east.length - 0.24, 1.427, pearl)
    canopy(o, south, south.m, 17.95, south.length - 0.07, 1.449, pearl)
    if (near) {
      south.box(0x4d3430, 3.36, 18.826, 0.65, 4.79, 1.115, 0.176)
      for (const t of [1.599, 5.053]) south.box(iron, t, 18.42, 0.547, 0.092, 1.434, 0.078)
      lettering(south, 'BAR', 3.36, 18.829, 0.751, 0.846, 0xff6645, o.light)
    }
    for (const f of [east, south]) {
      for (let i = 0; i < 5; i++)
        f.box(dark, f.m, 14.928 + i * 0.197, 1.163, f.length - 0.262, 0.124, 0.134)
    }
  } else {
    const fronts = [4, 9, 22, 17]
    for (const i of fronts) {
      const f = face(g, b.p, i),
        n = i === 4 ? 4 : i === 9 ? 3 : i === 22 ? 2 : 5
      const lip = i === 22 ? 19.9 : 20.32
      shop(o, f, f.m, f.length - 0.347, lip, n, 42 + i)
      if (o.displayOnly) continue
      const y = i === 22 ? 19.73 : 20.05
      canopy(
        o,
        f,
        f.m,
        y,
        f.length - 0.114,
        i === 17 ? 0.789 : 1.372,
        i === 4 ? rust : i === 22 ? teal : dark
      )
      if (near && i !== 17) {
        if (i === 4 || i === 22) {
          const word = i === 4 ? 'CAFE' : 'BAR'
          f.box(iron, f.m, y + 0.316, 1.256, 3.26, 0.73, 0.18)
          lettering(f, word, f.m, y + 0.326, 1.368, 0.48, 0xf8b25d, i === 22 ? o.light : undefined)
          for (let j = 1; j < n; j++)
            for (let k = 0; k < 4; k++)
              f.plate(
                0x635346,
                (j * f.length) / n,
                17.03 + k * 0.235,
                1.071,
                f.length / n - 0.34,
                0.104
              )
        }
        for (let j = 0; j < n; j++) {
          const t = ((j + 0.5) * f.length) / n
          f.box(i === 4 ? gold : rust, t, y + 0.118, 1.296, f.length / n - 0.107, 0.077, 0.112)
          const floor = level(f, t, o.ground)
          for (const s of [-1, 1])
            f.box(iron, t + s * 0.41, floor + 0.983, 0.242, 0.042, 0.385, 0.112)
        }
      }
    }
  }
}
function render(o: Pass) {
  const q = rioPlates(o.b)
  switch (o.b.id) {
    case rio:
      return workplace(o, q)
    case seven:
      return apartments(o, q)
    case hotel:
      return courtyard(o, q)
    case club:
    case trailer:
    case corner:
    case ranch:
      return nightlife(o, q)
    default:
      if (!o.displayOnly && q.length) homes(o, q)
  }
}
export function rioExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const start = g.uv.length
  render({ g, b, ground, near, light: lighting })
  probeWindows(g, start, probe)
}
export function rioDisplays(b: Building, g: Batch, ground: Ground) {
  render({ g, b, ground, near: true, displayOnly: true })
}
