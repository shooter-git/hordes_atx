import { ShapeUtils, Vector2 } from 'three'
import { glass, type Ground } from './brazosFacade'
import data from './data/longCenter.json'
import {
  columnRadius,
  columns,
  fountains,
  garageDeck,
  glassDisc,
  hillTop,
  inside,
  longCenterId,
  longCenterSitePlates,
  palmerFlat,
  palmerHeights,
  palmerId,
  palmerGarageId,
  palmerSlope,
  pondLevel,
  pondOutline,
  ring,
  ringBase,
  sitePaths,
  stage,
  terraceY,
} from './longCenterPlan'
import { Batch, random, type V } from './mesh'
import { probeWindows, windowBand } from './windowGrid'
import type { Building, Point } from './world'

// Original geometry and colours after the 2017 lidar fit and openly licensed
// photographs (Michael Barera 2019, LoneStarMike 2010, Larry D. Moore 2019 on
// Wikimedia Commons). No imagery is embedded.
const ringWhite = 0xeeebe2,
  soffit = 0xdad6cc,
  buff = 0xd1c19f,
  stone = 0xc9b48f,
  charcoal = 0x4b5257,
  taupe = 0x5d5047,
  membrane = 0xd9dad6,
  seam = 0xb7babb,
  paving = 0xc4beb1,
  joint = 0x9e998d,
  granite = 0xb99a92,
  darkGranite = 0x3b3a3c,
  rust = 0x8a4b2b,
  printed = 0xcfc6b5,
  water = 0x2c4848,
  limestone = 0xd8c7a2,
  silver = 0xc7ccce,
  concrete = 0xc6c1b4,
  opening = 0x26282a,
  path = 0xc3b391,
  walk = 0xbdb8ad
// Reused Palmer dome sheets: multi-tinted aluminium in olive, green, tan and copper.
const mosaic = [0x7a7552, 0x6f7556, 0x8c7c5c, 0x86684c, 0x7d7a5e, 0x928266, 0x74705a, 0x8a7458]
// Accent panels in the lobby curtain wall.
const accents = [0x2f8f8c, 0x3aa6a0, 0x5b9b6a]

type Edge = { a: Point; b: Point; n: Point; len: number }
// Edges with outward unit normals, whatever the winding of the ring.
function edges(ring: Point[]): Edge[] {
  const out: Edge[] = []
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 0.05) continue
    let n: Point = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len]
    const m: Point = [(a[0] + b[0]) / 2 + n[0] * 0.2, (a[1] + b[1]) / 2 + n[1] * 0.2]
    if (inside(m[0], m[1], ring)) n = [-n[0], -n[1]]
    out.push({ a, b, n, len })
  }
  return out
}
const lift = (p: Point, n: Point, d: number): Point => [p[0] + n[0] * d, p[1] + n[1] * d]
// A wall strip from per-end bottoms to a top, pushed out by d.
function strip(
  g: Batch,
  e: Edge,
  t0: number,
  t1: number,
  y0: number,
  y1: number,
  c: number,
  d = 0,
  Y0?: number
) {
  const p = (t: number): Point =>
    lift([e.a[0] + ((e.b[0] - e.a[0]) * t) / e.len, e.a[1] + ((e.b[1] - e.a[1]) * t) / e.len], e.n, d)
  const [ax, az] = p(t0),
    [bx, bz] = p(t1)
  g.quad([ax, y0, az], [bx, Y0 ?? y0, bz], [bx, y1, bz], [ax, y1, az], c)
}
function foot(e: Edge, ground: Ground) {
  return Math.min(ground(e.a[0], e.a[1]), ground(e.b[0], e.b[1])) - 0.4
}
// Rectangular cladding panels in a seeded tint mix.
function panels(
  g: Batch,
  e: Edge,
  y0: number,
  y1: number,
  palette: number[],
  seed: number,
  pw = 2.4,
  ph = 1.2
) {
  const rng = random(seed)
  const cols = Math.max(1, Math.round(e.len / pw)),
    rows = Math.max(1, Math.round((y1 - y0) / ph))
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const c = palette[Math.floor(rng() * palette.length)]
      const t0 = (i / cols) * e.len + 0.02,
        t1 = ((i + 1) / cols) * e.len - 0.02
      const a = y0 + ((y1 - y0) * j) / rows + 0.02,
        b = y0 + ((y1 - y0) * (j + 1)) / rows - 0.02
      strip(g, e, t0, t1, a, b, c, 0.03)
    }
}
// Faces that look out over the City Terrace (north-east) carry the
// two-storey glass lobby wall up to the ring, whatever volume they belong to.
const northEast: Point = [Math.sin((47 * Math.PI) / 180), -Math.cos((47 * Math.PI) / 180)]
function facesTerrace(e: Edge) {
  const mx = (e.a[0] + e.b[0]) / 2,
    mz = (e.a[1] + e.b[1]) / 2
  return (
    Math.hypot(mx - ring.cx, mz - ring.cz) < ring.inner - 2 &&
    e.n[0] * northEast[0] + e.n[1] * northEast[1] > 0.35
  )
}
const lobbyTop = ringBase + 0.4
function lobbyGlass(g: Batch, e: Edge, near: boolean, phase: number) {
  strip(g, e, 0, e.len, terraceY - 0.2, lobbyTop, silver, 0.02)
  const bays = Math.max(1, Math.round(e.len / 1.6))
  for (let j = 0; j < bays; j++) {
    const t0 = (j / bays) * e.len + 0.05,
      t1 = ((j + 1) / bays) * e.len - 0.05
    const accent = (j * 7 + phase * 3) % 9 === 0
    strip(
      g,
      e,
      t0,
      t1,
      terraceY + 0.1,
      lobbyTop - 0.5,
      accent ? accents[(j + phase) % accents.length] : glass,
      0.05
    )
    if (!accent) windowBand(g, 1, Math.floor((terraceY + 2) / 3.58), (phase * 17 + j) % 64)
  }
  if (near)
    for (const y of [terraceY + 4.6, lobbyTop - 0.45])
      strip(g, e, 0, e.len, y - 0.08, y + 0.08, silver, 0.09)
}
function roof(g: Batch, ring: Point[], y: number, c: number) {
  g.cap(ring, y, c)
}
function volume(
  g: Batch,
  ring: Point[],
  top: number,
  ground: Ground,
  wall: (g: Batch, e: Edge, y0: number, k: number) => void,
  cap: number
) {
  for (const [k, e] of edges(ring).entries()) {
    const y0 = foot(e, ground)
    strip(g, e, 0, e.len, y0, top, charcoal)
    wall(g, e, y0, k)
  }
  roof(g, ring, top, cap)
}

function longCenter(g: Batch, ground: Ground, near: boolean, l?: Batch) {
  const lc = data.longCenter
  // Lobby: the north-east face is a two-storey glass wall with silver
  // mullions and teal and green accent panels; the rest is buff stone below
  // charcoal metal under the ring.
  for (const [k, p] of lc.lobby.p.entries()) {
    volume(
      g,
      p as Point[],
      lc.lobby.top,
      ground,
      (g, e, y0, i) => {
        if (facesTerrace(e)) {
          lobbyGlass(g, e, near, i + k * 5)
          strip(g, e, 0, e.len, lobbyTop, lc.lobby.top, silver, 0.03)
        } else {
          strip(g, e, 0, e.len, y0, Math.max(y0, terraceY + 3.2), buff, 0.04)
          if (near)
            panels(
              g,
              e,
              Math.max(y0, terraceY + 3.2),
              lc.lobby.top,
              [charcoal, 0x535b60, 0x474e52],
              31 + i
            )
        }
      },
      membrane
    )
  }
  // The service wing continues through the back of the ring, with
  // two raised sections along the fly tower and the south return.
  for (const part of [lc.service, lc.dock]) {
    for (const p of part.p) {
      volume(
        g,
        p as Point[],
        part.top,
        ground,
        (g, e, y0, i) => {
          if (facesTerrace(e)) {
            lobbyGlass(g, e, near, i)
            strip(g, e, 0, e.len, lobbyTop, part.top, silver, 0.03)
          } else {
            const band = Math.min(terraceY + 3.2, part.top)
            strip(g, e, 0, e.len, y0, band, buff, 0.04)
            if (near && e.len > 1)
              panels(g, e, band, part.top, [charcoal, 0x535b60, 0x474e52], 43 + i, 3, 1.5)
            strip(g, e, 0, e.len, part.top - 0.24, part.top, silver, 0.06)
          }
        },
        membrane
      )
    }
  }
  // Service annexes outside the circle: buff cast stone.
  for (const p of lc.annex.p)
    volume(
      g,
      p as Point[],
      lc.annex.top,
      ground,
      (g, e, y0) => strip(g, e, 0, e.len, y0, lc.annex.top, buff, 0.04),
      0xb9b6ad
    )
  // Side volumes in charcoal and blue-grey metal panel.
  for (const [k, p] of lc.wing.p.entries())
    volume(
      g,
      p as Point[],
      lc.wing.top,
      ground,
      (g, e, y0, i) => {
        const glazed = facesTerrace(e)
        if (glazed) lobbyGlass(g, e, near, 40 + i + k * 7)
        panels(
          g,
          e,
          glazed ? lobbyTop : Math.max(y0, lc.lobby.top - 0.2),
          lc.wing.top,
          [charcoal, 0x50595f, 0x5a6268],
          71 + k * 13 + i,
          3,
          1.5
        )
      },
      0xa9aaa6
    )
  // Dell Hall: the patchwork of reused aluminium sheets.
  for (const p of lc.hall.p)
    volume(
      g,
      p as Point[],
      lc.hall.top,
      ground,
      (g, e, y0, i) => {
        const glazed = facesTerrace(e)
        if (glazed) lobbyGlass(g, e, near, 80 + i)
        const from = glazed ? lobbyTop : Math.max(y0, lc.lobby.top - 0.2)
        if (near) panels(g, e, from, lc.hall.top, mosaic, 401 + i, 1.8, 1.1)
        else strip(g, e, 0, e.len, from, lc.hall.top, mosaic[i % mosaic.length], 0.03)
      },
      0xaeaba2
    )
  // Fly tower in plain dark taupe with six smoke hatches.
  for (const p of lc.fly.p) {
    volume(
      g,
      p as Point[],
      lc.fly.top,
      ground,
      (g, e, y0) => strip(g, e, 0, e.len, Math.max(y0, lc.hall.top - 0.3), lc.fly.top, taupe, 0.03),
      0x8f8b84
    )
    if (near) {
      const ring = p as Point[]
      const cx = ring.reduce((s, q) => s + q[0], 0) / ring.length,
        cz = ring.reduce((s, q) => s + q[1], 0) / ring.length
      for (let k = 0; k < 6; k++)
        g.box(0x6f6a63, cx + ((k % 3) - 1) * 5.5, lc.fly.top + 0.35, cz + (k < 3 ? -3 : 3), 2.6, 0.7, 2.6)
    }
  }
  // The ring beam: a white slab with a deep fascia, on round white columns.
  const n = 144
  const at = (r: number, k: number, y: number): V => {
    const a = (k / n) * Math.PI * 2
    return [ring.cx + r * Math.sin(a), y, ring.cz - r * Math.cos(a)]
  }
  for (let k = 0; k < n; k++) {
    g.quad(
      at(ring.inner, k, ring.top),
      at(ring.inner, k + 1, ring.top),
      at(ring.outer, k + 1, ring.top),
      at(ring.outer, k, ring.top),
      ringWhite
    )
    g.quad(
      at(ring.outer, k, ringBase),
      at(ring.outer, k + 1, ringBase),
      at(ring.inner, k + 1, ringBase),
      at(ring.inner, k, ringBase),
      soffit
    )
    g.quad(
      at(ring.outer, k, ringBase),
      at(ring.outer, k, ring.top),
      at(ring.outer, k + 1, ring.top),
      at(ring.outer, k + 1, ringBase),
      ringWhite
    )
    g.quad(
      at(ring.inner, k + 1, ringBase),
      at(ring.inner, k + 1, ring.top),
      at(ring.inner, k, ring.top),
      at(ring.inner, k, ringBase),
      ringWhite
    )
    if (l && near && k % 2 === 0) {
      // Soffit uplights along the inner edge.
      const [x, , z] = at(ring.inner + 0.6, k + 0.5, 0)
      l.box(0xfff4dc, x, ringBase - 0.03, z, 0.5, 0.04, 0.5)
    }
  }
  for (const [x, z] of columns) {
    const y0 = ground(x, z) - 0.2
    g.cyl(ringWhite, x, (y0 + ringBase) / 2, z, columnRadius, ringBase - y0, 0, 0, near ? 20 : 10)
    if (near) g.cyl(soffit, x, ringBase - 0.25, z, columnRadius + 0.12, 0.5, 0, 0, 20)
  }
  terrace(g, ground, near, l)
  if (near) {
    stageDisc(g, ground, l)
    hebStage(g, ground)
  }
}

// Terrace paving inside the ring on the open side, the 4 m retaining wall
// that drops to the east drive with its glass balustrade and wall washers.
function terrace(g: Batch, ground: Ground, near: boolean, l?: Batch) {
  const y = terraceY + 0.04
  const lobby = data.longCenter.lobby.p as Point[][]
  const open = (x: number, z: number) => !lobby.some((p) => inside(x, z, p))
  // Concentric paving: 2 m rings in 3 degree sectors, out to the ring's
  // outer edge, wherever the ground sits at the terrace level.
  const dr = near ? 2 : 4,
    da = near ? 3 : 6
  const P = (r: number, t: number): V => [
    ring.cx + r * Math.sin((t * Math.PI) / 180),
    y,
    ring.cz - r * Math.cos((t * Math.PI) / 180),
  ]
  for (let r = 0; r < ring.outer + 0.5; r += dr) {
    const R = Math.min(ring.outer + 0.5, r + dr)
    for (let t = 0; t < 360; t += da) {
      const [cx, , cz] = P((r + R) / 2, t + da / 2)
      if (!open(cx, cz) || Math.abs(ground(cx, cz) - terraceY) > 0.35) continue
      g.quad(P(r, t), P(r, t + da), P(R, t + da), P(R, t), paving)
      if (near && r > 0) {
        const j = P(r + 0.05, t),
          k = P(r + 0.05, t + da)
        g.quad(P(r, t), P(r, t + da), [k[0], y + 0.004, k[2]], [j[0], y + 0.004, j[2]], joint)
      }
    }
  }
  // Find the edge of the raised terrace along each bearing and wall the drop.
  const wall: { p: Point; low: number }[] = []
  for (let b = 20; b <= 170; b += 2.5) {
    const t = (b * Math.PI) / 180
    for (let r = ring.outer - 2; r < ring.outer + 14; r += 0.5) {
      const x = ring.cx + r * Math.sin(t),
        z = ring.cz - r * Math.cos(t)
      const low = ground(x + Math.sin(t) * 1.5, z - Math.cos(t) * 1.5)
      if (terraceY - low > 1.6) {
        wall.push({ p: [x, z], low })
        break
      }
    }
  }
  for (let i = 1; i < wall.length; i++) {
    const a = wall[i - 1],
      b = wall[i]
    if (Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) > 6) continue
    g.quad(
      [a.p[0], a.low - 0.4, a.p[1]],
      [b.p[0], b.low - 0.4, b.p[1]],
      [b.p[0], terraceY + 0.25, b.p[1]],
      [a.p[0], terraceY + 0.25, a.p[1]],
      buff
    )
    g.quad(
      [a.p[0], terraceY + 0.25, a.p[1]],
      [b.p[0], terraceY + 0.25, b.p[1]],
      [b.p[0], terraceY + 1.25, b.p[1]],
      [a.p[0], terraceY + 1.25, a.p[1]],
      0x9fb8bc
    )
    if (near) {
      g.box(silver, (a.p[0] + b.p[0]) / 2, terraceY + 1.27, (a.p[1] + b.p[1]) / 2, 0.08, 0.06, 0.08)
      // Wall washers light the face white at night.
      if (l) l.box(0xfff6e6, a.p[0], a.low + 0.12, a.p[1], 0.3, 0.08, 0.3)
    }
  }
}

// The old dome's compression ring: a frosted glass disc lit from below.
function stageDisc(g: Batch, ground: Ground, l?: Batch) {
  const [x, z] = glassDisc,
    y = ground(x, z)
  g.cyl(concrete, x, y + 0.05, z, 3.35, 0.14, 0, 0, 40)
  ;(l ?? g).cyl(0xe8f3f2, x, y + 0.13, z, 3.05, 0.04, 0, 0, 40)
}

// H-E-B Stage: a 3D-printed concrete shell in stacked beads, open toward
// the building up the slope, under a rust-coloured steel halo.
function hebStage(g: Batch, ground: Ground) {
  const { x, z, facing } = stage
  const y = ground(x, z)
  // About 850 sq ft under cover: a 5 m stage with a curved printed back wall.
  const R = 4.6
  g.cyl(concrete, x, y + 0.38, z, R, 0.76, 0, 0, 36)
  const arc = 18
  for (let k = 0; k < arc; k++) {
    const a0 = facing + Math.PI * 0.68 + (k / arc) * Math.PI * 0.64,
      a1 = facing + Math.PI * 0.68 + ((k + 1) / arc) * Math.PI * 0.64
    const p0: Point = [x + R * Math.sin(a0), z - R * Math.cos(a0)],
      p1: Point = [x + R * Math.sin(a1), z - R * Math.cos(a1)]
    const h = 3.1 + 1.0 * Math.sin((k / arc) * Math.PI)
    for (let j = 0; j < 14; j++) {
      const a = y + 0.76 + (h * j) / 14,
        b = y + 0.76 + (h * (j + 1)) / 14
      const c = j % 2 ? printed : 0xc2b9a7
      g.quad([p0[0], a, p0[1]], [p1[0], a, p1[1]], [p1[0], b, p1[1]], [p0[0], b, p0[1]], c)
    }
  }
  // The halo floats 5 m above the stage floor.
  const n = 48,
    hy = y + 0.76 + 5.03
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2,
      b = ((k + 1) / n) * Math.PI * 2
    const o = (r: number, t: number, yy: number): V => [x + r * Math.sin(t), yy, z - r * Math.cos(t)]
    g.quad(o(R + 0.6, a, hy), o(R + 0.6, b, hy), o(R + 0.6, b, hy + 0.45), o(R + 0.6, a, hy + 0.45), rust)
    g.quad(
      o(R + 0.15, a, hy + 0.45),
      o(R + 0.15, b, hy + 0.45),
      o(R + 0.6, b, hy + 0.45),
      o(R + 0.6, a, hy + 0.45),
      rust
    )
  }
}

// Triangulate the exact annulus. Rays from the eaves used to skip the
// re-entrant corners of the membrane. Bisect shared edges at identical
// points so adjacent triangles meet at the same height even on the crest.
const span = (near: boolean) => (near ? 4 : 9)
function standingSeam(g: Batch, footprint: Point[], near: boolean) {
  const vectors = (p: Point[]) => p.map(([x, z]) => new Vector2(x, z))
  const faces = ShapeUtils.triangulateShape(vectors(footprint), [vectors(palmerFlat)])
  const points = [...footprint, ...palmerFlat]
  const start = g.pos.length / 3
  const split = new Map<string, number>()
  function emit([x, z]: Point) {
    g.vertex(x, palmerSlope(x, z), z, seam, x / 6, z / 6)
  }
  for (const p of points) emit(p)
  const length = (i: number, j: number) =>
    (points[i][0] - points[j][0]) ** 2 + (points[i][1] - points[j][1]) ** 2
  function face(a: number, b: number, c: number) {
    const ab = length(a, b),
      bc = length(b, c),
      ca = length(c, a)
    if (Math.max(ab, bc, ca) <= span(near) ** 2) {
      g.idx.push(start + a, start + c, start + b)
      return
    }
    if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]
    else if (ca > ab && ca > bc) [a, b, c] = [c, a, b]
    const key = Math.min(a, b) + '/' + Math.max(a, b)
    let m = split.get(key)
    if (m === undefined) {
      const mid: Point = [(points[a][0] + points[b][0]) / 2, (points[a][1] + points[b][1]) / 2]
      m = points.push(mid) - 1
      split.set(key, m)
      emit(mid)
    }
    face(a, m, c)
    face(m, b, c)
  }
  for (const [a, b, c] of faces) face(a, b, c)
}

// Match each perimeter subdivision from the roof, including the
// vertical returns around the recess. Keep the glazing below the lip.
function fascia(g: Batch, e: Edge, base: number, material: number, near: boolean) {
  const n = 2 ** Math.max(0, Math.ceil(Math.log2(e.len / span(near))))
  let a = e.a,
    y = palmerSlope(...a),
    low = y
  for (let i = 1; i <= n; i++) {
    const b: Point = [e.a[0] + ((e.b[0] - e.a[0]) * i) / n, e.a[1] + ((e.b[1] - e.a[1]) * i) / n]
    const h = palmerSlope(...b)
    low = Math.min(low, h)
    const lip = near ? 0.32 : 0
    g.quad([a[0], base, a[1]], [b[0], base, b[1]], [b[0], h - lip, b[1]], [a[0], y - lip, a[1]], material)
    if (near)
      g.quad([a[0], y - lip, a[1]], [b[0], h - lip, b[1]], [b[0], h, b[1]], [a[0], y, a[1]], silver)
    y = h
    a = b
  }
  return low
}

// Palmer Events Center: tan limestone piers and glazing under the low
// standing-seam roof that rises from concave eaves to a rim round the flat.
function palmerHall(b: Building, g: Batch, ground: Ground, near: boolean, l?: Batch) {
  const P = palmerHeights
  for (const [i, e] of edges(b.p).entries()) {
    const y0 = foot(e, ground)
    const eave = fascia(g, e, y0, limestone, near)
    const bays = Math.max(1, Math.round(e.len / 6))
    for (let j = 0; j < bays; j++) {
      const t0 = (j / bays) * e.len + 0.45,
        t1 = ((j + 1) / bays) * e.len - 0.45
      const gy = ground((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2)
      strip(g, e, t0, t1, gy + 0.3, Math.min(eave - 1.4, gy + 7.5), glass, 0.04)
      windowBand(g, 1, Math.floor((gy + 2) / 3.58), (i * 11 + j) % 64)
    }
    if (l && near && i % 3 === 0)
      l.box(
        0xffe6b8,
        (e.a[0] + e.b[0]) / 2 + e.n[0] * 0.7,
        eave - 0.6,
        (e.a[1] + e.b[1]) / 2 + e.n[1] * 0.7,
        0.4,
        0.05,
        0.4
      )
  }
  standingSeam(g, b.p, near)
  // The flat: a white membrane set below the rim with a short clerestory.
  g.cap(palmerFlat, P.flat, membrane)
  for (const e of edges(palmerFlat)) fascia(g, e, P.flat, glass, near)
}

// The shared garage: four open decks with concrete spandrels and buff
// stair towers.
function garage(b: Building, g: Batch, ground: Ground, near: boolean) {
  for (const e of edges(b.p)) {
    const y0 = foot(e, ground)
    strip(g, e, 0, e.len, y0, garageDeck, opening, -0.6)
    const base = ground((e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2)
    const levels = Math.max(1, Math.round((garageDeck - base) / 2.95))
    for (let k = 1; k <= levels; k++) {
      const y = base + ((garageDeck - base) * k) / levels
      strip(g, e, 0, e.len, y - 0.15, y + 1.05, concrete, 0)
    }
    if (near) {
      const n = Math.max(1, Math.round(e.len / 9))
      for (let k = 0; k <= n; k++) {
        const t = (k / n) * e.len
        strip(g, e, Math.max(0, t - 0.3), Math.min(e.len, t + 0.3), y0, garageDeck + 1.05, concrete, 0.02)
      }
    }
  }
  g.cap(b.p, garageDeck, 0x8d8b86)
  for (const plate of longCenterSitePlates(b).slice(1)) {
    for (const e of edges(plate[0])) strip(g, e, 0, e.len, garageDeck, plate[2], buff, 0)
    g.cap(plate[0], plate[2], 0xb3afa6)
  }
}

// Paths: concrete walks and decomposed granite draped on the ground.
function paths(g: Batch, ground: Ground, near: boolean, west: boolean) {
  for (const p of sitePaths) {
    const mx = p.p.reduce((s, q) => s + q[0], 0) / p.p.length
    if (mx < -1160 !== west) continue
    const c = p.w >= 3 ? walk : path
    for (let i = 1; i < p.p.length; i++) {
      const [ax, az] = p.p[i - 1],
        [bx, bz] = p.p[i]
      const len = Math.hypot(bx - ax, bz - az)
      if (len < 0.05) continue
      const nx = (-(bz - az) / len) * (p.w / 2),
        nz = ((bx - ax) / len) * (p.w / 2)
      const n = Math.max(1, Math.ceil(len / (near ? 2 : 6)))
      for (let k = 0; k < n; k++) {
        const s = k / n,
          t = (k + 1) / n
        const x0 = ax + (bx - ax) * s,
          z0 = az + (bz - az) * s,
          x1 = ax + (bx - ax) * t,
          z1 = az + (bz - az) * t
        const y = (x: number, z: number) => ground(x, z) + 0.05
        g.quad(
          [x0 - nx, y(x0 - nx, z0 - nz), z0 - nz],
          [x1 - nx, y(x1 - nx, z1 - nz), z1 - nz],
          [x1 + nx, y(x1 + nx, z1 + nz), z1 + nz],
          [x0 + nx, y(x0 + nx, z0 + nz), z0 + nz],
          c
        )
      }
    }
  }
}

// Palmer Pond: stone-edged water at the surveyed level.
function pond(g: Batch, near: boolean) {
  if (!pondOutline.length) return
  g.cap(pondOutline, pondLevel, water)
  if (!near) return
  for (const e of edges(pondOutline)) {
    strip(g, e, 0, e.len, pondLevel - 0.3, pondLevel + 0.32, stone, 0.25)
    const a = lift(e.a, e.n, 0.25),
      b = lift(e.b, e.n, 0.25),
      c = lift(e.b, e.n, 0.85),
      d = lift(e.a, e.n, 0.85)
    g.quad(
      [a[0], pondLevel + 0.32, a[1]],
      [b[0], pondLevel + 0.32, b[1]],
      [c[0], pondLevel + 0.32, c[1]],
      [d[0], pondLevel + 0.32, d[1]],
      stone
    )
  }
}

// Liz Carpenter Fountain: a star-shaped splash pad in a plaza of grey and
// pink stone bands, ringed by low dark granite seat walls, with jets.
function fountain(g: Batch, ground: Ground, near: boolean, l?: Batch) {
  for (const star of fountains) {
    if (star.length < 4) continue
    const cx = star.reduce((s, q) => s + q[0], 0) / star.length,
      cz = star.reduce((s, q) => s + q[1], 0) / star.length
    const y = ground(cx, cz) + 0.06
    for (let r = 19; r > 0; r -= 2.5)
      g.cyl(r % 5 < 2.5 ? granite : 0xa9a7a2, cx, y - 0.02 + (19 - r) * 0.001, cz, r, 0.04, 0, 0, 48)
    g.cap(star, y + 0.03, 0x8f9a9c)
    if (!near) continue
    for (let k = 0; k < 24; k++) {
      if (k % 6 === 0) continue
      const a = (k / 24) * Math.PI * 2,
        b = ((k + 0.8) / 24) * Math.PI * 2
      const p = (t: number): V => [cx + 19.4 * Math.sin(t), y, cz - 19.4 * Math.cos(t)]
      const [ax, , az] = p(a),
        [bx, , bz] = p(b)
      g.box(
        darkGranite,
        (ax + bx) / 2,
        y + 0.23,
        (az + bz) / 2,
        Math.hypot(bx - ax, bz - az),
        0.46,
        0.55,
        -Math.atan2(bz - az, bx - ax)
      )
    }
    const rng = random(97)
    for (let k = 0; k < 14; k++) {
      const a = rng() * Math.PI * 2,
        r = 2 + rng() * 7
      ;(l ?? g).cyl(0xe6f6fb, cx + r * Math.sin(a), y + 0.6, cz - r * Math.cos(a), 0.05, 1.2, 0, 0, 6)
    }
  }
}

// Doug Sahm Hill summit: a paved circle with a Texas map inlay and a
// curved buff bench on pink granite piers facing downtown.
const texas: Point[] = [
  [-0.35, -1],
  [-0.02, -1],
  [-0.02, -0.55],
  [0.25, -0.5],
  [0.55, -0.38],
  [0.72, -0.4],
  [0.74, 0.05],
  [0.82, 0.25],
  [0.62, 0.5],
  [0.3, 0.68],
  [0.12, 0.98],
  [-0.1, 0.92],
  [-0.2, 0.62],
  [-0.48, 0.28],
  [-0.72, 0.18],
  [-0.95, 0.02],
  [-0.62, -0.12],
  [-0.4, -0.15],
]
function summit(g: Batch, ground: Ground) {
  if (!hillTop) return
  const { x, z } = hillTop,
    y = ground(x, z) + 0.05
  g.cyl(0xb7afa3, x, y, z, 6.5, 0.08, 0, 0, 40)
  g.cap(
    texas.map(([u, v]) => [x + u * 3.2, z + v * 3.2]),
    y + 0.05,
    0xb07f74
  )
  for (let k = 0; k < 9; k++) {
    const a = Math.PI * (0.55 + k / 14),
      b = Math.PI * (0.55 + (k + 1) / 14)
    const p = (t: number): Point => [x + 5.4 * Math.sin(t), z - 5.4 * Math.cos(t)]
    const [ax, az] = p(a),
      [bx, bz] = p(b)
    g.box(
      0xd7c8a6,
      (ax + bx) / 2,
      y + 0.45,
      (az + bz) / 2,
      Math.hypot(bx - ax, bz - az),
      0.12,
      0.5,
      -Math.atan2(bz - az, bx - ax)
    )
    if (k % 2 === 0) g.box(0xb98c80, ax, y + 0.2, az, 0.35, 0.4, 0.35)
  }
}

export function longCenterDisplays(_b: Building, _g: Batch, _ground: Ground) {}
export function longCenterExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  l?: Batch
) {
  const start = g.uv.length
  if (b.id === longCenterId) {
    longCenter(g, ground, near, l)
    paths(g, ground, near, false)
  } else if (b.id === palmerId) {
    palmerHall(b, g, ground, near, l)
    pond(g, near)
    paths(g, ground, near, true)
    fountain(g, ground, near, l)
    if (near) summit(g, ground)
  } else if (b.id === palmerGarageId) garage(b, g, ground, near)
  probeWindows(g, start, probe)
}
