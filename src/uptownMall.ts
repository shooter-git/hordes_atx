import type { V } from './mesh'
import type { Building, Point } from './world'
import type { Face } from './frontage'
import type { Model } from './uptownModels'
import { uptownPlates } from './uptownPlan'
import { museum } from './blantonArt'
import { library, richardson } from './lbj'
import { bush, bushParts, chapel, jordan, jordanParts, outline, portals } from './uptownSites'
import { area, edgeFace, entry, facing, flatRoof, footing, ledge, longest, openings, pane, post, skin, slope, tint, type Look, type Stage } from './uptownKit'

const pink = 0xc4a48e,
  precast = 0xcfc4b6,
  dusk = 0x232a2e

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
export const mall: Record<string, Model> = {
  '502010': { exterior: austin },
  '567901': { exterior: travis },
  [jordan.id]: { exterior: glassHouse(jordanParts, [jordan.low, jordan.high], 0x5b7f93, jordan.low) },
  [bush.id]: { exterior: glassHouse(bushParts, [bush.high, bush.low], 0x64828f, bush.low) },
  '592266': { exterior: museum },
  '568540': { exterior: museum },
  [chapel.id]: { exterior: austinChapel },
  '590259': { exterior: library },
  '551631': { exterior: richardson },
  ...Object.fromEntries(portals.map((id) => [id, { exterior: portal }])),
}
