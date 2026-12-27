import type { Point } from './world'
import type { Face } from './frontage'
import type { Model } from './uptownModels'
import { lettering } from './rioLetters'
import { fits, uptownPlates, within } from './uptownPlan'
import { roofTone } from './roofTones'
import { edgeFace, facing, flatRoof, footing, ledge, pane, pitchedRoof, post, skin, slope, tint, wingRing, type Look, type Stage } from './uptownKit'
import { around, block, dome, frame, gable, lines, punched, rect, row, stairs, timbers, type Frame, type Hole } from './handFronts'

// Fronts drawn by hand: buildings that everyone in Austin would know and that
// had walls by guess. Shapes come from the aerial of January 2025 and the
// laser flight of 2017, walls from street photographs; docs/fronts.md lists
// each with its date and says what was inferred. Emblems are plain discs, and
// lettering is our own.

/** Stacked flat levels as the row has them: each wall with its base, or null where it stands on the street. */
function masses(s: Stage, look: Look, draw: (f: Face, base: number | null, top: number, level: number) => void, parapet = 0.5, roofs: Partial<Look> = {}) {
  const plates = uptownPlates(s.b)
  plates.forEach(([p, , top], i) => {
    const q = facing(p)
    let base: number | null = null
    if (i) base = Math.max(...plates.slice(0, i).filter(([o, , h]) => h < top && q.some(([x, z]) => within(x, z, o))).map((o) => o[2]), plates[0][2])
    for (let k = 0; k < q.length; k++) {
      const f = edgeFace(s.g, q, k)
      if (f.length > 0.05) draw(f, base, top + parapet, i)
    }
    flatRoof(s, q, top, { ...look, parapet, roof: roofTone(s.b.id, i) ?? look.roof, ...roofs }, i > 0)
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
    const lo = base ?? foot(s, w)
    skin(w, 'plain', blue, 0, w.length, lo, top)
    lines(s, w, 0x263a80, Math.max(lo, y + 0.5), top, 0.62)
  })
  // The concrete shows at the tower's north corner, above the blue ground storey.
  const lamar = f.wall(-13.5, 21.94, 16.65, 21.94),
    north = f.wall(16.65, 21.9, 16.65, 11.2)
  for (const [w, a, b] of [[lamar, 21.4, lamar.length], [north, 0, 9.1]] as [Face, number, number][]) {
    skin(w, 'concrete', board, a, b, y + 6.2, y + 20.4, 0.05)
    lines(s, w, 0x7d776d, y + 6.2, y + 20.4, 0.9, a, b)
  }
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
    line = 0xbdb6a2,
    top = wing[5]
  const arched = (t: number, h: number, w: number, tall: number): Hole => ({ t, y: y + h, w, h: tall, head: 'round', deep: 0.3, bars: [2, 4], glass: 0x4c5a60, frame: 0xd9d5c8, trim: 0xd2cbb6, band: 0.3 })
  around(f, [-9.7, -15.3, 9.7, 15.2], (w, side) => {
    const L = w.length,
      m = L / 2,
      holes: Hole[] =
        side === 's'
          ? [{ t: m, y: y + 0.1, w: 1.7, h: 3.1, head: 'round', solid: 0x47584c, deep: 0.4, trim: 0xd2cbb6, band: 0.35 }, { ...arched(m, 4.3, 2.3, 2), bars: [3, 2] }, arched(m - 2.1, 8, 1.35, 3.3), arched(m + 2.1, 8, 1.35, 3.3), ...row(4, m - 4, m + 4, { y: y + 13, w: 0.3, h: 0.95, solid: 0x55534b })]
          : side === 'n'
            ? [{ t: m, y: y + 0.1, w: 1.8, h: 3.2, head: 'round', solid: 0x47584c, deep: 0.4, trim: 0xd2cbb6, band: 0.35 }, arched(m - 5, 1.5, 1.35, 2.8), arched(m + 5, 1.5, 1.35, 2.8), ...row(3, m - 7, m + 7, { ...arched(0, 7, 1.35, 3.3) })]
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
  const door = f.wall(-9.7, 15.2, 9.7, 15.2)
  if (near) stairs(s, door, 0xcfc8b6, door.length / 2, 3.2, y + 0.1)
}

// ------------------------------------------------------------ Brush Square
/** Susanna Dickinson's house of 1869: rubble stone under white paint, with a small pedimented porch. */
function dickinson(s: Stage) {
  const { g, near } = s,
    { y, r } = fits[s.b.id],
    f = frame(g, 108.4, 995.4, 0.2965),
    white = 0xe4e1d8,
    stone = 0xcfc2a4,
    slate = 0x5c6b73,
    [main, back] = r!,
    sash: Omit<Hole, 't'> = { y: y + 1, w: 1, h: 2, bars: [3, 4], frame: 0xdedbd2, trim: 0x5b5f58, band: 0.1, glass: 0x2f3a3f }
  around(f, [-7.2, -5.1, 7.35, 5.35], (w, side) => {
    const L = w.length,
      door = L - 6.75
    const holes: Hole[] =
      side === 'n'
        ? [{ t: L - 1.6, ...sash }, { t: L - 4.1, ...sash }, { t: 1.7, ...sash }, { t: 4, ...sash }, { t: door, y: y + 0.35, w: 1.1, h: 2.2, solid: 0x4a535c }]
        : side === 'e' || side === 'w' ? [{ t: L / 2, ...sash, w: 0.9 }] : [{ t: 1.8, ...sash }, { t: 4.6, ...sash }]
    skin(w, 'stone', tint(white, 0.94), 0, L, foot(s, w), y + 0.35)
    punched(s, w, side === 'n' ? 'stone' : 'stone', side === 'n' ? white : side === 's' ? stone : tint(white, 0.97), y + 0.35, main[5], holes)
    if (side !== 'n') return
    // Side lights and a row of small panes round the door.
    for (const k of [-1, 1]) pane(w, 0x39464c, door + k * 0.82 - 0.17, door + k * 0.82 + 0.17, y + 0.9, y + 2.5, 0.03, 1, 0, 4760)
    pane(w, 0x39464c, door - 1, door + 1, y + 2.65, y + 2.95, 0.03, 5, 0, 4762)
    if (near) w.plate(white, door, y + 2.6, 0.035, 2.1, 0.08)
  })
  g.cap(facing(rect(f, [-7.2, -5.1, 7.35, 5.35])), main[5] - 0.05, 0x8d8a84)
  pitchedRoof(s, [...f.p(0.07, 0.12), 7.3, 5.25, 0.2965, main[5], main[6] + 0.4, 3], { clad: 'plain', paint: white, trim: 0xd8d4c8, roof: roofTone(s.b.id, 1) ?? 0x77716a, overhang: 0.35 })
  for (const u of [-6.6, 6.6]) block(f, 0x8b5a4a, u, 0.1, main[6] - 0.4, main[6] + 1.3, 0.6, 0.9)
  // The porch: two square posts, a flat beam and a pediment.
  const Y = y + 3.05
  block(f, 0x8d8a80, 0.5, -6.05, y - 0.6, y + 0.3, 3.4, 2)
  for (const u of [-1, 2]) block(f, slate, u, -6.8, y + 0.3, Y, 0.26, 0.26)
  block(f, slate, 0.5, -6.05, Y, Y + 0.45, 3.7, 2.2)
  pitchedRoof(s, [...f.p(0.5, -5.4), 1.75, 1.75, 0.2965 + Math.PI / 2, Y + 0.45, Y + 1.25, 3], { clad: 'plain', paint: slate, trim: slate, roof: 0x77716a, overhang: 0.18 })
  if (near) stairs(s, f.wall(2.2, -7.05, -1.2, -7.05), 0x4c5257, 1.7, 2.4, y + 0.3, 0, 0.28)
  // The kitchen wing behind is bare limestone.
  around(f, [1.75, 5.35, 6.5, 15.1], (w, side) => {
    skin(w, 'stone', stone, 0, w.length, foot(s, w), y)
    punched(s, w, 'stone', stone, y, back[5], side === 'e' || side === 'w' ? row(2, 1.2, w.length - 1.2, { y: y + 1, w: 0.85, h: 1.35, bars: [2, 2], frame: 0x6f6a5c, trim: 0xb5a888, band: 0.08 }) : [])
  }, 'n')
  pitchedRoof(s, [...f.p(4.1, 10.2), 5, 2.4, 0.2965 + Math.PI / 2, back[5], back[6] + 0.2, 3], { clad: 'plain', paint: stone, trim: 0xd8d4c8, roof: 0x6a655f, overhang: 0.25 })
  block(f, 0xe9e6dc, 4.1, 15.05, back[5] - 0.4, back[5] + 0.35, 4.9, 0.3)
}
/** The cottage where the writer O. Henry lived: boards, a hipped bay and a low porch. */
function ohenry(s: Stage) {
  const { g, near } = s,
    { y, r } = fits[s.b.id],
    f = frame(g, 86, 1001, 0.3088),
    paint = 0x8f7a5c,
    trim = 0xe0d6bd,
    roof = roofTone(s.b.id) ?? 0x5b534c,
    sash: Omit<Hole, 't'> = { y: y + 1.05, w: 0.95, h: 1.75, bars: [2, 2], frame: trim, trim, band: 0.13, glass: 0x34403f }
  const boards = (w: Face, holes: Hole[], Y: number) => {
    skin(w, 'brick', 0x8a6a58, 0, w.length, foot(s, w), y + 0.35)
    punched(s, w, 'plain', paint, y + 0.35, Y, holes)
    lines(s, w, tint(paint, 0.86), y + 0.4, y + 1, 0.2)
    if (near) for (const [a, b] of [[0.12, 0.12], [w.length - 0.12, 0.12]]) w.plate(trim, a, (y + 0.35 + Y) / 2, 0.04, b * 2, Y - y - 0.35)
  }
  const [main, bay] = r!
  around(f, [-5.2, -3.8, 5.2, 6.2], (w, side) => boards(w, side === 'n' ? [{ t: 2.2, ...sash }, { t: 4.6, y: y + 0.45, w: 1, h: 2.15, solid: 0x5b3a2c }, { t: 6.8, ...sash }] : row(side === 's' ? 3 : 2, 0.8, w.length - 0.8, sash), main[5]), 'w')
  around(f, [-7, 0.4, -5.2, 6.4], (w) => boards(w, w.length > 3 ? row(2, 0.9, w.length - 0.9, sash) : [], main[5]), 'e')
  boards(f.wall(-5.2, -3.8, -5.2, 0.4), [], main[5])
  g.cap(facing(s.b.p), main[5] - 0.04, tint(roof, 0.85))
  for (const w of [main, bay]) pitchedRoof(s, w, { clad: 'plain', paint, trim, roof, overhang: 0.35 })
  // The porch roof leans on four thin posts.
  const p = f.wall(1, -5.35, -4.8, -5.35),
    up = main[5]
  g.quad(p.at(-0.2, y + 2.55, 0.3), p.at(6, y + 2.55, 0.3), p.at(6, up + 0.1, -1.7), p.at(-0.2, up + 0.1, -1.7), roof)
  g.quad(p.at(6, y + 2.53, 0.3), p.at(-0.2, y + 2.53, 0.3), p.at(-0.2, up + 0.05, -1.7), p.at(6, up + 0.05, -1.7), 0x8b8272)
  p.box(0x7d7264, 2.9, y - 0.05, -0.75, 5.8, 0.8, 1.6)
  for (const t of [0.15, 1.95, 3.75, 5.65]) p.box(trim, t, y + 1.45, -0.05, 0.13, 2.25, 0.13)
}

// ----------------------------------------------------------- fire station
/** Central Fire Station of 1938: buff brick with rounded corners, white doors and a stair tower. */
function fireStation(s: Stage) {
  const { g, near } = s,
    y = fits[s.b.id].y,
    f = frame(g, 56, 988, 0.3109),
    brick = 0xc3a67e,
    dark = 0xa88c66,
    door = 0xe6e4dc,
    look: Look = { clad: 'brick', paint: brick, trim: 0xd3c3a2, roof: 0xd9d7d1 },
    sash: Omit<Hole, 't'> = { y: y + 1.1, w: 1.5, h: 1.6, bars: [2, 2], frame: 0xdedbd0, deep: 0.2, glass: 0x35424a }
  const leaf = (t: number, w: number, h: number): Hole => ({ t, y: y + 0.05, w, h, solid: door, deep: 0.3 })
  const slats = (w: Face, t: number, W: number, h: number) => {
    if (!near) return
    for (let k = 1; k < 5; k++) w.plate(0xb9b7ae, t, y + (h * k) / 5, -0.27, W, 0.05)
    for (const e of [-0.25, 0, 0.25]) w.plate(0xb9b7ae, t + e * W, y + h / 2, -0.27, 0.05, h)
    w.plate(0x46535a, t, y + h * 0.5, -0.265, W * 0.94, h * 0.15)
  }
  masses(s, look, (w, base, top, level) => {
    if (base !== null) {
      // Bedrooms and the stair tower above the engine floor.
      const n = Math.floor(w.length / 4.6)
      return punched(s, w, 'brick', brick, base, top, level < 3 && n ? row(n, 0.6, w.length - 0.6, { ...sash, y: base + 1.1, w: 1.4, h: 1.5 }) : [])
    }
    const L = w.length,
      [x, , z] = w.at(L / 2, 0, 0),
      v = -(x - 56) * Math.sin(0.3109) + (z - 988) * Math.cos(0.3109),
      u = (x - 56) * Math.cos(0.3109) + (z - 988) * Math.sin(0.3109)
    skin(w, 'brick', dark, 0, L, foot(s, w), y)
    if (L < 2.6) return skin(w, 'brick', brick, 0, L, y, top)
    let holes: Hole[] = []
    if (v < -12.6 && u > 6) holes = row(4, 0.5, L - 2.6, { ...sash, y: y + 0.6, w: 1.7, h: 2.3, deep: 0.7 })
    else if (v < -12 && L > 8) holes = [leaf(2.6, 3.6, 3.7), leaf(6.8, 3.6, 3.7)]
    else if (v < -12) holes = []
    else if (u < -15 && L > 12) holes = [leaf(L - 3.1, 4, 3.9), leaf(L - 8, 4, 3.9), leaf(L - 12.9, 3, 2.9)].map((o) => ({ ...o, t: L - o.t })).concat({ t: 17, ...sash }).filter((o) => o.t + o.w / 2 < L - 0.3)
    else holes = row(Math.max(1, Math.floor(L / 4)), 0.6, L - 0.6, sash)
    punched(s, w, 'brick', brick, y, top, holes)
    for (const o of holes) if (o.solid === door) slats(w, o.t, o.w, o.h)
    if (near) for (const h of [0.95, 2.95]) if (holes.every((o) => o.solid === undefined)) w.plate(dark, L / 2, y + h, 0.025, L, 0.07)
  }, 0.45)
  if (!near) return
  // Names over the doors, a beam above the engines, and the corbelled bay of the tower.
  const north = f.wall(16.9, -13.62, 5.9, -13.92),
    engines = f.wall(5.9, -12.42, -3.6, -12.62)
  lettering(north, 'FIRE DEPARTMENT', 5.6, y + 3.4, 0.08, 0.5, 0x5b4c39, undefined, 0.5)
  ledge(engines, tint(brick, 1.05), 0, engines.length, y + 3.95, y + 5.1, 0.5)
  lettering(engines, 'NO 13', 4.7, y + 4.5, 0.53, 0.5, 0x5b4c39, undefined, 0.5)
  const west = f.wall(-17.5, -8, -18.05, 10.4)
  ledge(west, tint(brick, 1.05), 5.6, west.length, y + 4.1, y + 5.2, 0.5)
  lettering(west, 'ENGINE NO 1', 10.4, y + 4.65, 0.53, 0.42, 0x5b4c39, undefined, 0.5)
  lettering(west, 'HOOK AND LADDER NO 1', 15.2, y + 4.65, 0.53, 0.2, 0x5b4c39, undefined, 0.5)
  const tower = f.wall(-3.6, -13.15, -7.6, -13.15)
  for (const [k, w] of [[0, 1.5], [1, 1.25], [2, 0.95]]) tower.box(tint(brick, 0.95 - k * 0.05), 2, y + 5.1 - k * 0.32, 0.3 - k * 0.09, w, 0.32, 0.6 - k * 0.18)
  tower.box(brick, 2, y + 6, 0.3, 1.5, 1.5, 0.6)
  tower.plate(0x3d484d, 2, y + 7.7, 0.04, 0.5, 1.4)
}

// ----------------------------------------------------------------- tavern
/** The Tavern of 1916 at Twelfth and Lamar: half-timbered gables under green shingles, and the shop beside it. */
function tavern(s: Stage) {
  const { g, near } = s,
    { y, r, t } = fits[s.b.id],
    f = frame(g, -1062, -262, 0.3707),
    plaster = 0xe3dfd4,
    timber = 0x26292a,
    brick = 0x8c4433,
    green = roofTone(s.b.id, 1) ?? 0x3f5a48,
    flat = (t?.[0][0] ?? 0) || r![0][5]
  // The shop: white, low, with glass towards the car park.
  around(f, [-2.3, -12.6, 25, 12.5], (w, side) => {
    const L = w.length
    skin(w, 'plain', 0x9d978b, 0, L, foot(s, w), y)
    punched(s, w, 'plain', 0xdcd8cd, y, flat + 0.4, side === 's' ? row(6, 1, L - 1, { y: y + 0.35, w: 3.5, h: 2.5, bars: [3, 1], glass: 0x3b4a50 }) : side === 'e' ? row(2, 3, L - 3, { y: y, w: 1.2, h: 2.2, solid: 0x6b6f6e }) : [])
  }, 'w')
  flatRoof(s, facing(rect(f, [-2.3, -12.6, 25, 12.5])), flat, { clad: 'plain', paint: 0xdcd8cd, trim: 0xc9c5ba, roof: roofTone(s.b.id, 0) ?? 0xe0dfdb, parapet: 0.4 })
  const walk = f.wall(-2.3, 12.5, 24.4, 12.5)
  walk.box(0xd3cfc4, walk.length / 2, y + 3.55, 1, walk.length, 0.5, 2)
  for (let k = 0; k < 7; k++) walk.box(0x8b8880, 0.6 + (k * (walk.length - 1.2)) / 6, y + 1.6, 1.75, 0.16, 3.4, 0.16)
  // The old pub: glass between brick piers below, plaster and timber above.
  const [, main] = [0, [-14.4, -8.9, -2.3, 12.35]],
    floor = y + 3.7
  around(f, main, (w, side) => {
    const L = w.length,
      n = Math.max(2, Math.round(L / 2.7))
    skin(w, 'plain', 0xd2cec3, 0, L, foot(s, w), y + 0.45)
    punched(s, w, 'plain', timber, y + 0.45, floor, row(n, 0.2, L - 0.2, { y: y + 0.6, w: L / n - 0.75, h: 2.35, bars: [2, 1], glass: 0x2c383c, deep: 0.12, frame: 0x1f2223 }))
    for (let i = 0; i <= n; i++) post(w, 'brick', brick, Math.max(0, 0.2 + ((L - 0.4) * i) / n - 0.24), Math.min(L, 0.2 + ((L - 0.4) * i) / n + 0.24), y - 0.3, floor - 0.35, 0.12)
    punched(s, w, 'plain', plaster, floor, flat, side === 'w' ? [] : row(Math.max(1, Math.round(L / 6)), 0.6, L - 0.6, { y: floor + 0.25, w: 1.2, h: Math.max(0.6, flat - floor - 0.45), bars: [2, 1] }))
    w.plate(timber, L / 2, floor, 0.07, L, 0.3)
  }, 'e')
  g.cap(facing(rect(f, main)), flat - 0.04, tint(green, 0.7))
  const over = { clad: 'plain' as const, paint: plaster, trim: timber, roof: green, overhang: 0.7 }
  for (const w of r!) pitchedRoof(s, w, over)
  // The great gable towards Lamar, with its braces and a band of windows.
  const [x, z, l, w0, , eave, ridge] = r![1]
  void x, void z
  const big = f.wall(-14.72, 1.3 - w0, -14.72, 1.3 + w0),
    m = big.length / 2
  void l
  gable(big, plaster, 0, big.length, eave - 0.1, ridge - 0.15, -0.02)
  pane(big, 0x7f8f93, m - 2.3, m + 2.3, floor + 1, floor + 2.6, 0.05, 3, 1, 4790)
  const bars: [number, number, number, number][] = [[0.3, floor + 0.85, big.length - 0.3, floor + 0.85], [m - 2.4, floor + 2.75, m + 2.4, floor + 2.75], [m, floor + 2.75, m, ridge - 0.5], [m - 1.2, floor + 2.75, m - 1.2, ridge - 1.7], [m + 1.2, floor + 2.75, m + 1.2, ridge - 1.7], [m - 2.4, floor + 0.85, m - 2.4, floor + 2.75], [m + 2.4, floor + 0.85, m + 2.4, floor + 2.75], [m - 1.4, floor + 3.6, m + 1.4, floor + 3.6]]
  for (let k = 0; k < 8; k++) {
    const a = 0.4 + (k * (big.length - 0.8)) / 8,
      b = 0.4 + ((k + 1) * (big.length - 0.8)) / 8
    bars.push([a, floor + 0.1, b, floor + 0.8], [a, floor + 0.8, b, floor + 0.1])
  }
  timbers(s, big, timber, bars, 0.16)
  // The open deck at the north end stands on posts under its own roof.
  around(f, [-12.5, -16.1, -5.6, -8.9], (w, side) => {
    const L = w.length
    w.box(0x34383a, L / 2, floor - 0.12, -0.2, L, 0.24, 0.4)
    for (const t of [0.2, L / 2, L - 0.2]) w.box(t === L / 2 ? timber : brick, t, y + 1.7, -0.2, 0.4, 3.6, 0.4), w.box(timber, t, (floor + eave) / 2 - 0.1, -0.2, 0.2, eave - floor, 0.2)
    if (!near) return
    for (const h of [0.1, 0.55, 1]) w.plate(timber, L / 2, floor + h, -0.12, L, 0.07)
    for (let t = 0.3; t < L; t += 0.3) w.plate(timber, t, floor + 0.55, -0.12, 0.04, 0.95)
    if (side === 'n') gable(w, 0x8a5138, 0.2, L - 0.2, eave, r![0][6] - 0.3, 0.02)
  }, 's')
  g.cap(facing(rect(f, [-12.5, -16.1, -5.6, -8.9])), floor, 0x6a5c4a)
  if (near) lettering(big, 'THE TAVERN', m, floor + 0.05, 0.12, 0.36, 0xd9d4c6, undefined, 0.5)
}

// ------------------------------------------------------------- Saint Elias
/** Saint Elias, the Orthodox church of 1934 on East Eleventh: rough limestone, and a tower with a pale dome. */
function elias(s: Stage) {
  const { g, near } = s,
    { y, r } = fits[s.b.id],
    f = frame(g, 320.6, 321, 0.3133),
    stone = 0xb9ad94,
    pale = 0xd9cfb6,
    [nave, hall] = r!,
    lancet: Omit<Hole, 't'> = { y: y + 3.6, w: 1, h: 2.9, head: 'point', bars: [2, 3], glass: 0x3a4a66, deep: 0.35, trim: pale, band: 0.22, frame: 0xcfc6ae }
  around(f, [-5.55, -11, 5.4, 11.45], (w, side) => {
    const L = w.length
    skin(w, 'stone', tint(stone, 0.9), 0, L, foot(s, w), y)
    punched(s, w, 'stone', stone, y, nave[5], side === 's' ? row(2, 0.9, 5.6, lancet) : side === 'n' ? [] : row(5, 1, L - 1, lancet))
    if (near && (side === 'e' || side === 'w')) for (let k = 1; k < 5; k++) post(w, 'stone', tint(stone, 0.96), 1 + ((L - 2) * k) / 5 - 0.3, 1 + ((L - 2) * k) / 5 + 0.3, y - 0.4, nave[5] - 1.6, 0.4)
  })
  g.cap(facing(rect(f, [-5.55, -11, 5.4, 11.45])), nave[5] - 0.05, 0x6d6a64)
  pitchedRoof(s, nave, { clad: 'stone', paint: stone, trim: pale, roof: roofTone(s.b.id, 1) ?? 0x55504c, overhang: 0.12 })
  // The old hall behind, the lean-to on the west and the white annex on the east.
  around(f, [-5.55, -30.1, 5.3, -11], (w, side) => {
    skin(w, 'stone', tint(stone, 0.92), 0, w.length, foot(s, w), y)
    punched(s, w, 'plain', 0xcbc0a8, y, hall[5], side === 'n' ? row(3, 1, w.length - 1, { ...lancet, y: y + 1.2, h: 1.7, head: undefined }) : row(5, 1, w.length - 1, { ...lancet, y: y + 1.2, h: 1.8, head: undefined }))
  }, 's')
  g.cap(facing(rect(f, [-5.55, -30.1, 5.3, -11])), hall[5] - 0.05, 0x6d6a64)
  pitchedRoof(s, hall, { clad: 'plain', paint: 0xcbc0a8, trim: pale, roof: roofTone(s.b.id, 1) ?? 0x55504c, overhang: 0.3 })
  for (const [q, h, c] of [[[-8.65, -15, -5.55, -2.6], hall[5] - 0.6, 0xc4bba6], [[5.4, 4.5, 12.8, 7.2], hall[5] - 0.6, 0xdcd9d0]] as [number[], number, number][]) {
    around(f, q, (w) => {
      skin(w, 'plain', tint(c, 0.9), 0, w.length, foot(s, w), y)
      punched(s, w, 'plain', c, y, h, w.length > 6 ? row(3, 0.6, w.length - 0.6, { y: y + 1, w: 1, h: 1.4, bars: [2, 2] }) : [])
    })
    g.cap(facing(rect(f, q)), h, 0xc9c6bd)
  }
  // The tower carries the door; a wide stair climbs to it from the street.
  const T = [1.95, 7.2, 6.2, 12.3],
    Y = nave[6] + 1.6,
    sill = y + 2.3
  around(f, T, (w, side) => {
    const L = w.length,
      m = L / 2
    skin(w, 'stone', tint(stone, 0.92), 0, L, foot(s, w), y)
    const bell: Hole[] = [-0.62, 0.62].map((d) => ({ ...lancet, t: m + d, y: Y - 4.4, w: 0.85, h: 2.4 }))
    punched(s, w, 'stone', stone, y, Y, side === 's' ? [{ t: m, y: sill, w: 1.9, h: 3.4, head: 'point', solid: 0x7a4a2f, deep: 0.45, trim: pale, band: 0.4 }, ...bell] : bell)
    if (near) {
      ledge(w, pale, -0.12, L + 0.12, Y - 1.1, Y - 0.85, 0.14)
      ledge(w, pale, -0.18, L + 0.18, Y - 0.25, Y + 0.15, 0.2)
      if (side === 's') gable(w, pale, m - 1.7, m + 1.7, sill + 3.75, sill + 5.4, 0.12), timbers(s, w, 0xa89c82, [[m, sill + 0.1, m, sill + 3.2]], 0.05)
    }
  })
  g.cap(facing(rect(f, T)), Y, pale)
  const [x, z] = f.p(4.08, 9.75)
  g.cyl(pale, x, Y + 0.25, z, 2, 0.5, 0, 0, near ? 14 : 8)
  dome(g, 0xc9c39b, x, Y + 0.45, z, 1.95, 2.3, near)
  block(f, 0xc9a94a, 4.08, 9.75, Y + 2.6, Y + 4.6, 0.12, 0.12)
  block(f, 0xc9a94a, 4.08, 9.75, Y + 3.8, Y + 3.93, 1.1, 0.12)
  if (near) {
    const w = f.wall(1.95, 12.35, 6.2, 12.35),
      out = stairs(s, w, 0xd8d0bd, 2.1, 3, sill, 0.9)
    w.box(0xd8d0bd, 2.1, sill - 1.2, 0.45, 3, 2.4, 0.9)
    for (const k of [-1, 1]) w.box(tint(stone, 1.05), 2.1 + k * 1.7, sill - 1.3, 0.6 + out * 0.28, 0.4, 3.4, out * 0.56 + 1.2)
  }
}

// ----------------------------------------------------------- Buford Tower
/** Buford Tower: the fire drill tower of 1930, brick with five arched windows a side and an open top. */
function buford(s: Stage) {
  const { g, near } = s,
    { y, r } = fits[s.b.id],
    f = frame(g, -569.7, 1227.4, 0.2253),
    brick = 0xa06f45,
    stone = 0xd8d0bd,
    [w0] = r!,
    eave = w0[5],
    arch: Omit<Hole, 't'> = { y: 0, w: 1.05, h: 1.9, head: 'round', bars: [2, 4], frame: 0x2f3432, deep: 0.28, glass: 0x33403f, trim: tint(brick, 0.8), band: 0.2 }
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
  void g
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
}
void ({} as Frame), void ({} as Point), void wingRing
