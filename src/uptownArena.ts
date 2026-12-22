import type { V } from './mesh'
import type { Point } from './world'
import type { Model } from './uptownModels'
import { wall } from './frontage'
import { lettering } from './rioLetters'
import { arena, bowl, outline, ribs, section, shrink, southEnd } from './uptownSites'
import { edgeFace, flatRoof, ledge, openings, pane, post, skin, slope, tint, type Look, type Stage } from './uptownKit'

const buff = 0xaf9270,
  lime = 0xcfc4ac,
  seat = 0xb9bcbc,
  orange = 0xa06038,
  shade = 0x1b1e20

/** Royal-Memorial Stadium: brick concourses outside, terraces inside. */
function stadium(s: Stage) {
  const { g, b, near } = s,
    all = ribs(),
    cut = all.map(section)
  const at = (k: number, d: number, y: number): V => [all[k].x + all[k].dx * d, y, all[k].z + all[k].dz * d]
  const strip = (d: (k: number) => number, y: (k: number) => number, D: (k: number) => number, Y: (k: number) => number, c: (k: number) => number) => {
    for (let k = 0; k + 1 < all.length; k++) g.quad(at(k, d(k), y(k)), at(k + 1, d(k + 1), y(k + 1)), at(k + 1, D(k + 1), Y(k + 1)), at(k, D(k), Y(k)), c(k))
  }
  const mix = (a: number, b: number, t: number) => a + (b - a) * t
  // Field wall, lower terrace, suite level, upper deck.
  strip(() => 0, () => 29.8, () => 0, (k) => cut[k].foot, () => orange)
  const rows = near ? 34 : 7
  for (let r = 0; r < rows; r++) {
    const t = r / rows,
      T = (r + 1) / rows,
      aisle = Math.floor(t * 34) === 17
    const d = (k: number) => cut[k].step * t,
      D = (k: number) => cut[k].step * T,
      y = (k: number) => mix(cut[k].foot, cut[k].low, t),
      Y = (k: number) => mix(cut[k].foot, cut[k].low, T)
    const c = (k: number) => (aisle ? 0x9a978f : t < 0.3 && (k * 3) % 8 < 3 ? orange : seat)
    if (!near) strip(d, y, D, Y, c)
    else {
      strip(d, y, d, Y, (k) => tint(c(k), 0.72))
      strip(d, Y, D, Y, c)
    }
  }
  const glassY = (k: number) => cut[k].low + 2.2
  strip((k) => cut[k].step, (k) => cut[k].low, (k) => cut[k].step, glassY, () => lime)
  strip((k) => cut[k].step + 1.2, glassY, (k) => cut[k].step + 1.2, (k) => cut[k].front - 2, () => 0x2b3940)
  strip((k) => cut[k].step - 1, (k) => cut[k].front - 2, (k) => cut[k].step - 1, (k) => cut[k].front, () => lime)
  strip((k) => cut[k].step - 1, (k) => cut[k].front - 2, (k) => cut[k].step + 1.2, (k) => cut[k].front - 2, () => 0x6f6a60)
  const upper = near ? 20 : 4
  for (let r = 0; r < upper; r++) {
    const t = r / upper,
      T = (r + 1) / upper
    const d = (k: number) => mix(cut[k].step - 1, cut[k].rim, t),
      D = (k: number) => mix(cut[k].step - 1, cut[k].rim, T),
      y = (k: number) => mix(cut[k].front, cut[k].top, t),
      Y = (k: number) => mix(cut[k].front, cut[k].top, T)
    if (!near) strip(d, y, D, Y, () => seat)
    else {
      strip(d, y, d, Y, () => tint(seat, 0.72))
      strip(d, Y, D, Y, (k) => ((k * 5 + 2) % 9 < 2 ? 0x8f9292 : seat))
    }
  }
  // Behind the upper deck: a parapet, then raking concrete down to the terrace.
  strip((k) => cut[k].rim, (k) => cut[k].top, (k) => cut[k].rim + 0.1, (k) => cut[k].top + 1.3, () => lime)
  strip((k) => cut[k].rim + 0.1, (k) => cut[k].top + 1.3, (k) => cut[k].rim + 0.6, (k) => cut[k].top - 1.6, () => 0xcfc4ae)
  strip((k) => cut[k].rim + 0.6, (k) => cut[k].top - 1.6, (k) => mix(cut[k].step, cut[k].rim, 0.45), () => bowl.terrace, () => 0xa49b8b)
  if (near)
    for (let k = 0; k < all.length; k++) {
      if (!all[k].deck) continue
      const p = at(k, cut[k].rim + 0.4, cut[k].top - 1.7),
        q = at(k, cut[k].rim - 7, bowl.terrace)
      g.box(0xbdb29e, (p[0] + q[0]) / 2 + all[k].dx * 3.4, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + all[k].dz * 3.4, 0.7, p[1] - q[1], 0.7, 0)
    }
  // Two raking ends, closed down to the ground.
  for (const [k, sign] of [[0, 1], [all.length - 1, -1]]) {
    const c = cut[k],
      path: [number, number][] = [[0, 29], [0, c.foot], [c.step, c.low], [c.step, c.front], [c.rim, c.top], [c.rim, bowl.terrace], [c.rim + 4, bowl.terrace], [c.rim + 4, 24]]
    const i = g.pos.length / 3
    g.vertex(...at(k, c.step + 6, 29), lime)
    for (const [d, y] of path) g.vertex(...at(k, d, y), lime)
    for (let j = 1; j < path.length; j++) g.idx.push(i, i + j, i + j + 1)
    void sign
  }
  // Concourse roof between the outline and the deck.
  const ring = b.p,
    outer = [...ring.slice(72), ...ring.slice(0, 53)]
  const rim = all.map((_, k): Point => {
    const [x, , z] = at(k, cut[k].step + 6, 0)
    return [x, z]
  })
  g.cap([...outer, ...rim], bowl.terrace, 0xa39c8f)
  // Brick and limestone bays with open concourses behind.
  const edges = outline(b),
    skip = new Set(ring.slice(55, 72).map((q) => q.join()))
  for (let i = 0; i < edges.length; i++) {
    const p = edges[i],
      q = edges[(i + 1) % edges.length]
    if (skip.has(p.join()) || skip.has(q.join())) continue
    const f = edgeFace(g, edges, i),
      L = f.length,
      [lo, hi] = slope(s, f),
      top = bowl.terrace + 1.2
    if (L < 3.4) {
      skin(f, 'brick', buff, 0, L, lo - 0.6, 57)
      skin(f, 'stone', lime, 0, L, 57, top)
      if (near && L > 1.6) for (let y = hi + 6; y < 55; y += 5.4) pane(f, 0x33434a, L * 0.22, L * 0.78, y, y + 3.4, 0.03, 2, 1, 4600)
      continue
    }
    const n = Math.max(1, Math.round(L / 7.4)),
      w = L / n,
      floors = [hi, hi + 6.6, hi + 13.4, hi + 20.2, 57]
    skin(f, 'stone', lime, 0, L, lo - 0.6, hi + 1.1)
    skin(f, 'stone', lime, 0, L, 57, top)
    if (near) {
      ledge(f, 0xeadfc8, 0, L, 56.8, 57.3, 0.3)
      ledge(f, 0xeadfc8, 0, L, top - 0.3, top, 0.2)
    }
    for (let r = 0; r + 1 < floors.length; r++) {
      const y = floors[r],
        Y = floors[r + 1]
      if (Y - y < 2) continue
      const head = Y - 1.5
      skin(f, r % 2 ? 'brick' : 'stone', r % 2 ? buff : lime, 0, L, head, Y)
      f.g.quad(f.at(0, y, near ? -2.6 : -0.02), f.at(L, y, near ? -2.6 : -0.02), f.at(L, head, near ? -2.6 : -0.02), f.at(0, head, near ? -2.6 : -0.02), shade)
      if (near) {
        f.g.quad(f.at(0, head, 0), f.at(L, head, 0), f.at(L, head, -2.6), f.at(0, head, -2.6), 0x5f5a51)
        skin(f, 'brick', buff, 0, L, y, y + 1.15)
        f.g.quad(f.at(0, y + 1.15, 0), f.at(L, y + 1.15, 0), f.at(L, y + 1.15, -0.4), f.at(0, y + 1.15, -0.4), lime)
      }
      for (let k = 0; k < n; k++) {
        const m = (k + 0.5) * w
        // Every third bay is closed with brick and paired windows.
        if ((k + r + i) % 3 === 0) {
          skin(f, 'brick', buff, m - w / 2, m + w / 2, y, head, -0.12)
          pane(f, 0x3a4a52, m - w * 0.3, m + w * 0.3, y + 1.5, head - 0.7, -0.1, 4, r, 4600 + k)
        } else if (near && r) s.light.quad(f.at(m - 0.6, head - 0.06, -1.2), f.at(m + 0.6, head - 0.06, -1.2), f.at(m + 0.6, head - 0.06, -1.5), f.at(m - 0.6, head - 0.06, -1.5), 0xffe2ae)
      }
    }
    for (let k = 0; k <= n; k++) {
      const c = Math.min(L - 0.75, Math.max(0.75, k * w))
      if (near) post(f, 'brick', buff, c - 0.75, c + 0.75, hi, 57, 0.35, -0.2)
      else skin(f, 'brick', buff, c - 0.75, c + 0.75, hi, 57, 0.05)
    }
  }
  // Glass lanterns on the round stair towers.
  for (const [x, z, r] of [[623, -1113, 7.2], [810, -1126, 7], [812, -885, 6.8], [656, -1139, 6.6], [836, -1096, 6.4]]) {
    const n = near ? 20 : 10
    const drum = (R: number, y: number, Y: number, c: number, glass = false) => {
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n,
          e = ((i + 1) * 2 * Math.PI) / n
        g.quad([x + R * Math.cos(e), y, z + R * Math.sin(e)], [x + R * Math.cos(a), y, z + R * Math.sin(a)], [x + R * Math.cos(a), Y, z + R * Math.sin(a)], [x + R * Math.cos(e), Y, z + R * Math.sin(e)], c)
        void glass
      }
    }
    const disc = (R: number, y: number, c: number) => g.cap(Array.from({ length: n }, (_, i): Point => [x + R * Math.cos((i * 2 * Math.PI) / n), z + R * Math.sin((i * 2 * Math.PI) / n)]), y, c)
    drum(r, bowl.terrace, bowl.terrace + 1.4, lime)
    drum(r - 0.9, bowl.terrace + 1.4, 67.2, 0x3f535c)
    if (near)
      for (let i = 0; i < n; i++) {
        const a = (i * 2 * Math.PI) / n
        g.box(lime, x + (r - 0.8) * Math.cos(a), 64.9, z + (r - 0.8) * Math.sin(a), 0.22, 4.8, 0.22, -a)
      }
    disc(r + 0.9, 67.2, tint(lime, 0.7))
    drum(r + 0.9, 67.2, 68.1, lime)
    disc(r + 0.9, 68.1, 0xc9beaa)
  }
  // Floodlights: a long bank over the west deck and four masts to the east.
  const lamp = (k: number, d: number, y: number, w: number, bars: number) => {
    const [x, , z] = at(k, d, 0),
      turn = Math.atan2(all[k].dx, all[k].dz)
    for (let r = 0; r < bars; r++) {
      g.box(0xd8d8d2, x, y + r * 1.1, z, w, 0.8, 0.45, turn)
      s.light.box(0xf6f2e4, x - all[k].dx * 0.26, y + r * 1.1, z - all[k].dz * 0.26, w * 0.96, 0.6, 0.06, turn)
    }
  }
  for (let k = 2; k <= 9; k++) {
    const c = cut[k]
    lamp(k, c.rim + 1, 95.2, 11.8, 3)
    const [x, , z] = at(k, c.rim + 1, 0)
    g.box(0xc9c5bb, x, 87, z, 0.7, 17, 0.7, 0)
  }
  for (const k of [all.length - 10, all.length - 8, all.length - 5, all.length - 3]) {
    const [x, , z] = at(k, cut[k].rim + 1.2, 0)
    g.cyl(0xb9b9b4, x, 82, z, 0.32, 30, 0, 0, 8)
    lamp(k, cut[k].rim + 1.2, 95.4, 6, 3)
  }
  field(s)
}
function field(s: Stage) {
  const { g } = s,
    t = -0.0868,
    x = 718.4,
    z = -990,
    y = Math.max(...[-50, 0, 50].map((k) => s.ground(x - k * Math.sin(-t) , z + k))) + 0.14
  const p = (a: number, b: number, h = 0): V => [x + a * Math.cos(t) - b * Math.sin(t) * -1 * -1, y + h, z + a * Math.sin(t) + b * Math.cos(t)]
  const rect = (a: number, b: number, A: number, B: number, c: number, h: number) => g.quad(p(a, b, h), p(A, b, h), p(A, B, h), p(a, B, h), c)
  rect(-34, -64, 34, 64, 0x47743a, 0)
  const yard = 0.9144
  for (let k = 0; k < 10; k++) rect(-24.4, (-50 + k * 10) * yard, 24.4, (-40 + k * 10) * yard, k % 2 ? 0x3f7a35 : 0x4a8a3e, 0.02)
  for (const q of [-1, 1]) rect(-24.4, q > 0 ? 50 * yard : -60 * yard, 24.4, q > 0 ? 60 * yard : -50 * yard, 0xa8531f, 0.02)
  for (let k = -10; k <= 10; k++) rect(-24.4, k * 5 * yard - 0.07, 24.4, k * 5 * yard + 0.07, 0xe9ece4, 0.04)
  for (const q of [-1, 1]) {
    rect(q * 24.4, -60 * yard, q * 26.2, 60 * yard, 0xe9ece4, 0.04)
    rect(-26.2, q * 60 * yard, 26.2, q * 61.9 * yard, 0xe9ece4, 0.04)
    // Goal posts.
    const [a, h, b] = p(0, q * 61 * yard)
    g.cyl(0xd9cc3a, a, h + 1.5, b, 0.09, 3, 0, 0, 7)
    const m = p(0, q * 60 * yard)
    g.box(0xd9cc3a, m[0], h + 3.05, m[2], 5.7, 0.12, 0.12, -t)
    for (const e of [-2.82, 2.82]) {
      const v = p(e, q * 60 * yard)
      g.cyl(0xd9cc3a, v[0], h + 7.6, v[2], 0.06, 9.1, 0, 0, 6)
    }
  }
}

/** Moody Center: one oval roof tilted over a dark finned drum and a glass hall. */
function moody(s: Stage) {
  const { g, near } = s,
    ring = outline(s.b),
    drum = shrink(ring, arena.set)
  const xs = ring.map((p) => p[0]),
    west = Math.min(...xs),
    span = Math.max(...xs) - west
  // The high side looks west, over the entry plaza.
  const roof = ([x]: Point) => arena.low + (arena.high - arena.low) * Math.pow(1 - (x - west) / span, 1.35)
  for (let i = 0; i < drum.length; i++) {
    const f = edgeFace(g, drum, i),
      L = f.length
    if (L < 0.2) continue
    const [lo, hi] = slope(s, f),
      A = drum[i],
      B = drum[(i + 1) % drum.length],
      facing = (A[0] + B[0]) / 2 < west + span * 0.45
    const Y = Math.min(roof(A), roof(B)) - 0.6
    skin(f, 'concrete', 0x8e8a82, 0, L, lo - 0.6, hi + 0.3)
    const glass = facing ? hi + 9 : hi + 3.6
    if (facing) pane(f, 0x4a5c66, 0, L, hi + 0.3, Math.min(glass, Y), -0.3, Math.max(1, Math.round(L / 1.8)), 0, 4600)
    else skin(f, 'concrete', 0x6d6a65, 0, L, hi + 0.3, glass)
    f.g.quad(f.at(0, Math.min(glass, Y), 0), f.at(L, Math.min(glass, Y), 0), f.at(L, Y - 0.1, 0), f.at(0, Y - 0.1, 0), 0x43474a)
    if (near) {
      const n = Math.round(L / 0.85)
      for (let k = 0; k < n; k++) {
        const c = ((k + 0.5) * L) / n
        f.g.quad(f.at(c, glass, 0.02), f.at(c, glass, 0.42), f.at(c, Y - 0.1, 0.42), f.at(c, Y - 0.1, 0.02), k % 2 ? 0x565b5f : 0x4b5054)
      }
      if (facing)
        for (let c = 1.5; c < L; c += 7.2) post(f, 'plain', 0x3d4042, c - 0.25, c + 0.25, hi, glass, 0.3, -0.3)
      ledge(f, 0x3c4043, 0, L, glass - 0.25, glass + 0.25, 0.55)
      if (facing && L > 10) {
        s.light.quad(f.at(L * 0.2, glass - 0.4, 0.3), f.at(L * 0.8, glass - 0.4, 0.3), f.at(L * 0.8, glass - 0.4, 0.1), f.at(L * 0.2, glass - 0.4, 0.1), 0xffd9a0)
        for (let k = 0; k < 3; k++) f.plate(0x6e3c20, L * (0.3 + 0.2 * k), hi + 1.35, -0.2, 1.8, 2.5)
      }
    }
  }
  // Warm timber soffit, dark fascia and a pale membrane, as one leaning plate.
  const mid: Point = [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length]
  const n = ring.length
  const rings = [1, 0.82, 0.64, 0.4]
  const at = (i: number, k: number, d: number): V => {
    const p: Point = [mid[0] + (ring[i % n][0] - mid[0]) * k, mid[1] + (ring[i % n][1] - mid[1]) * k]
    return [p[0], roof(p) + d, p[1]]
  }
  for (let i = 0; i < n; i++) {
    g.quad(at(i, 1, -0.7), at(i + 1, 1, -0.7), at(i + 1, 1, 0.55), at(i, 1, 0.55), 0x2a2d30)
    for (let r = 0; r + 1 < rings.length; r++) g.quad(at(i, rings[r], -0.7), at(i + 1, rings[r], -0.7), at(i + 1, rings[r + 1], -0.95), at(i, rings[r + 1], -0.95), (i + r) % 2 ? 0x94785c : 0xa08264)
    for (let r = 0; r + 1 < rings.length; r++) g.quad(at(i, rings[r], 0.55), at(i + 1, rings[r], 0.55), at(i + 1, rings[r + 1], 0.9), at(i, rings[r + 1], 0.9), 0xc7c5bf)
    const k = g.pos.length / 3
    for (const v of [at(i, 0.4, 0.9), at(i + 1, 0.4, 0.9), [mid[0], roof(mid) + 1.1, mid[1]] as V]) g.vertex(...v, 0xc7c5bf)
    g.idx.push(k, k + 1, k + 2)
  }
}

/** The athletics block across the south end, with the video board on its roof. */
function south(s: Stage) {
  const { g, near } = s,
    ring = outline(s.b),
    { top } = southEnd
  const y = Math.max(...ring.map(([x, z]) => s.ground(x, z)))
  const look: Look = { clad: 'brick', paint: buff, trim: lime, pitch: 5.4, floor: 5.2, w: 0.72, h: 0.62, sill: 0.2, deep: 0.5, panes: 3, sills: false, bands: true, glass: 0x33444e, parapet: 1.2 }
  ring.forEach((_, i) => {
    const f = edgeFace(g, ring, i),
      L = f.length,
      [lo] = slope(s, f)
    skin(f, 'stone', lime, 0, L, lo - 0.6, y + 5)
    if (near && L > 6) for (let c = 3; c < L - 2; c += 5.4) pane(f, 0x33444e, c - 1.6, c + 1.6, y + 0.8, y + 4, 0.03, 3, 0, 4600)
    if (L < 4) skin(f, 'brick', buff, 0, L, y + 5, top + 1.2)
    else {
      openings({ ...s, close: near ? 200 : 0 }, f, look, y + 5, top - 0.8, (s.seed + i * 31) % 4000, 0.6)
      skin(f, 'stone', lime, 0, L, top - 0.8, top + 1.2)
    }
  })
  flatRoof(s, ring, top, look)
  // The board faces the field; its back carries a plain frame.
  const f = wall(g, [742, -918], [688, -922.2], 0),
    L = f.length,
    h = top + 3.5,
    H = h + 14
  g.quad(f.at(0, h, 0), f.at(L, h, 0), f.at(L, H, 0), f.at(0, H, 0), 0x17191b)
  f.plate(0x202a35, L / 2, (h + H) / 2, near ? -0.06 : 0.06, L - 2, H - h - 2)
  g.quad(f.at(0, h, 1.4), f.at(L, h, 1.4), f.at(L, H, 1.4), f.at(0, H, 1.4), 0x3a3d3f)
  for (const [a, b] of [[h, H]]) for (const t of [0, L]) g.quad(f.at(t, a, 0), f.at(t, a, 1.4), f.at(t, b, 1.4), f.at(t, b, 0), 0x3a3d3f)
  g.quad(f.at(0, H, 0), f.at(L, H, 0), f.at(L, H, 1.4), f.at(0, H, 1.4), orange)
  for (let t = 3; t < L; t += 8) f.box(0x6f7274, t, (top + h) / 2, 0.7, 0.7, h - top, 0.7)
  if (near) lettering(wall(g, [688, -922.2], [742, -918], 0), 'TEXAS', L / 2, H + 1.2, -1.4, 3, 0xe8e4da)
}

export const grounds: Record<string, Model> = {
  [bowl.id]: { exterior: stadium },
  [arena.id]: { exterior: moody },
  [southEnd.id]: { exterior: south },
}
