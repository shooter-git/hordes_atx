import type { V } from './mesh'
import type { Building, Point } from './world'
import type { Face } from './frontage'
import type { Model } from './uptownModels'
import { uptownPlates } from './uptownPlan'
import { museumPlaza } from './uptownGround'
import {
  arcades, bay, blanton, bush, bushParts, chapel, jordan, jordanParts, museumColumns, museumCore, museumWall, outline, petals, portals,
} from './uptownSites'
import { area, edgeFace, entry, facing, flatRoof, footing, ledge, longest, openings, pane, post, reveal, skin, slope, tint, type Look, type Stage } from './uptownKit'

const pink = 0xc4a48e,
  precast = 0xcfc4b6,
  lime = 0xd2c6ae,
  dusk = 0x232a2e,
  timber = 0x55402f

/** Two storeys of dark glass behind piers, the base of every tower here. */
function base(s: Stage, f: Face, y: number, Y: number, paint: number, pitch = 7) {
  const [lo] = slope(s, f)
  skin(f, 'concrete', tint(paint, 0.85), 0, f.length, lo - 0.6, y, -1.4)
  pane(f, dusk, 0, f.length, y, Y, -1.5, Math.max(1, Math.round(f.length / 1.6)), 0, 4600)
  f.g.quad(f.at(0, Y, 0), f.at(f.length, Y, 0), f.at(f.length, Y, -1.5), f.at(0, Y, -1.5), tint(paint, 0.55))
  const n = Math.max(1, Math.round(f.length / pitch))
  for (let k = 0; k <= n; k++) {
    const c = Math.min(f.length - 0.5, Math.max(0.5, (k * f.length) / n))
    post(f, 'concrete', paint, c - 0.5, c + 0.5, lo - 0.6, Y, 0, -1.5)
  }
}
/** Tall precast fins, with the glass and spandrels set far back. */
function fins(s: Stage, f: Face, y: number, Y: number, paint: number) {
  const { g, at } = f,
    L = f.length,
    n = Math.round(L / 4.7),
    rows = Math.round((Y - y) / 3.95),
    rise = (Y - y) / rows,
    deep = s.near ? -1.7 : -0.05
  for (let r = 0; r < rows; r++) {
    const lo = y + r * rise
    skin(f, 'concrete', tint(paint, 0.82), 0, L, lo, lo + 1.25, s.near ? deep + 0.45 : 0)
    if (s.near) g.quad(at(0, lo + 1.25, deep + 0.45), at(L, lo + 1.25, deep + 0.45), at(L, lo + 1.25, deep), at(0, lo + 1.25, deep), paint)
    pane(f, 0x3a3a35, 0, L, lo + 1.25, lo + rise, deep, n * 3, r, s.seed % 4000)
  }
  for (let k = 0; k <= n; k++) {
    const c = Math.min(L - 0.42, Math.max(0.42, (k * L) / n))
    if (!s.near) {
      skin(f, 'concrete', paint, c - 0.42, c + 0.42, y, Y, 0.05)
      continue
    }
    post(f, 'concrete', paint, c - 0.42, c + 0.42, y, Y, 0, deep)
    // Haunches spread the fins into the blank band above.
    for (const p of [-1, 1]) {
      if ((k === 0 && p < 0) || (k === n && p > 0)) continue
      const i = g.pos.length / 3
      for (const v of [at(c + p * 0.42, Y - 2.6, -0.02), at(c + p * 0.42, Y, -0.02), at(c + p * 1.5, Y, -0.02)]) g.vertex(...v, paint)
      g.idx.push(i, i + 1, i + 2)
      g.quad(at(c + p * 0.42, Y - 2.6, -0.02), at(c + p * 1.5, Y, -0.02), at(c + p * 1.5, Y, deep), at(c + p * 0.42, Y - 2.6, deep), tint(paint, 0.7))
    }
  }
}
function austin(s: Stage) {
  const { b } = s,
    ring = outline(b),
    plates = uptownPlates(b),
    top = plates[0][2],
    full = { ...s, close: 200 }
  const floor = Math.max(...ring.map(([x, z]) => s.ground(x, z)))
  ring.forEach((_, i) => {
    const f = edgeFace(s.g, ring, i),
      [lo] = slope(s, f)
    if (f.length < 30) {
      skin(f, 'concrete', pink, 0, f.length, lo - 0.6, top + 0.9)
      return
    }
    const y = floor + 1.2
    skin(f, 'concrete', tint(pink, 0.88), 0, f.length, lo - 0.6, y)
    fins(full, f, y, top - 4.4, pink)
    skin(f, 'concrete', pink, 0, f.length, top - 4.4, top + 0.9)
  })
  crownPlant(s, plates, pink, 0.9)
  const south = longest(ring),
    f = edgeFace(s.g, ring, south)
  if (s.near) entry(s, f, f.m, footing(s, f, f.m) + 0.1, 5, 3.2, tint(pink, 0.9))
}
/** Roof, parapet and set-back plant of a tower, from the survey. */
function crownPlant(s: Stage, plates: ReturnType<typeof uptownPlates>, paint: number, lip: number) {
  const look: Look = { clad: 'concrete', paint, trim: tint(paint, 1.06), parapet: lip }
  flatRoof(s, facing(plates[0][0]), plates[0][2], look)
  for (const [p, , top] of plates.slice(1)) {
    if (Math.abs(area(p)) < 30) continue
    const q = facing(p)
    q.forEach((_, i) => {
      const f = edgeFace(s.g, q, i)
      skin(f, 'concrete', tint(paint, 0.9), 0, f.length, plates[0][2], top)
      if (s.near && f.length > 4) f.plate(0x575b5a, f.m, (plates[0][2] + top) / 2, 0.05, f.length * 0.7, (top - plates[0][2]) * 0.45)
    })
    s.g.cap(q, top, 0x8d8a84)
  }
}
function travis(s: Stage) {
  const ring = outline(s.b),
    plates = uptownPlates(s.b),
    top = plates[0][2],
    full = { ...s, close: 200 }
  const y = Math.max(...ring.map(([x, z]) => s.ground(x, z))) + 0.6,
    Y = y + 7.2
  const band: Look = { clad: 'concrete', paint: precast, trim: precast, ribbon: true, floor: 3.95, pitch: 1.55, h: 0.47, sill: 0.42, deep: 0.55, glass: 0x26292a, frame: 0x3a3c3b }
  const crate: Look = { clad: 'concrete', paint: precast, trim: precast, floor: 3.95, pitch: 3.05, w: 0.74, h: 0.62, sill: 0.3, deep: 0.85, sills: false, panes: 1, glass: 0x26292a }
  ring.forEach((_, i) => {
    const f = edgeFace(s.g, ring, i)
    base(s, f, y, Y, precast, 7.5)
    // The long east and west walls carry the deep precast grid.
    const steep = Math.abs(f.at(f.length, 0, 0)[2] - f.at(0, 0, 0)[2]) > 40
    openings(full, f, steep ? crate : band, Y, top - 0.9, (s.seed + i * 71) % 4000, 0.5)
    skin(f, 'concrete', precast, 0, f.length, top - 0.9, top + 0.9)
  })
  crownPlant(s, plates, precast, 0.9)
  const f = edgeFace(s.g, ring, longest(ring))
  if (s.near) entry(s, f, f.m, footing(s, f, f.m) + 0.1, 5, 3.4, 0x3d4244)
}
/** Curtain wall with pale fins that step sideways every second storey. */
function staggered(s: Stage, f: Face, y: number, Y: number, key: number, glass: number) {
  const L = f.length,
    rows = Math.max(1, Math.round((Y - y) / 4.35)),
    rise = (Y - y) / rows,
    cols = Math.max(1, Math.round(L / 1.55)),
    w = L / cols
  for (let r = 0; r < rows; r++) {
    const lo = y + r * rise
    pane(f, r % 2 ? glass : tint(glass, 1.06), 0, L, lo + 0.5, lo + rise, 0, cols, r, 4600)
    f.g.quad(f.at(0, lo, 0.01), f.at(L, lo, 0.01), f.at(L, lo + 0.5, 0.01), f.at(0, lo + 0.5, 0.01), tint(glass, 0.62))
    if (r % 2 === 0) ledge(f, 0xb9b4a8, 0, L, lo - 0.09, lo + 0.09, 0.16)
  }
  for (let t = 0; t < rows; t += 2)
    for (let k = 0; k <= cols; k++) {
      const v = (k * 37 + t * 53 + key) % 11
      if (!(v < 4 || k === 0 || k === cols)) continue
      const c = Math.min(L - 0.12, Math.max(0.12, k * w)),
        a = y + t * rise,
        b = Math.min(Y, a + 2 * rise)
      if (s.near) post(f, 'plain', 0xcfc7b8, c - 0.12, c + 0.12, a, b, 0.42)
      else f.g.quad(f.at(c - 0.16, a, 0.1), f.at(c + 0.16, a, 0.1), f.at(c + 0.16, b, 0.1), f.at(c - 0.16, b, 0.1), 0xcfc7b8)
    }
}
function glassHouse(parts: (b: Building) => Point[][], tops: number[], glass: number, low: number): Model['exterior'] {
  return (s) => {
    const y = Math.max(...s.b.p.map(([x, z]) => s.ground(x, z))) + 0.4,
      Y = y + 8.4,
      halves = parts(s.b)
    halves.forEach((ring, k) => {
      const other = halves[1 - k],
        top = tops[k]
      ring.forEach((p, i) => {
        const f = edgeFace(s.g, ring, i)
        if (f.length < 0.3) return
        const q = ring[(i + 1) % ring.length],
          shared = [p, q].every((v) => other.some((o, j) => near(v, o, other[(j + 1) % other.length])))
        if (shared) {
          if (top > low) staggered(s, f, Math.min(...tops), top, k * 7 + i, glass)
          return
        }
        base(s, f, y, Y, 0xc7bfb0, 6.4)
        staggered(s, f, Y, top - 0.2, k * 7 + i * 3, glass)
        skin(f, 'plain', 0xc4beb2, 0, f.length, top - 0.2, top + 1.2, 0.02)
      })
      flatRoof(s, ring, top, { clad: 'plain', paint: 0xb9b5ab, trim: 0xd1ccc0, parapet: 1.2 })
    })
    const front = edgeFace(s.g, outline(s.b), longest(outline(s.b)))
    if (s.near) entry(s, front, front.m, footing(s, front, front.m) + 0.1, 6, 3.6, 0x4a4f50)
  }
}
const near = ([x, z]: Point, [a, b]: Point, [c, d]: Point) => {
  const l = (c - a) ** 2 + (d - b) ** 2,
    t = l ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)) : 0
  return Math.hypot(x - a - t * (c - a), z - b - t * (d - b)) < 0.05
}

// --- Blanton Museum of Art -------------------------------------------------
function arcade(s: Stage, f: Face, depth: number, y: number) {
  const { g, at } = f,
    L = f.length,
    n = Math.round(L / bay),
    w = L / n,
    r = w / 2 - 0.6,
    { spring, head } = blanton
  const steps = s.near ? 9 : 5
  for (let k = 0; k < n; k++) {
    const m = (k + 0.5) * w
    const p = (i: number, d: number): V => at(m - r * Math.cos((i * Math.PI) / steps), spring + r * Math.sin((i * Math.PI) / steps), d)
    for (const [a, b] of [
      [m - w / 2, m - r],
      [m + r, m + w / 2],
    ])
      skin(f, 'stone', lime, a, b, spring, head)
    for (let i = 0; i < steps; i++) {
      const [ax, , az] = p(i, 0),
        [bx, , bz] = p(i + 1, 0)
      const lo = g.pos.length / 3
      for (const v of [p(i, 0), p(i + 1, 0), [bx, head, bz] as V, [ax, head, az] as V]) g.vertex(...v, lime)
      g.idx.push(lo, lo + 1, lo + 2, lo, lo + 2, lo + 3)
      if (s.near) {
        // Two courses of voussoirs and the thickness of the arch.
        g.quad(p(i, 0.04), p(i + 1, 0.04), grow(p(i + 1, 0.04), at(m, spring, 0.04), 1.17), grow(p(i, 0.04), at(m, spring, 0.04), 1.17), i % 2 ? 0xd5c5a6 : 0xddcfb3)
        g.quad(p(i, 0), p(i + 1, 0), p(i + 1, -0.75), p(i, -0.75), 0xcdbd9f)
      }
    }
  }
  // Ceiling, back wall with dark doors, and lamps between the columns.
  g.quad(at(0, head - 0.15, 0), at(L, head - 0.15, 0), at(L, head - 0.15, -depth), at(0, head - 0.15, -depth), 0xb9a98b)
  for (let k = 0; k < n; k++) {
    const m = (k + 0.5) * w
    if (k % 3 === 1) {
      pane(f, 0x20302e, m - 1.7, m + 1.7, y + 0.1, y + 3.4, -depth + 0.06, 3, 0, 4600 + k)
      if (s.near) f.plate(0x2d5a49, m, y + 3.7, -depth + 0.07, 3.6, 0.5)
    }
    if (k % 2 === 0) s.light.quad(at(m - 0.16, head - 0.17, -depth * 0.5 - 0.16), at(m + 0.16, head - 0.17, -depth * 0.5 - 0.16), at(m + 0.16, head - 0.17, -depth * 0.5 + 0.16), at(m - 0.16, head - 0.17, -depth * 0.5 + 0.16), 0xffdba0)
  }
}
const grow = (v: V, c: V, k: number): V => [c[0] + (v[0] - c[0]) * k, c[1] + (v[1] - c[1]) * k, c[2] + (v[2] - c[2]) * k]

function museum(s: Stage) {
  const { b, g } = s,
    ring = outline(b),
    walls = museumWall(b),
    core = museumCore(b),
    open = arcades(b),
    michener = b.id === blanton.michener,
    { head, eave } = blanton
  walls.forEach((_, i) => {
    const f = edgeFace(g, walls, i),
      L = f.length,
      n = Math.round(L / bay),
      w = L / n,
      [lo] = slope(s, f)
    if (open[i]) arcade(s, f, blanton.walk, footing(s, f, f.m))
    else {
      skin(f, 'stone', lime, 0, L, lo - 0.6, head)
      for (let k = 0; k < n; k++) {
        if (k % 2) continue
        const m = (k + 0.5) * w
        pane(f, dusk, m - 1.1, m + 1.1, head - 4.4, head - 0.9, 0.03, 2, 0, 4600 + k)
        if (s.near) reveal(f, 0xc9b999, m - 1.1, m + 1.1, head - 4.4, head - 0.9, 0.03, 0.12)
      }
    }
    skin(f, 'stone', lime, 0, L, head, eave - 0.2)
    if (s.near) ledge(f, 0xd3c4a5, 0, L, head - 0.16, head + 0.2, 0.18)
    for (let k = 0; k <= n; k++) {
      const c = Math.min(L - 0.45, Math.max(0.45, k * w))
      if (michener ? k % 2 === 0 : true) post(f, 'stone', 0xd9ceb7, c - 0.42, c + 0.42, head + 0.2, eave - 0.2, 0.2)
    }
    if (michener) {
      // Square panels of cut stone, scored with a loose web of straight lines.
      for (let k = 0; k + 1 < n; k += 2) {
        const l = k * w + 0.95,
          r = (k + 2) * w - 0.95,
          y = head + 1.1,
          Y = eave - 1.4
        f.plate(0xcfbb98, (l + r) / 2, (y + Y) / 2, 0.05, r - l, Y - y)
        if (!s.near) continue
        for (const [t, u, v, x] of [[0, 0.32, 1, 0.71], [0, 0.88, 0.62, 0], [0.24, 1, 1, 0.12], [0.1, 0, 0.55, 1], [0.48, 0, 0.86, 1]]) scratch(f, l + (r - l) * t, y + (Y - y) * u, l + (r - l) * v, y + (Y - y) * x, 0.055, 0x7d6b52)
        for (const [a, c, d, e] of [[l, y, r, y], [l, Y, r, Y], [l, y, l, Y], [r, y, r, Y]]) scratch(f, a, c, d, e, 0.06, 0x8b7657)
      }
    } else {
      for (let k = 0; k < n; k++)
        for (const [u, h] of [[head + 1, 1.2], [head + 3.2, 1.5], [head + 5.5, 1.25]]) {
          const m = (k + 0.5) * w
          pane(f, dusk, m - 0.85, m + 0.85, u, u + h, s.near ? -0.02 : 0.03, 2, 1, 4600 + k)
          if (s.near) {
            reveal(f, 0xc9b999, m - 0.85, m + 0.85, u, u + h, 0.02, 0.16)
            ledge(f, 0xd3c4a5, m - 1, m + 1, u - 0.14, u, 0.24)
          }
        }
    }
    if (open[i] && L > 40) picture(f, L * (michener ? 0.3 : 0.62))
    // The deep roof: dark boards on steel brackets.
    const out = blanton.overhang
    g.quad(f.at(-out, eave - 0.35, out), f.at(L + out, eave - 0.35, out), f.at(L + out, eave - 0.75, 0), f.at(-out, eave - 0.75, 0), timber)
    f.g.quad(f.at(-out, eave - 0.35, out), f.at(L + out, eave - 0.35, out), f.at(L + out, eave + 0.02, out), f.at(-out, eave + 0.02, out), 0x2c2f30)
    if (s.near)
      for (let k = 0; k <= n * 2; k++) {
        const c = (k * w) / 2
        for (const p of [-0.09, 0.09]) g.quad(f.at(c + p, eave - 1.35, 0.02), f.at(c + p, eave - 0.52, out - 0.1), f.at(c + p, eave - 0.36, out - 0.1), f.at(c + p, eave - 0.7, 0.02), 0x2b2e30)
        g.quad(f.at(c - 0.09, eave - 1.35, 0.02), f.at(c + 0.09, eave - 1.35, 0.02), f.at(c + 0.09, eave - 0.52, out - 0.1), f.at(c - 0.09, eave - 0.52, out - 0.1), 0x232628)
      }
  })
  // The core stands behind the arcade.
  core.forEach((_, i) => {
    if (!open[i]) return
    const f = edgeFace(g, core, i),
      [lo] = slope(s, f)
    skin(f, 'stone', 0xd2c4a8, 0, f.length, lo - 0.6, head)
  })
  for (const [x, z] of museumColumns(b)) {
    const y = s.ground(x, z)
    g.cyl(0xe0d3b9, x, (y + blanton.spring) / 2 - 0.2, z, 0.56, blanton.spring - y + 0.4, 0, 0, s.near ? 14 : 7)
    if (s.near) g.box(0xd8caad, x, blanton.spring - 0.12, z, 1.3, 0.26, 1.3, 0.09)
  }
  hip(s, ring, eave, michener ? 51.2 : 52.2)
  if (michener) {
    if (s.near) museumPlaza(g, s.ground)
    for (const [i, [x, z, h, r]] of petals.entries()) petal(s, x, z, h, r, i)
  }
}
function scratch(f: Face, t: number, h: number, T: number, H: number, d: number, c: number) {
  const l = Math.hypot(T - t, H - h) || 1,
    u = ((H - h) / l) * 0.035,
    v = ((T - t) / l) * 0.035
  f.g.quad(f.at(t + u, h - v, d + 0.012), f.at(T + u, H - v, d + 0.012), f.at(T - u, H + v, d + 0.012), f.at(t - u, h + v, d + 0.012), c)
}
/** The yellow framed window added in the 2023 works, rounded at its foot. */
function picture(f: Face, m: number) {
  const { g, at } = f,
    half = 2.35,
    y = blanton.head + 0.4,
    Y = blanton.eave - 1.1,
    r = 1.7,
    d = 0.95,
    yellow = 0xd9c217
  const path: [number, number][] = [[m - half, Y]]
  for (let i = 0; i <= 5; i++) path.push([m - half + r - r * Math.cos((i * Math.PI) / 10), y + r - r * Math.sin((i * Math.PI) / 10)])
  for (let i = 0; i <= 5; i++) path.push([m + half - r + r * Math.sin((i * Math.PI) / 10), y + r - r * Math.cos((i * Math.PI) / 10)])
  path.push([m + half, Y])
  const c: [number, number] = [m, (y + Y) / 2]
  for (let i = 0; i < path.length; i++) {
    const a = path[i],
      b = path[(i + 1) % path.length]
    g.quad(at(...a, 0), at(...b, 0), at(...b, d), at(...a, d), yellow)
    const q = ([t, h]: [number, number]): [number, number] => [c[0] + (t - c[0]) * 0.86, c[1] + (h - c[1]) * 0.92]
    g.quad(at(...a, d), at(...b, d), at(...q(b), d), at(...q(a), d), yellow)
    const k = g.pos.length / 3
    for (const v of [at(...c, d - 0.12), at(...q(a), d - 0.12), at(...q(b), d - 0.12)]) g.vertex(...v, 0x4b5b50)
    g.idx.push(k, k + 1, k + 2)
  }
}
/** A tiled hip roof over any four-sided plan, its ridge along the long axis. */
function hip(s: Stage, p: Point[], eave: number, ridge: number) {
  const { g } = s,
    half = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    len = (i: number) => Math.hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1])
  const q = len(0) + len(2) > len(1) + len(3) ? p : [p[1], p[2], p[3], p[0]]
  // q[0]-q[1] and q[2]-q[3] are the long eaves.
  const A = half(q[3], q[0]),
    B = half(q[1], q[2]),
    w = Math.min(Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]), Math.hypot(q[1][0] - q[2][0], q[1][1] - q[2][1])) / 2,
    l = Math.hypot(B[0] - A[0], B[1] - A[1]),
    k = Math.min(0.46, w / l)
  const at = (t: number): V => [A[0] + (B[0] - A[0]) * t, ridge, A[1] + (B[1] - A[1]) * t],
    e = ([x, z]: Point): V => [x, eave, z]
  const face = (vs: V[], c: number) => {
    const [o, m] = vs,
      L = Math.hypot(m[0] - o[0], m[2] - o[2]),
      ux = (m[0] - o[0]) / L,
      uz = (m[2] - o[2]) / L,
      i = g.pos.length / 3
    for (const v of vs) g.vertex(...v, c, 6600 + ((v[0] - o[0]) * ux + (v[2] - o[2]) * uz) / 0.25, (v[1] - eave) / 0.17 * 1.8)
    for (let j = 2; j < vs.length; j++) g.idx.push(i, i + j - 1, i + j)
  }
  const clay = 0x8c5a46
  face([e(q[0]), e(q[1]), at(1 - k), at(k)], clay)
  face([e(q[2]), e(q[3]), at(k), at(1 - k)], tint(clay, 0.92))
  face([e(q[1]), e(q[2]), at(1 - k)], tint(clay, 0.96))
  face([e(q[3]), e(q[0]), at(k)], tint(clay, 0.9))
}
/** A flared shell on a slim stem, pierced with small round openings. */
function petal(s: Stage, x: number, z: number, h: number, r: number, i: number) {
  const { g } = s,
    y = s.ground(x, z),
    n = s.near ? 28 : 12,
    m = s.near ? 10 : 5,
    cream = 0xd6ccb4
  const R = (t: number) => 0.34 + (r - 0.34) * Math.pow(t, 3.1),
    H = (t: number) => y + h * (0.42 + 0.58 * Math.sin((t * Math.PI) / 2)) - (t > 0.86 ? (t - 0.86) * 1.4 : 0),
    lobe = (a: number) => 1 + 0.1 * Math.cos(3 * a + i * 1.7) + 0.05 * Math.sin(2 * a + i)
  const p = (t: number, a: number): V => [x + R(t) * (1 + (lobe(a) - 1) * t) * Math.cos(a), H(t), z + R(t) * (1 + (lobe(a) - 1) * t) * Math.sin(a)]
  g.cyl(cream, x, y + h * 0.21, z, 0.34, h * 0.42 + 0.4, 0, 0, s.near ? 14 : 7)
  const base = g.pos.length / 3
  for (let j = 0; j <= m; j++)
    for (let k = 0; k <= n; k++) g.vertex(...p(j / m, (k * 2 * Math.PI) / n), tint(cream, 0.86 + 0.14 * (j / m)))
  for (let j = 0; j < m; j++)
    for (let k = 0; k < n; k++) {
      const a = base + j * (n + 1) + k
      g.idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1)
    }
  if (!s.near) return
  // Openings show the bright sky from below and shade from above.
  const holes = 260
  for (let k = 0; k < holes; k++) {
    const t = 0.55 + 0.43 * Math.sqrt((k + 0.5) / holes),
      a = k * 2.39996,
      v = p(t, a),
      e = p(Math.min(1, t + 0.02), a),
      w = 0.045 + 0.035 * ((k * 7) % 5) / 4
    const dx = e[0] - v[0],
      dy = e[1] - v[1],
      dz = e[2] - v[2],
      l = Math.hypot(dx, dy, dz) || 1,
      U: V = [(dx / l) * w, (dy / l) * w, (dz / l) * w],
      W: V = [-Math.sin(a) * w, 0, Math.cos(a) * w]
    const c = (u: number, q: number): V => [v[0] + U[0] * u + W[0] * q, v[1] - 0.03 + U[1] * u + W[1] * q, v[2] + U[2] * u + W[2] * q]
    g.quad(c(-1, 0), c(0, 1), c(1, 0), c(0, -1), 0xf6fbff)
  }
}

// --- "Austin", the stone chapel on the Blanton lawn ------------------------
function austinChapel(s: Stage) {
  const { g } = s,
    { x, z, turn, half, south, east, west, north, top } = chapel,
    y = Math.min(s.ground(x, z), s.ground(x, z + 12)) - 0.05,
    white = 0xb2b0a9
  const c = Math.cos(turn),
    n = Math.sin(turn)
  // a runs east and b south in the frame of the building.
  const q = (a: number, h: number, b: number): V => [x + a * c - b * n, y + h, z + a * n + b * c]
  const spring = top - half,
    steps = s.near ? 18 : 8
  const profile: [number, number][] = [[-half, 0]]
  for (let i = 0; i <= steps; i++) profile.push([-half * Math.cos((i * Math.PI) / steps), spring + half * Math.sin((i * Math.PI) / steps)])
  profile.push([half, 0])
  // Vault arms: each runs from the crossing to its own end wall.
  const arm = (map: (t: number, h: number, l: number) => V, from: number, to: number) => {
    const cuts = s.near ? Math.round((to - from) / 1.5) : 1
    for (let i = 0; i + 1 < profile.length; i++)
      for (let k = 0; k < cuts; k++) {
        const a = from + ((to - from) * k) / cuts,
          b = from + ((to - from) * (k + 1)) / cuts,
          shade = 0.965 + (((i * 7 + k * 5) % 6) / 6) * 0.05
        const v = [map(...profile[i], a), map(...profile[i + 1], a), map(...profile[i + 1], b), map(...profile[i], b)]
        const j = g.pos.length / 3
        v.forEach((w) => g.vertex(...w, tint(white, shade)))
        g.idx.push(j, j + 1, j + 2, j, j + 2, j + 3)
      }
  }
  const S = (t: number, h: number, l: number) => q(t, h, l),
    E = (t: number, h: number, l: number) => q(l, h, t)
  arm(S, -north + half, south)
  arm(E, -west, east)
  // The round north end carries the vault down in a quarter sphere.
  const turns = s.near ? 16 : 8
  for (let i = 0; i < turns; i++) {
    const a = Math.PI + (i * Math.PI) / turns,
      b = Math.PI + ((i + 1) * Math.PI) / turns,
      o = -north + half
    const rim = (t: number, e: number): V => q(half * Math.cos(t) * Math.cos(e), spring + half * Math.sin(e), o + half * Math.sin(t) * Math.cos(e))
    g.quad(q(half * Math.cos(a), 0, o + half * Math.sin(a)), q(half * Math.cos(b), 0, o + half * Math.sin(b)), rim(b, 0), rim(a, 0), white)
    for (let j = 0; j < 6; j++) g.quad(rim(a, (j * Math.PI) / 12), rim(b, (j * Math.PI) / 12), rim(b, ((j + 1) * Math.PI) / 12), rim(a, ((j + 1) * Math.PI) / 12), white)
  }
  // End walls, as fans about the middle of each.
  const wall = (map: (t: number, h: number, l: number) => V, l: number) => {
    const i = g.pos.length / 3
    g.vertex(...map(0, spring * 0.7, l), white)
    profile.forEach((v) => g.vertex(...map(...v, l), white))
    for (let k = 1; k < profile.length; k++) g.idx.push(i, i + k, i + k + 1)
    g.idx.push(i, i + profile.length, i + 1)
  }
  wall(S, south)
  wall(E, east)
  wall(E, -west)
  // Coloured glass: a grid of nine over the door, squares in a ring to the
  // east and a sunburst to the west.
  const glow = [0x7d1f3d, 0xd98a1f, 0x3b2a72, 0x1f7a5c, 0x3aa0c4, 0xc23326, 0x2b4a9a, 0xd8b61e, 0x4b9a3a, 0xb0317e, 0xe06a24, 0x2f8f8a]
  const tile = (map: (t: number, h: number, l: number) => V, l: number, t: number, h: number, w: number, u: number, a: number, color: number) => {
    const co = Math.cos(a),
      si = Math.sin(a),
      v = (i: number, j: number, d: number) => map(t + i * co - j * si, h + i * si + j * co, l + d)
    const out = Math.sign(l)
    g.quad(v(-w, -u, out * 0.012), v(w, -u, out * 0.012), v(w, u, out * 0.012), v(-w, u, out * 0.012), 0x17191b)
    g.quad(v(-w * 0.86, -u * 0.86, out * 0.02), v(w * 0.86, -u * 0.86, out * 0.02), v(w * 0.86, u * 0.86, out * 0.02), v(-w * 0.86, u * 0.86, out * 0.02), tint(color, 0.42))
  }
  for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) tile(S, south, (k - 1) * 1.34, 4.1 + r * 1.28, 0.33, 0.33, 0, glow[r * 3 + k])
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6
    tile(E, east, 1.75 * Math.cos(a), 5.1 + 1.75 * Math.sin(a), 0.3, 0.3, a + 0.4, glow[k])
    tile(E, -west, 1.75 * Math.cos(a), 5.1 + 1.75 * Math.sin(a), 0.95, 0.11, a, glow[(k + 5) % 12])
  }
  g.quad(S(-1.05, 0, south + 0.015), S(1.05, 0, south + 0.015), S(1.05, 3.05, south + 0.015), S(-1.05, 3.05, south + 0.015), 0x3d2a20)
  if (s.near) {
    for (const t of [-1.05, 0, 1.05]) g.quad(S(t - 0.02, 0, south + 0.03), S(t + 0.02, 0, south + 0.03), S(t + 0.02, 3.05, south + 0.03), S(t - 0.02, 3.05, south + 0.03), 0x1c1512)
    // Forecourt of dark stone, bollards and a long bench.
    const [mx, , mz] = q(0, 0, south + 4),
      fy = s.ground(mx, mz) + 0.05
    g.box(0x8f8d87, mx, fy - 0.02, mz, 9.4, 0.2, 8, -turn)
    for (const [a, b] of [[-3.6, south + 1.4], [3.6, south + 1.4], [-3.6, south + 6.6], [3.6, south + 6.6]]) {
      const [u, , v] = q(a, 0, b)
      g.box(0x26292b, u, fy + 0.5, v, 0.16, 1, 0.16, -turn)
    }
    const [u, , v] = q(-5.4, 0, south + 4.2)
    g.box(0x3a2c25, u, s.ground(u, v) + 0.45, v, 0.7, 0.12, 3.6, -turn)
    g.box(0x26292b, u, s.ground(u, v) + 0.2, v, 0.5, 0.4, 2.9, -turn)
  }
}

/** Stair pavilions of the garage below the mall: glass under a thin roof. */
function portal(s: Stage) {
  const { g } = s,
    ring = outline(s.b),
    top = uptownPlates(s.b)[0][2]
  ring.forEach((_, i) => {
    const f = edgeFace(g, ring, i),
      L = f.length,
      [lo, hi] = slope(s, f)
    if (L < 0.2) return
    skin(f, 'stone', 0xb08d80, 0, L, lo - 0.5, hi + 0.45)
    pane(f, 0x4c6068, 0, L, hi + 0.45, top - 0.3, -0.05, Math.max(1, Math.round(L / 1.5)), 0, 4600)
    if (s.near) {
      const n = Math.max(1, Math.round(L / 1.5))
      for (let k = 0; k <= n; k++) f.box(0xc9cac6, (k * L) / n, (hi + top) / 2 + 0.1, 0.02, 0.07, top - hi - 0.4, 0.14)
      s.light.quad(f.at(L * 0.2, top - 0.34, -0.5), f.at(L * 0.8, top - 0.34, -0.5), f.at(L * 0.8, top - 0.34, -0.62), f.at(L * 0.2, top - 0.34, -0.62), 0xf3ecd9)
    }
    ledge(f, 0xd8d5cc, -0.9, L + 0.9, top - 0.3, top, 0.9, -0.2)
  })
  g.cap(ring, top, 0xc9c6bd)
  const f = edgeFace(g, ring, longest(ring))
  if (s.near && f.length > 3) entry(s, f, f.m, footing(s, f, f.m) + 0.08, Math.min(3.4, f.length * 0.6), 2.5, 0xd8d5cc)
}
/** The presidential library: blank travertine under one overhanging storey. */
function library(s: Stage) {
  const { g, near: close } = s,
    ring = outline(s.b),
    top = uptownPlates(s.b)[0][2],
    stone = 0xd9ceb6
  ring.forEach((_, i) => {
    const f = edgeFace(g, ring, i),
      L = f.length,
      [lo, hi] = slope(s, f),
      Y = top - 6.4
    if (L < 0.2) return
    // The end walls are blank; the long sides show a tall recess of glass.
    skin(f, 'stone', stone, 0, L, lo - 0.6, Y)
    if (L > 20) {
      pane(f, 0x2d3639, L * 0.12, L * 0.88, hi + 0.2, hi + 5, 0.02, Math.round(L / 2.2), 0, 4600)
      if (close) for (let t = L * 0.12; t <= L * 0.881; t += L * 0.0951) post(f, 'stone', stone, t - 0.5, t + 0.5, hi - 0.4, hi + 5, 0.5)
      ledge(f, 0xe2d8c2, L * 0.1, L * 0.9, hi + 5, hi + 5.9, 0.6)
    }
    pane(f, 0x2d3639, 0, L, Y, Y + 3.2, -2.4, Math.round(L / 1.9), 0, 4600)
    g.quad(f.at(0, Y, 0), f.at(L, Y, 0), f.at(L, Y, -2.4), f.at(0, Y, -2.4), 0xcabfa8)
    g.quad(f.at(-1.6, Y + 3.2, 1.6), f.at(L + 1.6, Y + 3.2, 1.6), f.at(L, Y + 3.2, -2.4), f.at(0, Y + 3.2, -2.4), 0x9b8f7a)
    g.quad(f.at(-1.6, Y + 3.2, 1.6), f.at(L + 1.6, Y + 3.2, 1.6), f.at(L + 1.6, top + 0.9, 1.6), f.at(-1.6, top + 0.9, 1.6), stone)
    g.quad(f.at(-1.6, top + 0.9, 1.6), f.at(L + 1.6, top + 0.9, 1.6), f.at(L, top + 0.9, -0.8), f.at(0, top + 0.9, -0.8), stone)
    g.quad(f.at(0, top, -0.8), f.at(L, top, -0.8), f.at(L, top + 0.9, -0.8), f.at(0, top + 0.9, -0.8), stone)
    if (close) for (let t = 1.2; t < L; t += 3.4) g.quad(f.at(t, Y + 3.16, 1.5), f.at(t + 0.35, Y + 3.16, 1.5), f.at(t + 0.35, Y + 3.16, -2.3), f.at(t, Y + 3.16, -2.3), 0x6f6555)
  })
  g.cap(ring, top, 0xb7ad9b)
}

export const mall: Record<string, Model> = {
  '502010': { exterior: austin },
  '567901': { exterior: travis },
  [jordan.id]: { exterior: glassHouse(jordanParts, [jordan.low, jordan.high], 0x5b7f93, jordan.low) },
  [bush.id]: { exterior: glassHouse(bushParts, [bush.high, bush.low], 0x64828f, bush.low) },
  [blanton.smith]: { exterior: museum },
  [blanton.michener]: { exterior: museum },
  [chapel.id]: { exterior: austinChapel },
  '590259': { exterior: library },
  ...Object.fromEntries(portals.map((id) => [id, { exterior: portal }])),
}
