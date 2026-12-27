import type { Face } from './frontage'
import type { Model } from './uptownModels'
import { lettering } from './rioLetters'
import { fits, uptownPlates, wallTop, within } from './uptownPlan'
import { roofTone } from './roofTones'
import { flights } from './frontSteps'
import { edgeFace, facing, flatRoof, footing, ledge, pane, pitchedRoof, post, skin, slope, tint, type Look, type Stage } from './uptownKit'
import { around, block, climb, disc, dome, frame, gable, lines, punched, rect, row, timbers, type Hole, type Side } from './handFronts'

// Fronts drawn by hand: buildings that everyone in Austin would know and that
// had walls by guess. Shapes come from the aerial of January 2025 and the
// laser flight of 2017, walls from street photographs; docs/fronts.md lists
// each with its date and says what was inferred. Emblems are plain discs, and
// lettering is our own.

type Four = Parameters<Stage['g']['quad']> extends [infer A, infer B, infer C, infer D, ...unknown[]] ? [A, B, C, D] : never
/** Stacked flat levels as the row has them: each wall with its base, or null where it stands on the street. */
function masses(s: Stage, look: Look, draw: (f: Face, base: number | null, top: number, level: number) => void, parapet = 0.5, levels = 99) {
  const plates = uptownPlates(s.b)
  plates.forEach(([p, , top], i) => {
    if (i >= levels) return
    const q = facing(p)
    let base: number | null = null
    if (i) base = Math.max(...plates.slice(0, i).filter(([o, , h]) => h < top && q.some(([x, z]) => within(x, z, o))).map((o) => o[2]), plates[0][2])
    for (let k = 0; k < q.length; k++) {
      const f = edgeFace(s.g, q, k)
      if (f.length > 0.05) draw(f, base, top + parapet, i)
    }
    flatRoof(s, q, top, { ...look, parapet, roof: roofTone(s.b.id, i) ?? look.roof }, i > 0)
  })
}
/** The lowest ground along a wall, a little under the pavement. */
const foot = (s: Stage, f: Face) => slope(s, f)[0] - 0.5

// ---------------------------------------------------------------- theatre
const blue = 0x31499b,
  board = 0x8d877c
/** ZACH's Topfer Theatre: a stage tower of ribbed blue metal folded round a wall of board-marked concrete. */
function topfer(s: Stage) {
  const { g } = s,
    y = fits[s.b.id].y,
    f = frame(g, -1709, 1172, -1.1071)
  masses(s, { clad: 'plain', paint: blue, trim: 0x2a3f88, roof: 0xd6d5d0 }, (w, base, top) => {
    const lo = base ?? foot(s, w),
      [x, , z] = w.at(0, 0, 0),
      [X, , Z] = w.at(1, 0, 0)
    // Pale masonry below the blue on the side of the stage door.
    if (base === null && w.length > 3 && (z - Z) * Math.cos(-1.1071) + (X - x) * Math.sin(-1.1071) < -0.7) return skin(w, 'stone', 0xb3a593, 0, w.length, lo, top)
    skin(w, 'plain', blue, 0, w.length, lo, top)
    lines(s, w, 0x2b3c76, Math.max(lo, y + 0.5), top, 0.62)
  })
  // The concrete shows at the tower's north corner, above the blue ground storey.
  const lamar = f.wall(-13.5, 21.94, 16.65, 21.94),
    north = f.wall(16.65, 21.9, 16.65, 11.2)
  for (const [w, a, b] of [[lamar, 21.4, lamar.length], [north, 0, 9.1]] as [Face, number, number][]) {
    skin(w, 'concrete', board, a, b, y + 6.2, y + 20.4, 0.05)
    lines(s, w, 0x7d776d, y + 6.2, y + 20.4, 0.9, a, b)
  }
  // One upright strip of the same pale wall on the south side.
  const back = f.wall(-13.75, 10, -13.95, 21.9)
  back.plate(0xb9ac9a, 1.9, y + 14.9, 0.08, 1.3, 10.8)
  // Roof and fin run past the concrete as one folded sheet.
  const eave = [f.p(-13.5, 21.2), f.p(-13.5, 23.3), f.p(18.4, 23.3), f.p(18.4, 10.6), f.p(16, 10.6), f.p(16, 21.2)]
  for (let i = 0; i < 6; i++) {
    const w = edgeFace(g, facing(eave), i)
    skin(w, 'plain', blue, 0, w.length, y + 20.5, y + 21.6)
  }
  g.cap(facing(eave), y + 21.6, 0xd6d5d0)
  g.cap([...facing(eave)].reverse(), y + 20.5, 0x24387c)
  block(f, blue, 17.5, 10.95, y + 5.6, y + 20.5, 1.8, 0.5)
  block(f, blue, 1.5, 22.3, y + 6.2, y + 20.5, 13, 0.7)
  lines(s, f.wall(-5, 22.65, 8, 22.65), 0x2b3c76, y + 6.2, y + 20.5, 0.62)
  // A white band with this season's posters, and one long window.
  const low = f.wall(-22.6, 21.95, 16.6, 21.95)
  low.box(0xd4d4d0, 19, y + 2.4, 0.08, 25, 1.9, 0.16)
  for (const [t, w, c] of [[10.5, 2.2, 0x8f3b32], [15, 4.6, 0xc8a43a], [18.8, 2.2, 0x2f3437], [23, 3.4, 0x3f6f86], [28.6, 1.6, 0xb7523c]]) low.plate(c, t, y + 2.4, 0.18, w, 1.4)
  pane(low, 0x8fa6a8, 32.4, 38.4, y + 2.9, y + 3.8, 0.06, 5, 1, 4720)
  pane(low, 0x8fa6a8, 2.2, 6.4, y + 4.2, y + 6.2, 0.06, 3, 1, 4724)
  if (s.near) {
    lettering(north, 'ZACH', 4.6, y + 17.6, 0.16, 1.5, 0xe9e8e4, undefined, 0.6)
    lettering(north, 'TOPFER THEATRE', 4.6, y + 15.9, 0.16, 0.56, 0xe9e8e4, undefined, 0.5)
  }
  // The lobby looks north through upright channels of pale glass.
  const lobby = f.wall(21.3, -2.75, 21.3, -15.7),
    ground = footing(s, lobby, 6.5)
  pane(lobby, 0xa9c4c6, 0.5, lobby.length - 0.5, ground + 3.1, y + 8.6, 0.07, 13, 1, 4731)
  pane(lobby, 0x3f5358, 0.5, lobby.length - 0.5, ground + 0.1, ground + 2.8, 0.07, 7, 0, 4735)
  if (s.near) for (let t = 0.5; t < lobby.length; t += 0.6) lobby.plate(0xd3e0df, t, (ground + 3.1 + y + 8.6) / 2, 0.1, 0.05, y + 5.5 - ground)
  lobby.box(blue, lobby.length / 2, y + 9.6, 1.1, lobby.length + 1.4, 0.7, 2.2)
}

// ------------------------------------------------------------ land office
/** The General Land Office of 1857, now the Capitol's visitor center: a small castle of scored plaster. */
function landOffice(s: Stage) {
  const { g, near } = s,
    { y, r } = fits[s.b.id],
    wing = r![0],
    f = frame(g, 67.9, 226.4, 0.2896),
    paint = 0xe0dac8,
    line = 0xaea690,
    top = wing[5]
  const arched = (t: number, h: number, w: number, tall: number): Hole => ({ t, y: y + h, w, h: tall, head: 'round', deep: 0.3, bars: [2, 4], glass: 0x4c5a60, frame: 0xd9d5c8, trim: 0xbfb69f, band: 0.3 })
  around(f, [-9.7, -15.3, 9.7, 15.2], (w, side) => {
    const L = w.length,
      m = L / 2,
      holes: Hole[] =
        side === 's'
          ? [{ t: m, y: y + 0.1, w: 1.7, h: 3.1, head: 'round', solid: 0x47584c, deep: 0.4, trim: 0xbfb69f, band: 0.35 }, { ...arched(m, 4.3, 2.3, 2), bars: [3, 2] }, arched(m - 2.1, 8, 1.35, 3.3), arched(m + 2.1, 8, 1.35, 3.3), ...row(4, m - 4, m + 4, { y: y + 13, w: 0.3, h: 0.95, solid: 0x55534b })]
          : side === 'n'
            ? [{ t: m, y: y + 0.1, w: 1.8, h: 3.2, head: 'round', solid: 0x47584c, deep: 0.4, trim: 0xbfb69f, band: 0.35 }, arched(m - 5, 1.5, 1.35, 2.8), arched(m + 5, 1.5, 1.35, 2.8), ...row(3, m - 7, m + 7, { ...arched(0, 7, 1.35, 3.3) })]
            : [...row(6, 2.2, L - 2.2, { ...arched(0, 1.4, 1.35, 2.8) }), ...row(6, 2.2, L - 2.2, { ...arched(0, 7, 1.35, 3.3) })]
    skin(w, 'plain', 0xc9c2ae, 0, L, foot(s, w), y)
    punched(s, w, 'plain', paint, y, top, holes)
    if (!near) return
    for (const h of [5.6, 10.9]) if (side !== 's' || h > 6) ledge(w, line, 0, L, y + h, y + h + 0.22, 0.09)
    ledge(w, line, -0.2, L + 0.2, top - 0.5, top + 0.1, 0.28)
    // The plaster is scored to look like cut stone.
    for (let h = 0.55; h < top - y - 0.6; h += 0.55) for (const [a, b] of side === 's' ? [[0.1, 1.1], [1.6, m - 4.6], [m + 4.6, L - 1.6], [L - 1.1, L - 0.1]] : [[0.1, 1.5], [L - 1.5, L - 0.1]]) w.plate(line, (a + b) / 2, y + h, 0.02, b - a, 0.035)
    for (const t of [1.35, L - 1.35]) w.plate(0x8c877a, t, y + 7.2, 0.02, 0.22, 12)
  })
  g.cap(facing(rect(f, [-9.7, -15.3, 9.7, 15.2])), top - 0.05, 0x6d6a64)
  pitchedRoof(s, [...f.p(0, 0), 15, 9.4, 0.2896 + Math.PI / 2, top, wing[6], 0], { clad: 'plain', paint, trim: line, roof: roofTone(s.b.id, 1) ?? 0x4f5258, overhang: 0 })
  // Battlements run in from each corner turret along the two long sides.
  for (const u of [-9.35, 9.35])
    for (const e of [-1, 1]) {
      block(f, paint, u, e * 11, top, top + 1.5, 0.75, 8)
      if (near) for (let k = 0; k < 5; k++) block(f, paint, u, e * (7.6 + k * 1.6), top + 1.5, top + 2.1, 0.75, 0.9)
      block(f, paint, u, e * 14.55, top, top + 2.7, 1.5, 1.5)
      if (near) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) block(f, paint, u + a * 0.55, e * 14.55 + b * 0.55, top + 2.7, top + 3.5, 0.5, 0.5)
    }
  for (const v of [-6, 6]) block(f, 0x8d8a80, 0, v, wing[6] - 0.6, wing[6] + 1.1, 1.9, 0.7)
  climb(s, '484171', 0xcfc8b6)
}

// ------------------------------------------------------------ Brush Square
// Both houses as an open photograph of 12 December 2025 shows them, after their repairs.
/** Susanna Dickinson's house of 1869: white rubble stone under new cedar shingles, with a small green porch. */
function dickinson(s: Stage) {
  const { g, near } = s,
    { y, r } = fits[s.b.id],
    f = frame(g, 108.4, 995.4, 0.2965),
    white = 0xe6e2d8,
    stone = 0xcfc2a4,
    green = 0x76948f,
    navy = 0x474e5a,
    cream = 0xc9c4ae,
    cedar = 0xad7850,
    [main, back] = r!,
    floor = flights['549104'].top,
    sash: Omit<Hole, 't'> = { y: y + 1.05, w: 0.95, h: 1.9, bars: [3, 4], frame: 0x23282b, trim: cream, band: 0.08, glass: 0x2b363c }
  around(f, [-7.2, -5.1, 7.35, 5.35], (w, side) => {
    const L = w.length,
      door = L - 7.7,
      holes: Hole[] =
        side === 'n'
          ? [{ t: L - 1.6, ...sash }, { t: L - 4.3, ...sash }, { t: 1.7, ...sash }, { t: 4.3, ...sash }, { t: door, y: floor, w: 1.05, h: 2.15, solid: navy, deep: 0.12 }]
          : side === 'e' || side === 'w' ? [{ t: L / 2, ...sash, w: 0.9 }] : [{ t: 1.8, ...sash }, { t: 4.6, ...sash }]
    skin(w, 'stone', tint(white, 0.94), 0, L, foot(s, w), y + 0.35)
    punched(s, w, 'stone', side === 's' ? stone : white, y + 0.35, main[5], holes)
    if (near) w.plate(navy, L / 2, main[5] - 0.14, 0.06, L, 0.28)
    if (side !== 'n') return
    // Side lights over cream panels, and a row of small panes above the door.
    for (const k of [-1, 1]) {
      w.plate(cream, door + k * 0.8, floor + 1.15, 0.02, 0.46, 2.3)
      pane(w, 0x2b363c, door + k * 0.8 - 0.14, door + k * 0.8 + 0.14, floor + 0.85, floor + 2.05, 0.04, 1, 0, 4760)
    }
    w.plate(cream, door, floor + 2.48, 0.02, 2.06, 0.5)
    pane(w, 0x2b363c, door - 0.92, door + 0.92, floor + 2.35, floor + 2.65, 0.04, 5, 0, 4762)
  })
  g.cap(facing(rect(f, [-7.2, -5.1, 7.35, 5.35])), main[5] - 0.05, 0x8d8a84)
  const roof = { clad: 'plain' as const, trim: navy, roof: cedar, overhang: 0.35 }
  pitchedRoof(s, [...f.p(0.07, 0.12), 7.3, 5.25, 0.2965, main[5], main[6] + 0.4, 3], { ...roof, paint: white })
  // Courses of shingles on both slopes.
  if (near)
    for (const k of [-1, 1])
      for (let v = 0.5; v < 5.6; v += 0.5) {
        const at = (u: number, v: number): [number, number, number] => {
          const [x, z] = f.p(0.07 + u, 0.12 + k * v)
          return [x, main[6] + 0.42 - ((main[6] + 0.4 - main[5]) * v) / 5.25, z]
        }
        g.quad(at(k * -7.6, v + 0.06), at(k * 7.6, v + 0.06), at(k * 7.6, v), at(k * -7.6, v), tint(cedar, 0.68))
      }
  for (const u of [-6.6, 6.6]) block(f, 0xb0845c, u, 0.1, main[6] - 0.4, main[6] + 1.3, 0.6, 0.9)
  // The porch: two square posts, a deep beam and a pediment.
  climb(s, '549104', navy, 0xe4e2dc)
  const Y = floor + 2.75
  for (const u of [-1.05, 2.05]) {
    block(f, green, u, -6.85, floor, Y, 0.24, 0.24)
    if (near) for (const h of [0.12, 2.6]) block(f, green, u, -6.85, floor + h - 0.1, floor + h + 0.1, 0.34, 0.34)
  }
  block(f, green, 0.5, -6.05, Y, Y + 0.45, 3.5, 2)
  if (near) block(f, navy, 0.5, -6.1, Y + 0.45, Y + 0.6, 3.8, 2.2)
  pitchedRoof(s, [...f.p(0.5, -5.4), 1.75, 1.75, 0.2965 + Math.PI / 2, Y + 0.55, Y + 1.35, 3], { ...roof, paint: green, overhang: 0.18 })
  // The kitchen wing behind is bare limestone, joined on by a low link.
  around(f, [0.4, 5.35, 2.5, 11.1], (w) => skin(w, 'stone', stone, 0, w.length, foot(s, w), main[5] - 0.12), 'n')
  g.cap(facing(rect(f, [0.4, 5.35, 2.5, 11.1])), main[5] - 0.12, 0x8d8a84)
  around(f, [1.75, 6.9, 6.5, 15.1], (w, side) => {
    skin(w, 'stone', stone, 0, w.length, foot(s, w), y)
    punched(s, w, 'stone', stone, y, back[5], side === 'e' || side === 'w' ? row(2, 1.2, w.length - 1.2, { y: y + 1, w: 0.85, h: 1.35, bars: [2, 2], frame: 0x6f6a5c, trim: 0xb5a888, band: 0.08 }) : [])
  })
  pitchedRoof(s, [...f.p(4.1, 11), 4.1, 2.4, 0.2965 + Math.PI / 2, back[5], back[6] + 0.2, 3], { ...roof, paint: stone, overhang: 0.25 })
}
/** The cottage where the writer O. Henry lived: ochre boards, closed shutters, a gable to the street and a porch with a rail. */
function ohenry(s: Stage) {
  const { g, near } = s,
    { y, r } = fits[s.b.id],
    f = frame(g, 86, 1001, 0.3088),
    paint = 0xb8936a,
    trim = 0xc7a67c,
    casing = 0x3f423e,
    roof = 0x4d4a48,
    eave = r![0][5],
    floor = flights['568924'].top
  // Two sashes behind louvred shutters in one dark casing, or one alone.
  const shut = (t: number, leaves = 4): Hole => ({ t, y: floor + 0.55, w: leaves * 0.42, h: 2.05, solid: tint(paint, 0.93), deep: 0.05, bars: [leaves, 2], frame: tint(paint, 0.72), trim: casing, band: 0.13 })
  const boards = (w: Face, holes: Hole[]) => {
    skin(w, 'plain', tint(paint, 0.8), 0, w.length, foot(s, w), y + 0.3)
    punched(s, w, 'plain', paint, y + 0.3, eave, holes)
    if (!near) return
    // The shadow under each board, broken where a window is.
    for (let h = y + 0.5; h < eave - 0.1; h += 0.19) {
      let from = 0.14
      for (const o of [...holes].sort((p, q) => p.t - q.t)) {
        if (h < o.y - 0.2 || h > o.y + o.h + 0.2) continue
        w.plate(tint(paint, 0.72), (from + o.t - o.w / 2 - 0.14) / 2, h, 0.012, o.t - o.w / 2 - 0.14 - from, 0.025)
        from = o.t + o.w / 2 + 0.14
      }
      w.plate(tint(paint, 0.72), (from + w.length - 0.14) / 2, h, 0.012, w.length - 0.14 - from, 0.025)
    }
    for (const t of [0.07, w.length - 0.07]) w.plate(trim, t, (y + 0.3 + eave) / 2, 0.03, 0.14, eave - y - 0.3)
  }
  around(f, [0.9, -6.1, 5.25, 6.45], (w, side) => boards(w, side === 'n' ? [shut(w.length / 2)] : side === 'e' ? [shut(2.6), shut(6.4, 2), shut(10, 2)] : side === 's' ? [shut(w.length / 2, 2)] : []))
  around(f, [-5.7, -3.8, 0.9, 6.45], (w, side) => boards(w, side === 'n' ? [{ t: 1.15, y: floor, w: 0.95, h: 2.45, solid: 0x4a2f22, deep: 0.1, trim: casing, band: 0.12 }, shut(4.6)] : side === 'w' ? [shut(2, 2)] : [shut(2.2, 2)]), 'e')
  around(f, [-7, 0.4, -5.7, 6.45], (w) => boards(w, w.length > 3 ? [shut(w.length / 2)] : []), 'e')
  g.cap(facing(s.b.p), eave - 0.04, tint(roof, 0.85))
  for (const w of r!) pitchedRoof(s, w, { clad: 'plain', paint, trim, roof, overhang: 0.35 })
  block(f, 0x94654c, -4.2, 1.6, eave + 1, eave + 2.7, 0.6, 0.6)
  // The porch: turned posts under a low metal roof, brackets and a rail with cut-out boards.
  const { f: p, m } = climb(s, '568924', 0x565a5c),
    L = 2 * m,
    Y = floor + 2.65
  g.quad(p.at(-0.25, Y, 1.85), p.at(L, Y, 1.85), p.at(L, eave + 0.05, -0.1), p.at(-0.25, eave + 0.05, -0.1), 0x8f908c)
  g.quad(p.at(L, Y - 0.03, 1.85), p.at(-0.25, Y - 0.03, 1.85), p.at(-0.25, eave, -0.1), p.at(L, eave, -0.1), tint(trim, 0.7))
  p.box(trim, L / 2, Y - 0.1, 1.55, L, 0.2, 0.12)
  const posts = [0.1, 2.15, 4.3, L - 0.15]
  for (const t of posts) {
    p.box(trim, t, (floor + Y) / 2, 1.55, 0.12, Y - floor, 0.12)
    if (near) for (const k of [-1, 1]) if (t + k * 0.4 > 0 && t + k * 0.4 < L) timbers(s, p, trim, [[t, Y - 0.55, t + k * 0.42, Y - 0.2]], 0.09)
  }
  if (!near) return
  // The way in stays open beside the bay.
  for (const h of [0.12, 0.78]) p.box(trim, (posts[0] + posts[2]) / 2, floor + h, 1.55, posts[2] - posts[0], 0.07, 0.07)
  for (let t = posts[0] + 0.2; t < posts[2]; t += 0.24) p.box(trim, t, floor + 0.45, 1.55, 0.15, 0.62, 0.03)
}

// ----------------------------------------------------------- fire station
/** Central Fire Station of 1938: buff brick with rounded corners, white doors and a stair tower. */
function fireStation(s: Stage) {
  const { g, near } = s,
    y = fits[s.b.id].y,
    f = frame(g, 56, 988, 0.3109),
    brick = 0xc3a888,
    dark = 0x9c876b,
    door = 0xe6e4dc,
    ink = 0x2f2b27,
    look: Look = { clad: 'brick', paint: brick, trim: 0x5a4f44, roof: 0xd9d7d1 },
    sash: Omit<Hole, 't'> = { y: y + 0.95, w: 1.45, h: 1.75, bars: [2, 2], frame: 0xe4e2da, deep: 0.2, glass: 0x3b504c },
    slit: Omit<Hole, 't'> = { ...sash, w: 0.5, h: 1.9, bars: [1, 3] }
  const leaf = (t: number, w: number, h: number, deep: number): Hole => ({ t, y: y + 0.05, w, h, solid: door, deep })
  const wing = f.wall(16.9, -13.62, 5.9, -13.92)
  // A roller door: panels, and a row of small panes at eye height.
  const slats = (w: Face, { t, w: W, h, deep }: Hole) => {
    const d = 0.03 - deep!
    w.plate(0x46535a, t, y + h * 0.42, d, W * 0.94, h * 0.12)
    if (!near) return
    for (let k = 1; k < 6; k++) w.plate(0xb9b7ae, t, y + (h * k) / 6, d + 0.01, W, 0.05)
    for (const e of [-0.25, 0, 0.25]) w.plate(0xb9b7ae, t + e * W, y + h / 2, d + 0.01, 0.05, h)
  }
  // Two courses of darker brick run between the windows.
  const bands = (w: Face, holes: Hole[], list: number[]) => {
    if (!near) return
    let from = 0.05
    for (const o of [...holes, { t: w.length + 0.5, w: 1.1 }]) {
      const to = o.t - o.w / 2 - 0.12
      if (to - from > 0.3) for (const h of list) w.plate(dark, (from + to) / 2, h, 0.025, to - from, 0.08)
      from = o.t + o.w / 2 + 0.12
    }
  }
  masses(s, look, (w, base, top, level) => {
    const L = w.length,
      [x, , z] = w.at(L / 2, 0, 0),
      v = -(x - 56) * Math.sin(0.3109) + (z - 988) * Math.cos(0.3109),
      u = (x - 56) * Math.cos(0.3109) + (z - 988) * Math.sin(0.3109)
    if (base !== null) {
      // Bedrooms over the engines, and the stair tower with its slit of a window, on both streets.
      const high = { ...sash, y: base + 1.95, w: 1.7, h: 1.65 },
        holes: Hole[] = level > 1 || L < 5 ? [] : v < -12 ? [{ t: 2.5, ...high }, { t: 6.5, ...slit, y: base + 1.9 }] : u < -17 ? [{ t: 2, ...slit, y: base + 1.9 }, { t: 6.6, ...high }, { t: 10.8, ...high }] : u > 0 ? row(4, 1, L - 1, high) : row(Math.floor(L / 4.6), 0.6, L - 0.6, high)
      punched(s, w, 'brick', brick, base, top, holes)
      return bands(w, holes, [base + 2.35, base + 3.2])
    }
    skin(w, 'brick', dark, 0, L, foot(s, w), y)
    if (L < 1.3) return skin(w, 'brick', brick, 0, L, y, top)
    let holes: Hole[]
    if (v < -13.4 && u > 6) holes = row(4, 0.7, L - 0.2, { y: y + 0.05, w: 2, h: 2.85, deep: 0.7, solid: tint(brick, 0.72) })
    else if (v < -12 && u > -2) holes = [leaf(2.55, 3.5, 3.7, 1.1), leaf(6.95, 3.5, 3.7, 1.1)]
    else if (v < -12.5 && L > 8) holes = [leaf(2.2, 2.7, 2.95, 0.25), { t: 5.9, ...sash }, { t: 8.5, y: y + 0.05, w: 1.1, h: 2.4, solid: 0x4c4338, deep: 0.5 }]
    else if (u < -17 && L > 12) holes = [{ t: 1.5, ...sash }, { t: 4.4, ...sash }, leaf(8.2, 2.7, 2.95, 0.25), leaf(12.7, 3.5, 3.8, 1.1), leaf(17.2, 3.5, 3.8, 1.1)]
    else holes = L < 3 ? [{ t: L / 2, ...sash, w: Math.min(1.45, L - 0.5) }] : row(Math.max(1, Math.floor(L / 4)), 0.6, L - 0.6, sash)
    punched(s, w, 'brick', brick, y, top, holes)
    for (const o of holes) if (o.solid === door) slats(w, o)
    if (holes.every((o) => o.solid === undefined)) bands(w, holes, [y + 1.25, y + 2.1])
    if (v < -13.4 && u > 6)
      // The ambulance service's wing: a glass door and three wide windows set back between piers.
      for (const [k, { t }] of holes.entries()) {
        if (!k) w.plate(0x2a2e30, t - 0.1, y + 1.2, -0.66, 1.2, 2.35)
        else {
          pane(w, 0x3b504c, t - 0.85, t + 0.85, y + 0.85, y + 2.6, -0.66, 2, 0, 4640 + k)
          if (near) for (const [a, h, W, H] of [[0, 0.85, 1.76, 0.07], [0, 2.2, 1.7, 0.05], [0, 2.6, 1.76, 0.07], [-0.85, 1.72, 0.07, 1.8], [0, 1.72, 0.06, 1.75], [0.85, 1.72, 0.07, 1.8]]) w.plate(0xe4e2da, t + a, y + h, -0.63, W, H)
        }
      }
  }, 0.45)
  // A deep beam of brick over the engines on each street.
  const engines = f.wall(5.9, -12.42, -3.6, -12.62),
    west = f.wall(-17.55, -9, -18.05, 10.4)
  ledge(engines, tint(brick, 1.03), 0, engines.length, y + 3.95, y + 5.55, 0.45)
  ledge(west, tint(brick, 1.03), 10.4, west.length, y + 4.05, y + 5.6, 0.45)
  wing.box(0x37312c, 2.6, y + 2.62, 0.45, 4, 0.26, 1.1)
  // The corbelled bay under each tower window.
  for (const w of [f.wall(-3.6, -13.12, -7.9, -13.24), f.wall(-17.62, -3, -17.75, 1)]) {
    w.box(brick, 2.05, y + 5.15, 0.32, 1.7, 1.15, 0.64)
    w.box(tint(brick, 0.93), 2.05, y + 4.43, 0.24, 1.4, 0.3, 0.48)
    w.box(tint(brick, 0.86), 2.05, y + 4.16, 0.16, 1.05, 0.25, 0.32)
    if (near) for (const h of [4.85, 5.2, 5.5]) w.plate(dark, 2.05, y + h, 0.66, 1.7, 0.06)
  }
  if (!near) return
  // Lettering as in December 2025 on Fifth Street, and as last seen in 2017 on Trinity.
  lettering(wing, 'AUSTIN   TRAVIS COUNTY', 5.8, y + 3.98, 0.03, 0.37, ink, undefined, 0.75)
  wing.plate(ink, 5.8 - 3.5 * 0.37, y + 3.98, 0.03, 0.2, 0.05)
  lettering(wing, 'EMERGENCY MEDICAL SERVICES', 5.8, y + 3.4, 0.03, 0.37, ink, undefined, 0.75)
  for (const [w, t, a, b, size] of [[engines, 2.6, 'MEDIC', 'NO 6', 0.3], [engines, 7, 'ENGINE', 'NO 13', 0.3], [west, 12.4, 'ENGINE', 'NO 1', 0.3], [west, 16.9, 'HOOK AND LADDER', 'NO 1', 0.24]] as [Face, number, string, string, number][]) {
    lettering(w, a, t, y + 5.12, 0.48, size, ink, undefined, 0.75)
    lettering(w, b, t, y + 4.55, 0.48, 0.42, ink, undefined, 0.75)
  }
}

// ----------------------------------------------------------------- tavern
/** The Tavern of 1916 at Twelfth and Lamar: half-timbered gables under green shingles, and the shop beside it. */
function tavern(s: Stage) {
  const { g, near } = s,
    { y, r } = fits[s.b.id],
    f = frame(g, -1062, -262, 0.3707),
    plaster = 0xe3dfd4,
    timber = 0x26292a,
    brick = 0x8c6a5c,
    green = 0x46604f,
    flat = wallTop(fits[s.b.id])
  // The shop: white, low, with glass towards the car park.
  const shop = facing([[-2.9, -8.4], [-3, -14.4], [1, -14.5], [1, -12.1], [17.5, -12], [18, -13], [24.9, -13], [25.1, 12.5], [-2.3, 12.4], [-2.3, -8.4]].map(([u, v]) => f.p(u, v)))
  for (let i = 0; i < shop.length; i++) {
    const w = edgeFace(g, shop, i),
      L = w.length
    if (i === shop.length - 1 || L < 0.7) continue
    const [x, , z] = w.at(L / 2, 0, 0),
      south = L > 20 && (x + 1062) * -Math.sin(0.3707) + (z + 262) * Math.cos(0.3707) > 5
    skin(w, 'plain', 0x9d978b, 0, L, foot(s, w), y)
    punched(s, w, 'plain', 0xdcd8cd, y, flat + 0.4, south ? row(6, 1, L - 1, { y: y + 0.35, w: 3.5, h: 2.5, bars: [3, 1], glass: 0x3b4a50 }) : L > 20 ? row(2, 3, L - 3, { y, w: 1.2, h: 2.2, solid: 0x6b6f6e }) : [])
  }
  flatRoof(s, shop, flat, { clad: 'plain', paint: 0xdcd8cd, trim: 0xc9c5ba, roof: roofTone(s.b.id, 0) ?? 0xe0dfdb, parapet: 0.4 })
  const walk = f.wall(-2.3, 12.5, 24.4, 12.5)
  walk.box(0xd3cfc4, walk.length / 2, y + 3.55, 1, walk.length, 0.5, 2)
  for (let k = 0; k < 7; k++) walk.box(0x8b8880, 0.6 + (k * (walk.length - 1.2)) / 6, y + 1.6, 1.75, 0.16, 3.4, 0.16)
  // The old pub: glass between brick piers below, plaster and timber above.
  const floor = y + 3.7
  const pub = (w: Face, side: Side) => {
    const L = w.length,
      n = Math.max(1, Math.round(L / 2.7))
    skin(w, 'plain', 0xd2cec3, 0, L, foot(s, w), y + 0.45)
    if (L < 1.2) return skin(w, 'plain', plaster, 0, L, y + 0.45, flat)
    punched(s, w, 'plain', timber, y + 0.45, floor, row(n, 0.2, L - 0.2, { y: y + 0.6, w: L / n - 0.75, h: 2.35, bars: [2, 1], glass: 0x2c383c, deep: 0.12, frame: 0x1f2223 }))
    for (let i = 0; i <= n; i++) post(w, 'brick', brick, Math.max(0, 0.2 + ((L - 0.4) * i) / n - 0.24), Math.min(L, 0.2 + ((L - 0.4) * i) / n + 0.24), y - 0.3, floor - 0.35, 0.12)
    skin(w, 'plain', plaster, 0, L, floor, flat)
    if (side !== 'w') return void w.plate(timber, L / 2, floor, 0.07, L, 0.3)
    w.box(timber, L / 2, floor - 0.02, 0.12, L, 0.3, 0.24)
  }
  around(f, [-14.5, -3.7, -2.3, 12.35], pub, 'e')
  around(f, [-11.7, -8.95, -2.3, -3.7], pub, 'es')
  for (const q of [[-14.5, -3.7, -2.3, 12.35], [-11.7, -8.95, -2.3, -3.7]]) g.cap(facing(rect(f, q)), flat - 0.04, tint(green, 0.7))
  const over: Look = { clad: 'plain', paint: plaster, trim: timber, roof: green, overhang: 0.7 },
    [deck, great, small, ridge] = r!
  pitchedRoof(s, deck, over)
  pitchedRoof(s, [...great.slice(0, 5), floor + 0.5, great[6], 1], over)
  pitchedRoof(s, [...small.slice(0, 5), flat, small[6], 1], over)
  pitchedRoof(s, ridge, { ...over, overhang: 0.4 })
  // The great gable towards Lamar, with its braces and a band of windows.
  const big = f.wall(-14.68, 1.3 - great[3], -14.68, 1.3 + great[3]),
    m = big.length / 2,
    peak = great[6]
  gable(big, plaster, 0, big.length, floor + 0.4, peak - 0.15)
  pane(big, 0x7f8f93, m - 2.3, m + 2.3, floor + 1, floor + 2.6, 0.05, 3, 1, 4790)
  const bars: [number, number, number, number][] = [[0.3, floor + 0.85, big.length - 0.3, floor + 0.85], [m - 2.4, floor + 2.75, m + 2.4, floor + 2.75], [m, floor + 2.75, m, peak - 0.5], [m - 1.2, floor + 2.75, m - 1.2, peak - 1.7], [m + 1.2, floor + 2.75, m + 1.2, peak - 1.7], [m - 2.4, floor + 0.85, m - 2.4, floor + 2.75], [m + 2.4, floor + 0.85, m + 2.4, floor + 2.75], [m - 1.4, floor + 3.6, m + 1.4, floor + 3.6]]
  for (let k = 0; k < 8; k++) {
    const a = 0.4 + (k * (big.length - 0.8)) / 8,
      b = 0.4 + ((k + 1) * (big.length - 0.8)) / 8
    bars.push([a, floor + 0.1, b, floor + 0.8], [a, floor + 0.8, b, floor + 0.1])
  }
  timbers(s, big, timber, bars, 0.16)
  const little = f.wall(-14.04, 9.3 - small[3], -14.04, 9.3 + small[3])
  gable(little, plaster, 0, 2 * small[3], flat - 0.1, small[6] - 0.15)
  timbers(s, little, timber, [[small[3], flat, small[3], small[6] - 0.5], [1.4, flat + 0.9, 2 * small[3] - 1.4, flat + 0.9], [1.7, flat, 1.7, flat + 1.4], [2 * small[3] - 1.7, flat, 2 * small[3] - 1.7, flat + 1.4]], 0.16)
  // The open deck at the north end stands on posts under its own roof.
  around(f, [-12.5, -16.1, -5.6, -8.95], (w, side) => {
    const L = w.length,
      up = deck[5]
    // Under the deck a dark fence closes the yard between the brick piers.
    skin(w, 'plain', 0x43494a, 0, L, foot(s, w), floor, -0.25)
    if (near) for (let t = 0.6; t < L - 0.3; t += 0.45) w.plate(0x2f3435, t, (y + floor) / 2, -0.22, 0.05, floor - y)
    w.box(0x34383a, L / 2, floor - 0.12, -0.2, L, 0.24, 0.4)
    for (const t of [0.2, L / 2, L - 0.2]) {
      w.box(brick, t, y + 1.6, -0.2, 0.4, 3.8, 0.4)
      w.box(timber, t, (floor + up) / 2, -0.2, 0.2, up - floor, 0.2)
    }
    skin(w, 'plain', plaster, 0, L, floor, up, -3)
    if (side === 'w') gable(w, 0x8a5138, 0.1, L - 0.1, up - 0.1, deck[6] - 0.3, 0.12)
    if (!near) return
    for (const h of [0.1, 1]) w.plate(timber, L / 2, floor + h, -0.12, L, 0.07)
    for (let t = 0.3; t < L; t += 0.3) w.plate(timber, t, floor + 0.55, -0.12, 0.04, 0.95)
  }, 's')
  g.cap(facing(rect(f, [-12.5, -16.1, -5.6, -8.95])), floor, 0x6a5c4a)
  if (!near) return
  // The name hangs under the eave, where the overhang doesn't cover it from the street.
  big.plate(timber, m, floor - 0.4, 0.17, 3.3, 0.44)
  lettering(big, 'THE TAVERN', m, floor - 0.4, 0.2, 0.28, 0xd9d4c6, undefined, 0.5)
}

// ------------------------------------------------------------- Saint Elias
/** Saint Elias, the Orthodox church of 1934 on East Eleventh: rough limestone, and a tower with a pale dome. */
function elias(s: Stage) {
  const { g, near } = s,
    { y, r, u } = fits[s.b.id],
    f = frame(g, 320.6, 321, 0.3133),
    stone = 0x878175,
    pale = 0xc2baa8,
    [nave, hall] = r!,
    lancet: Omit<Hole, 't'> = { y: y + 3.6, w: 1, h: 2.9, head: 'point', bars: [2, 3], glass: 0x3a4a66, deep: 0.35, trim: pale, band: 0.22, frame: 0xcfc6ae }
  around(f, [-5.55, -11, 5.4, 11.45], (w, side) => {
    const L = w.length
    skin(w, 'stone', tint(stone, 0.9), 0, L, foot(s, w), y)
    punched(s, w, 'stone', stone, y, nave[5], side === 's' ? row(2, 0.9, 5.6, lancet) : side === 'n' ? [] : row(5, 1, L - 1, lancet))
    if (near && (side === 'e' || side === 'w')) for (let k = 1; k < 5; k++) post(w, 'stone', tint(stone, 0.96), 1 + ((L - 2) * k) / 5 - 0.3, 1 + ((L - 2) * k) / 5 + 0.3, y - 0.4, nave[5] - 1.6, 0.4)
  })
  g.cap(facing(rect(f, [-5.55, -11, 5.4, 11.45])), nave[5] - 0.05, 0x6d6a64)
  pitchedRoof(s, nave, { clad: 'stone', paint: stone, trim: pale, roof: 0x524d4a, overhang: 0.12 })
  // The old hall behind, the lean-to on the west and the white annex on the east.
  around(f, [-5.55, -30.1, 5.3, -11], (w, side) => {
    skin(w, 'stone', tint(stone, 0.92), 0, w.length, foot(s, w), y)
    punched(s, w, 'plain', 0xcbc0a8, y, hall[5], side === 'n' ? row(3, 1, w.length - 1, { ...lancet, y: y + 1.2, h: 1.7, head: undefined }) : row(5, 1, w.length - 1, { ...lancet, y: y + 1.2, h: 1.8, head: undefined }))
  }, 's')
  g.cap(facing(rect(f, [-5.55, -30.1, 5.3, -11])), hall[5] - 0.05, 0x6d6a64)
  pitchedRoof(s, hall, { clad: 'plain', paint: 0xcbc0a8, trim: pale, roof: 0x524d4a, overhang: 0.3 })
  for (const [q, h, c] of [[[-8.65, -15, -5.55, -2.6], hall[5] - 0.05, 0xc4bba6], [[5.4, 4.5, 12.8, 7.2], hall[5] - 0.05, 0xdcd9d0]] as [number[], number, number][]) {
    around(f, q, (w) => {
      skin(w, 'plain', tint(c, 0.9), 0, w.length, foot(s, w), y)
      punched(s, w, 'plain', c, y, h, w.length > 6 ? row(3, 0.6, w.length - 0.6, { y: y + 1, w: 1, h: 1.4, bars: [2, 2] }) : [])
    })
    g.cap(facing(rect(f, q)), h, 0xc9c6bd)
  }
  // The tower carries the door; a wide stair climbs to it from the street.
  const T = [1.95, 7.2, 6.2, 12.3],
    Y = u![0][0],
    sill = flights['487353'].top
  around(f, T, (w, side) => {
    const L = w.length,
      m = L / 2
    skin(w, 'stone', tint(stone, 0.92), 0, L, foot(s, w), y)
    const bell: Hole[] = [-0.62, 0.62].map((d) => ({ ...lancet, t: m + d, y: Y - 4.4, w: 0.85, h: 2.4 }))
    punched(s, w, 'stone', stone, y, Y, side === 's' ? [{ t: m, y: sill, w: 1.9, h: 3.4, head: 'point', solid: 0x7a4a2f, deep: 0.45, trim: pale, band: 0.4 }, ...bell] : bell)
    if (near) {
      ledge(w, pale, -0.12, L + 0.12, Y - 1.1, Y - 0.85, 0.14)
      ledge(w, pale, -0.18, L + 0.18, Y - 0.25, Y + 0.15, 0.2)
      if (side === 's') {
        // The doorway stands in a gabled front of smooth stone.
        const spring = sill + 1.75
        for (const k of [-1, 1]) {
          w.plate(pale, m + k * 1.56, sill + 1.87, 0.03, 0.5, 3.76)
          const [a, b] = [m + k * 1.34, m]
          w.g.quad(...(k > 0 ? [w.at(a, spring, 0.03), w.at(a, sill + 3.76, 0.03), w.at(b, sill + 3.76, 0.03), w.at(b, sill + 3.7, 0.03)] : [w.at(b, sill + 3.7, 0.03), w.at(b, sill + 3.76, 0.03), w.at(a, sill + 3.76, 0.03), w.at(a, spring, 0.03)]) as Four, pale)
        }
        gable(w, pale, m - 1.95, m + 1.95, sill + 3.75, sill + 5.5, 0.05)
      }
    }
  })
  g.cap(facing(rect(f, T)), Y, pale)
  const [x, z] = f.p(4.08, 9.75)
  g.cyl(pale, x, Y + 0.25, z, 2, 0.5, 0, 0, near ? 14 : 8)
  dome(g, 0xc9c39b, x, Y + 0.45, z, 1.95, 2.35, near)
  block(f, 0xc9a94a, 4.08, 9.75, Y + 2.6, Y + 4.6, 0.12, 0.12)
  block(f, 0xc9a94a, 4.08, 9.75, Y + 3.8, Y + 3.93, 1.1, 0.12)
  const { f: up, low, m, walls } = climb(s, '487353', 0xbdb4a1)
  // Low walls of the same stone go down with the steps.
  for (const { t, T, d } of walls)
    for (let k = 0; k < 5; k++) up.box(tint(stone, 1.05), m + (t + T) / 2, (low + sill + 0.75 - k * 0.45) / 2, ((k + 0.5) * d) / 5, T - t, sill + 0.75 - k * 0.45 - low, d / 5)
}

// ----------------------------------------------------------- Buford Tower
/** Buford Tower: the fire drill tower of 1930, brick with five arched windows a side and an open top. */
function buford(s: Stage) {
  const { near } = s,
    { y, r } = fits[s.b.id],
    f = frame(s.g, -569.7, 1227.4, 0.2253),
    brick = 0xb0906c,
    stone = 0xd8d0bd,
    [w0] = r!,
    eave = w0[5],
    arch: Omit<Hole, 't'> = { y: 0, w: 1.3, h: 2.3, head: 'round', bars: [2, 4], frame: 0x2f3432, deep: 0.28, glass: 0x33403f, trim: tint(brick, 0.82), band: 0.22 }
  around(f, [-2.5, -2.5, 2.5, 2.5], (w, side) => {
    const L = w.length,
      m = L / 2,
      base = y + 1.5,
      rise = (eave - 3.6 - base) / 5
    skin(w, 'stone', stone, 0, L, foot(s, w), base, 0.1)
    if (near) ledge(w, stone, -0.1, L + 0.1, base - 0.18, base, 0.18)
    const holes: Hole[] = Array.from({ length: 5 }, (_, i) => ({ ...arch, t: m, y: base + i * rise + 0.5 }))
    if (side === 'n') holes[0] = { t: m, y: base, w: 1.5, h: 1.9, head: 'round', solid: 0x23282a, deep: 0.35, trim: stone, band: 0.25 }
    punched(s, w, 'brick', brick, base, eave - 2.9, holes)
    if (side === 'n') w.plate(0x23282a, m, y + 0.75, 0.13, 1.5, 1.5)
    // Two open arches a side under the roof.
    punched(s, w, 'brick', brick, eave - 2.9, eave, [-0.85, 0.85].map((d) => ({ t: m + d, y: eave - 2.35, w: 1.3, h: 1.85, head: 'round' as const, solid: 0x14171a, deep: 0.6, trim: stone, band: 0.16 })))
    if (near) {
      ledge(w, stone, -0.08, L + 0.08, eave - 2.75, eave - 2.5, 0.14)
      w.box(stone, m, eave - 1.75, -0.12, 0.22, 1.25, 0.3)
      for (let k = 0; k < 9; k++) w.box(tint(brick, 0.7), 0.3 + (k * (L - 0.6)) / 8, eave - 0.1, 0.2, 0.12, 0.16, 0.4)
    }
  })
  pitchedRoof(s, w0, { clad: 'brick', paint: brick, trim: 0x5b4030, roof: 0xa4573d, tile: true, overhang: 0.45 })
}

// ---------------------------------------------------------- State Library
/** The Lorenzo de Zavala State Archives and Library: pink granite, eleven tall bays towards Brazos Street and a blank wall towards San Jacinto. */
function zavala(s: Stage) {
  const { g, near } = s,
    y = fits[s.b.id].y,
    pink = 0xae9c93,
    red = 0x90776e,
    floor = flights['502006'].top
  const bays = (w: Face, lo: number, top: number) => {
    // Narrow bays of windows one over another, with red panels between the floors.
    const L = w.length,
      n = Math.floor((L - 1.6) / 2.7),
      storeys = 4,
      step = 3.75
    if (n < 1) return skin(w, 'stone', pink, 0, L, lo, top)
    const holes = row(n, 0.8, L - 0.8, { y: lo + 1.7, w: 1.75, h: storeys * step - 1.5, deep: 0.35, solid: red })
    punched(s, w, 'stone', pink, lo, top, holes)
    for (const o of holes)
      for (let k = 0; k < storeys; k++) pane(w, 0x343b3f, o.t - 0.85, o.t + 0.85, o.y + k * step + 0.05, o.y + k * step + 2.1, near ? -0.3 : 0.02, 2, 1, 4840 + ((s.seed + k * 5) % 90))
  }
  masses(s, { clad: 'stone', paint: pink, trim: 0xb3a298, roof: 0xc9c2b8 }, (w, base, top) => {
    const L = w.length,
      [x, , z] = w.at(L / 2, 0, 0),
      u = (x - 145) * Math.cos(0.2915) + (z - 85) * Math.sin(0.2915)
    if (base !== null) {
      skin(w, 'stone', pink, 0, L, base, top)
      if (near) ledge(w, 0xb3a298, 0, L, top - 1.3, top - 1.1, 0.08)
      return
    }
    skin(w, 'stone', red, 0, L, foot(s, w), y + 0.6)
    if (near) for (const h of [2.1, 1.5]) ledge(w, 0xb3a298, 0, L, top - h, top - h + 0.16, 0.08)
    if (L > 60) return portico(w, top)
    if (u > 14) {
      skin(w, 'stone', pink, 0, L, y + 0.6, top)
      if (L < 30) return
      // A polished panel, and over it the six emblems left blank.
      const m = L / 2
      w.plate(0x8b7770, m, y + 7, 0.03, L * 0.62, 11.6)
      for (let k = 0; k < 6; k++) {
        const t = m + (k - 2.5) * L * 0.1
        disc(w, 0x24272b, t, y + 11.8, 0.09, 1.02)
        disc(w, [0x9c4038, 0x5f8d99, 0x4d6e6a, 0x5f93a0, 0x5c8f8c, 0x8a4a44][k], t, y + 11.8, 0.12, 0.76, near ? 12 : 8)
      }
      return
    }
    bays(w, y + 0.6, top)
  }, 0.6)
  function portico(w: Face, top: number) {
    const c = w.length / 2,
      step = 3.5,
      head = y + 14
    const holes: Hole[] = row(11, c - 5.5 * step, c + 5.5 * step, { y: floor, w: 2.45, h: head - floor, deep: 1.6, solid: 0x8a766e })
    punched(s, w, 'stone', pink, y + 0.6, top, holes)
    const d = near ? -1.55 : 0
    for (const [k, { t }] of holes.entries()) {
      if (Math.abs(k - 5) > 1) {
        for (const e of [-0.62, 0.62]) for (const h of [3.7, 8.1]) pane(w, 0x2d3438, t + e - 0.32, t + e + 0.32, floor + h, floor + h + 1.9, d, 1, 1, 4880 + k)
        continue
      }
      // Bronze doors in a black frame, a banner above them and a high window.
      w.plate(0x191b1d, t, floor + 3.2, d, 2.1, 6.4)
      w.plate(0x9a7d42, t, floor + 1.35, d + 0.03, 1.6, 2.7)
      w.plate([0x2d4f86, 0xb9b6ac, 0xd0ad3a][k - 4], t, floor + 4.6, d + 0.03, 1.5, 2.6)
      pane(w, 0x2d3438, t - 1, t + 1, floor + 8.6, floor + 10.2, d, 4, 1, 4890 + k)
      if (near) for (let i = 1; i < 6; i++) w.plate(0x4a3a20, t, floor + i * 0.45, d + 0.05, 1.5, 0.05)
    }
    for (const e of [-1, 1]) disc(w, tint(pink, 0.9), c + e * 22.6, y + 9.6, 0.05, 1.25, 12)
    if (near) lettering(w, 'LORENZO DE ZAVALA STATE ARCHIVES AND LIBRARY BUILDING', c, y + 14.9, 0.06, 0.62, 0x5d4d46, undefined, 0.42)
  }
  // Planters with clipped hedges stand on both sides of the steps, and poles in them.
  const { f: up, low, m, walls } = climb(s, '502006', 0xb08e82)
  for (const { t, T, d } of walls) {
    const c = m + (t + T) / 2,
      L = T - t
    up.box(red, c, (low + floor + 0.25) / 2, d / 2, L, floor + 0.25 - low, d)
    up.box(0x3f5a2f, c, floor + 0.62, d * 0.5, L - 0.7, 0.8, d - 0.8)
    if (near) for (const e of [-0.3, 0, 0.3]) {
      const [X, , Z] = up.at(c + e * L, 0, d - 0.35)
      g.cyl(0xb4b6b5, X, floor + 5, Z, 0.07, 10, 0, 0, 7)
    }
  }
}

// ---------------------------------------------------------- First Baptist
const buff = 0xb8a184,
  copper = 0x74503f,
  white = 0xdcd9cf
/** First Baptist Church: buff brick walls that fold round a court, brown standing seams above them and a tall fold over the sanctuary. */
function baptist(s: Stage) {
  const { g, near } = s,
    { t } = fits[s.b.id]
  masses(s, { clad: 'brick', paint: buff, trim: 0x7a6a58, roof: 0x8d8c88 }, (w, base, top, level) => {
    const L = w.length
    if (level === 2) {
      // The upper storey steps back behind a ribbed metal face.
      skin(w, 'plain', copper, 0, L, base!, top)
      lines(s, w, 0x4c3329, base!, top, 0.6, 0, L, true)
      return
    }
    if (level === 0) {
      const [, hi] = slope(s, w),
        court = L > 20 && L < 34,
        n = Math.floor(L / 3.4)
      skin(w, 'brick', tint(buff, 0.9), 0, L, foot(s, w), Math.min(hi, top - 1.9))
      // The long wall towards the fountain is glass at the foot.
      punched(s, w, 'brick', buff, Math.min(hi, top - 1.9), top, court ? row(n, 1.2, L - 1.2, { y: Math.min(hi, top - 1.9) + 0.1, w: 2.7, h: 1.75, bars: [2, 1], glass: 0x2f3b40, deep: 0.5 }) : [])
      return
    }
    skin(w, 'plain', white, 0, L, base!, base! + 0.7, 0.05)
    const holes = L > 7 ? row(Math.max(1, Math.round(L / 9)), 1, L - 1, { y: base! + 1.6, w: 0.6, h: 4.4, solid: 0x33291f, deep: 0.5 }) : []
    punched(s, w, 'brick', buff, base! + 0.7, top, holes)
    // The stair towers at the corners carry a glazed bay under the roof.
    if (L > 3 && L < 5) pane(w, 0x4a565b, 0.5, L - 0.5, top - 3.3, top - 1, 0.06, 2, 1, 4910)
    if (near) w.plate(copper, L / 2, top - 0.12, 0.05, L, 0.5)
  }, 0.35, 3)
  // The fold: a ribbed box that is highest at its north end and leans down to the roof.
  const [a, d, c, b] = t![3][1]!,
    from = t![2][0],
    [hi, lo] = [t![4][0] + 0.5, t![2][0] + 1.6],
    v = ([x, z]: number[], h: number): [number, number, number] => [x, h, z]
  g.quad(v(a, hi), v(d, lo), v(c, lo), v(b, hi), 0x6d4a3a)
  for (const [p, q, P, Q] of [[a, d, hi, lo], [d, c, lo, lo], [c, b, lo, hi], [b, a, hi, hi]] as [number[], number[], number, number][]) {
    const w = edgeFace(g, [p, q] as [number, number][], 0),
      n = near ? Math.max(1, Math.round(w.length / 0.75)) : 1,
      base = q === a ? t![1][0] : from
    for (let i = 0; i < n; i++) {
      const k = i / n,
        K = (i + 1) / n
      g.quad(w.at(k * w.length, base, 0), w.at(K * w.length, base, 0), w.at(K * w.length, P + (Q - P) * K, 0), w.at(k * w.length, P + (Q - P) * k, 0), tint(copper, i % 2 ? 0.9 : 1.06))
    }
  }
}
/** Its bell tower at Ninth and Trinity: two brick shafts with a gap between them, a white collar and a brown metal belfry. */
function belfry(s: Stage) {
  const { g, near } = s,
    { y, t } = fits[s.b.id],
    top = t![0][0],
    f = frame(g, 183.75, 521.3, 1.0886),
    brick = 0xc9b388,
    metal = 0x8a5a43,
    collar = top - 9.3
  const prism = (p: number[][], lo: number, hi: number, draw: (w: Face, lo: number, hi: number) => void) => {
    const q = facing(p.map(([u, v]) => f.p(u, v)))
    for (let i = 0; i < q.length; i++) draw(edgeFace(g, q, i), lo, hi)
    return q
  }
  const bricks = (w: Face, lo: number, hi: number) => skin(w, 'brick', brick, 0, w.length, lo, hi)
  for (const p of [
    [[-3.76, -1.81], [-3.88, 0.3], [-1.19, 3.01], [-0.6, 3.02], [-0.6, -1.81]],
    [[1.65, -1.81], [1.65, 3.05], [2.25, 3.08], [4.18, 0.86], [4.26, -1.81]],
  ])
    prism(p, y - 1.2, collar, bricks)
  // The shafts meet under the collar, and a dark blade hangs between them.
  prism([[-0.6, -1.75], [-0.6, 2.95], [1.65, 2.95], [1.65, -1.75]], collar - 1.7, collar, bricks)
  prism([[0.35, -1.1], [0.35, 1.3], [0.7, 1.3], [0.7, -1.1]], y + 1, collar - 1.7, (w, lo, hi) => skin(w, 'plain', 0x3f3028, 0, w.length, lo, hi))
  block(f, 0xdcd9cf, 0.52, 2.9, y - 1, y + 2, 2.3, 0.9)
  block(f, brick, 0.52, -1.5, y - 1, y + 1.7, 2.3, 0.5)
  if (near) for (const [k, word] of ['FIRST', 'BAPTIST', 'CHURCH'].entries()) lettering(f.wall(-0.65, 3.36, 1.7, 3.36), word, 1.17, y + 1.65 - k * 0.38, 0.02, 0.26, 0x2f3133, undefined, 0.5)
  const crown = (d: number) => [[-3.76 - d, -1.81 - d], [-3.88 - d, 0.3 + d * 0.4], [-1.19 - d * 0.4, 3.01 + d], [2.25 + d * 0.4, 3.08 + d], [4.18 + d, 0.86 + d * 0.4], [4.26 + d, -1.81 - d]]
  const ring = prism(crown(0.6), collar, collar + 1, (w, lo, hi) => skin(w, 'plain', white, 0, w.length, lo, hi))
  g.cap([...ring].reverse(), collar, tint(white, 0.7))
  const box = prism(crown(0.75), collar + 1, top - 2.2, (w, lo, hi) => {
    const L = w.length,
      open = L > 3.6 && L < 4.6
    skin(w, 'plain', metal, 0, L, lo, hi)
    lines(s, w, 0x6a4433, lo, hi, 0.45, 0, L, true)
    // The bell shows through a tall opening on the street side and the garden side.
    if (open || L > 8) w.plate(0x1d1815, L / 2, (lo + hi) / 2 - 0.3, 0.05, 2.2, hi - lo - 1.6)
  })
  g.cap(box, top - 2.2, 0x6f4837)
  block(f, brick, 1, -0.6, top - 2.2, top, 0.8, 1.4)
}

// ------------------------------------------------- Sam Houston Building
/** The Sam Houston State Office Building: a slab of pink granite with eight rows of small windows, over black fins and a low wing on either side. */
function houston(s: Stage) {
  const { near } = s,
    y = fits[s.b.id].y,
    turn = 0.3067,
    pink = 0xa58d82,
    pale = 0xb5a398,
    white = 0xdedad1,
    black = 0x2c2a29
  masses(s, { clad: 'stone', paint: pink, trim: 0xcdc7bc, roof: 0xcfcbc2 }, (w, base, top, level) => {
    const L = w.length,
      [x, , z] = w.at(L / 2, 0, 0),
      [p, , q] = w.at(0, 0, 0),
      along = Math.abs((x - p) * Math.cos(turn) + (z - q) * Math.sin(turn)) / (L / 2) > 0.9,
      v = -(x - 105.22) * Math.sin(turn) + (z + 66.99) * Math.cos(turn)
    if (level > 1) return skin(w, 'plain', 0x8d908b, 0, L, base!, top)
    if (base === null) {
      skin(w, 'stone', tint(pink, 0.92), 0, L, foot(s, w), y)
      if (along && L > 45 && v < 5) return front(w, top)
      skin(w, 'stone', pink, 0, L, y, top)
      // Black slots from floor to eave.
      const n = Math.floor(L / 7)
      for (let i = 0; i < n; i++) pane(w, 0x24282a, (L * (i + 0.5)) / n - 0.45, (L * (i + 0.5)) / n + 0.45, y + 0.5, top - 1, 0.03, 1, 0, 4660 + i)
      return
    }
    // The gable ends of the slab are blank.
    if (!along || L < 5) return skin(w, 'stone', pink, 0, L, base, top)
    const band = top - 3.9,
      n = Math.round(L / 1.86),
      step = L / n,
      rise = (band - base) / 8
    skin(w, 'stone', pink, 0, L, base, band)
    for (let k = 0; k < 8; k++) {
      const h = base + (k + 0.56) * rise
      w.plate(white, L / 2, h, 0.03, L - 0.3, 1.72)
      pane(w, 0x39434a, 0.2, L - 0.2, h - 0.76, h + 0.76, 0.05, 2 * n, k, 4720 + ((s.seed + k * 11) % 190))
      if (near) for (let i = 0; i < n; i++) for (const e of [-0.48, 0, 0.48]) w.plate(white, (i + 0.5) * step + e, h, 0.07, e ? 0.08 : 0.05, 1.6)
    }
    for (let i = 0; i <= n; i++) {
      const [a, b] = [Math.max(0, i * step - step / 2 + 0.52), Math.min(L, i * step + step / 2 - 0.52)]
      w.plate(pale, (a + b) / 2, (base + band) / 2, 0.09, b - a, band - base)
    }
    // The plant floor behind upright louvres, under a white edge.
    skin(w, 'plain', 0x8b8f86, 0, L, band, top)
    if (near) for (let i = 0; i <= n; i++) w.plate(0xb9bab2, Math.min(L - 0.05, Math.max(0.05, i * step)), (band + top) / 2, 0.05, 0.1, top - band)
    ledge(w, white, 0, L, top - 0.25, top + 0.02, 0.12)
  }, 0.5)
  // The way in is on the north side: three bays of glass between black fins, and the name on a wall of its own.
  function front(w: Face, top: number) {
    const bays = [6.6, 13.6, 20.6]
    punched(s, w, 'stone', pink, y, top, [...bays.map((t) => ({ t, y: y + 0.05, w: 6.3, h: 5.1, solid: black, deep: 1.3 })), { t: 36.6, y: y + 4.05, w: 23.6, h: 1.1, solid: black, deep: 0.5 }])
    for (const [k, t] of bays.entries()) {
      pane(w, 0x7b7768, t - 2.9, t + 2.9, y + 0.1, y + 5, near ? -1.25 : 0.02, 5, 0, 4680 + k)
      if (near) for (const h of [2.5, 4.9]) w.plate(0xc9c6bb, t, y + h, -1.2, 5.8, 0.08)
    }
    for (const t of [3.1, 10.1, 17.1, 24.1]) w.box(black, t, y + 2.65, -0.35, 0.7, 5.2, 1.2)
    pane(w, 0x3a4447, 25.2, 48, y + 4.12, y + 5.1, near ? -0.45 : 0.02, 12, 0, 4684)
    if (!near) return
    for (let t = 27; t < 48; t += 2.4) w.plate(tint(pink, 0.72), t, y + 2, 0.02, 0.04, 4)
    lettering(w, 'SAM HOUSTON', 36.6, y + 2.95, 0.04, 0.52, 0x3f3630, undefined, 0.6)
    lettering(w, 'STATE OFFICE BUILDING', 36.6, y + 2.05, 0.04, 0.52, 0x3f3630, undefined, 0.6)
  }
}

export const cityFronts: Record<string, Model> = {
  '219152': { exterior: topfer },
  '484171': { exterior: landOffice },
  '549104': { exterior: dickinson },
  '568924': { exterior: ohenry },
  '571581': { exterior: fireStation },
  '355062': { exterior: tavern },
  '487353': { exterior: elias },
  '525163': { exterior: buford },
  '502006': { exterior: zavala },
  '486246': { exterior: baptist },
  '463029': { exterior: belfry },
  '505989': { exterior: houston },
}
