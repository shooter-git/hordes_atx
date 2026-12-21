import { wall } from './frontage'
import { type Batch, type V } from './mesh'
import {
  garagePoint,
  deckHeight,
  northDrive,
  driveFloor,
  columns,
  bayRun,
  eastTurn,
  driveCuts,
  slab,
  garageFloor,
  halfWidth as W,
  halfLength as D,
  split,
  turn,
  upperEdge,
  stations,
  lampU,
  lampY,
  cores,
  stairWell,
  stairCap,
} from './garagePlan'

const concrete = 0xb5aa96,
  trim = 0xd2c4ac,
  inside = 0x726f68,
  shadow = 0x4a4944,
  edge = 0x958979,
  steel = 0x53534e
const at = (u: number, v: number, y: number): V => {
  const [x, z] = garagePoint(u, v)
  return [x, y, z]
}
const box = (g: Batch, c: number, u: number, v: number, y: number, w: number, d: number, h: number) =>
  g.box(c, ...at(u, v, y), w, h, d, -0.312)

// A single ramp station supplies the deck, its soffit and the continuous
// wall band. Parameterize them together to avoid steps at the flat turns.
function deck(
  g: Batch,
  a: number,
  b: number,
  n: number,
  s: number,
  south: boolean,
  levelIndex: number,
  near: boolean
) {
  const y = deckHeight(a, south, levelIndex),
    Y = deckHeight(b, south, levelIndex)
  const level = (u: number, v: number, h: number) => at(u, v, (u === a ? y : Y) + h)
  const horizontal = (c: number, lo: number, hi: number, dy: number) => {
    g.quad(level(a, lo, dy), level(a, hi, dy), level(b, hi, dy), level(b, lo, dy), c)
  }
  if (levelIndex && near) {
    // Bake the contact gradient into the concrete. The open ends have
    // no central wall, so the shadow fades out at the turn.
    const divide = a >= turn && b <= eastTurn
    const open = south ? s : n
    const band = (v: number, ao: number) => [v, ao]
    const lip = south ? n : s
    const step = open - lip
    const bands = [
      band(lip, divide ? 0.34 : 0.82),
      band(lip + step * 0.17, 0.74),
      band(lip + step * 0.44, 1.04),
      band(lip + step * 0.76, 0.85),
      band(open, 0.55),
    ]
    if (!south) bands.reverse()
    for (let i = 1; i < bands.length; i++) {
      const [lo, l] = bands[i - 1],
        [hi, h] = bands[i]
      const j = g.pos.length / 3
      for (const u of [a, b]) {
        g.vertex(...level(u, lo, 0), inside, u / 6, lo / 6, l)
        g.vertex(...level(u, hi, 0), inside, u / 6, hi / 6, h)
      }
      g.idx.push(j, j + 1, j + 3, j, j + 3, j + 2)
    }
  } else horizontal(levelIndex === 0 ? 0x88847c : inside, n, s, 0)
  if (near) horizontal(shadow, n, s, -0.285)
  for (const t of [a, b])
    g.quad(level(t, n, 0), level(t, s, 0), level(t, s, -0.285), level(t, n, -0.285), edge)
  for (const v of [n, s]) {
    const face = (c: number, q: number, h: number, H: number) =>
      g.quad(level(a, q, h), level(b, q, h), level(b, q, H), level(a, q, H), c)
    const outside = Math.abs(v) === D

    const divider = v === split && south && a >= turn && (levelIndex === 0 || a < eastTurn)
    if (!outside && !divider) {
      face(edge, v, -0.285, 0)
      continue
    }
    const sign = v === s ? 1 : -1
    const q = v - 0.204 * sign
    face(outside ? concrete : edge, v, outside ? -0.79 : -0.285, 1.05)
    face(0x948d7f, q, outside ? -0.79 : -0.255, 1.05)
    horizontal(trim, Math.min(q, v), Math.max(q, v), 1.05)
    if (near) {
      face(0x625d54, v + 0.017 * sign, -0.787, -0.633)
      face(trim, v + 0.021 * sign, 0.971, 1.048)
      face(0x887d70, v + 0.019 * sign, 0.528, 0.554)
      if (divider && a < eastTurn) face(inside, v, -3.05, 0)
    }
    for (const t of [a, b])
      g.quad(level(t, q, -0.285), level(t, v, -0.285), level(t, v, 1.05), level(t, q, 1.05), edge)
  }
}

function endWall(g: Batch, u: number, n: number, s: number, h: number, near: boolean) {
  const width = s - n,
    v = (s + n) / 2
  box(g, concrete, u, v, h + 0.13, 0.2, width, 1.84)
  if (!near) return
  box(g, trim, u, v, h + 0.998, 0.243, width, 0.099)
  box(g, edge, u, v, h - 0.712, 0.224, width, 0.15)
}

// Navigational paint is fictional. Keep it inside, down on the decks,
// with a clear aisle at each driveway and around both ends of the split.
function rampMarkings(g: Batch, south: boolean, level: number) {
  const sign = south ? 1 : -1
  const point = (x: number, z: number) => at(x, z, deckHeight(x, south, level) + 0.016)
  const stripe = (u: number, v: number, w: number, d: number, color: number) => {
    const left = u - w / 2,
      right = u + w / 2
    const cuts = [left, ...stations.filter((x) => x > left && x < right), right]
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1],
        b = cuts[i],
        n = v - d / 2,
        s = v + d / 2
      g.quad(point(a, n), point(a, s), point(b, s), point(b, n), color)
    }
  }
  const cream = 0xcac3a9,
    amber = 0xe1ae49
  if (south || level < 6) {
    for (let j = 0; j <= 15; ++j) {
      const x = -17.8 + 2.99 * j
      if (!south && (x > 23 || (level === 5 && x > -9 && x < 0))) continue
      stripe(x, sign * 16.83, 0.102, 5.14, (j + level) % 4 ? cream : 0xb6b097)
      stripe(x, sign * 14.3, 0.55, 0.1, cream)
    }
    const lane = sign * 9.5
    for (let x = -17; x <= 19; x += 4.4) stripe(x, lane, 2.1, 0.105, amber)
    // Right-hand traffic. Only the uphill arrows are yellow.
    for (const x of [-11, 12]) {
      for (const dir of [-1, 1]) {
        const v = lane + dir * 1.99
        const color = dir === sign ? amber : cream
        stripe(x - dir * 0.16, v, 1.96, 0.19, color)
        const tip = (a: number, b: number) => point(x + dir * a, v + b)
        for (const s of [-1, 1]) {
          g.quad(tip(1.4, 0), tip(0.38, s * 0.62), tip(0.23, s * 0.49), tip(1, 0), color)
        }
      }
    }
    // Painted rub guards wrap the aisle pillars at bumper height.
    for (const u of columns.slice(1, -1)) {
      const y = deckHeight(u, south, level),
        v = split + sign * 0.38
      box(g, 0x483f34, u, v, y + 0.42, 0.576, 0.55, 0.85)
      for (const dy of [0.42, 0.72]) box(g, amber, u, v, y + dy, 0.59, 0.562, 0.145)
    }
  }
  // Lead around the switchbacks, keeping markings off the sloped sills.
  const x = south ? 23.7 : -24
  stripe(x, sign * 5, 0.103, 1.86, amber)
  const z = sign * 2.5
  stripe(x + sign * 1.82, z, 0.19, 1.92, amber)
  for (const s of [-1, 1]) {
    const p = (a: number, b: number) => point(x + sign * 1.82 + s * b, z - sign * a)
    g.quad(p(1.39, 0), p(0.34, 0.62), p(0.19, 0.49), p(1, 0), amber)
  }
}

function paint(g: Batch) {
  // Faded markings and control joints follow the same slope as the feet.
  const strip = (a: number, b: number, n: number, s: number, tint: number, dy = 0.024) => {
    const pt = (x: number, z: number) => at(x, z, garageFloor(x, z) + dy)
    const cuts = [a, ...stations.filter((u) => u > a && u < b), b]
    for (let j = 1; j < cuts.length; j++) {
      const l = cuts[j - 1],
        r = cuts[j]
      g.quad(pt(l, n), pt(l, s), pt(r, s), pt(r, n), tint)
    }
  }
  const ochre = 0xe7bb63
  // Keep the west turnaround clear at the landing.
  for (const side of [-1, 1]) {
    strip(-27, -23, 2 * side - 0.065, 2 * side + 0.065, ochre)
    strip(-25 + side * 2 - 0.065, -25 + side * 2 + 0.065, -2, 2, ochre)
    for (let i = 0; i < 5; i++) {
      const u = -25 + side * (2.36 + i * 0.4)
      strip(u - 0.086, u + 0.086, -2, 2, 0xbea060)
    }
  }
  for (const side of [-1, 1]) {
    for (const i of [-15.8, -7.8, 0.2, 8.2, 16.2, 24.2])
      strip(
        i,
        i + 0.043,
        side < 0 ? -D + 0.25 : split + 0.28,
        side < 0 ? split - 0.16 : D - 0.25,
        0x666159,
        0.014
      )
    const curb = side * (D - 0.33)
    for (let j = 0; j < 16; j++) {
      const u = -19.23 + 2.68 * j
      strip(
        u - 0.047,
        u + 0.047,
        Math.min(curb, curb - 5.36 * side),
        Math.max(curb, curb - 5.36 * side),
        j % 3 === 0 ? 0xccc6af : 0xe0d9c2
      )
      if (j === 15) continue
      const v = curb - side * 0.83
      const a = at(u + 1.34, v, garageFloor(u + 1.34, v) + 0.074)
      g.box(
        0xb7afa0,
        ...a,
        1.68,
        0.156,
        0.19,
        -0.312,
        0,
        Math.atan((garageFloor(u + 2.18, v) - garageFloor(u + 0.5, v)) / 1.68)
      )
    }
    const v = side < 0 ? -10.7 : 10.75
    for (const u of [-14, 6, 17]) {
      strip(u - 1, u + 1, v - 0.074, v + 0.074, 0xd3b361)
      for (const z of [-1, 1]) {
        const p = (dx: number, dz: number) =>
          at(u + side * dx, v + z * dz, garageFloor(u + side * dx, v + z * dz) + 0.029)
        g.quad(p(1, 0), p(0.14, 0.49), p(0.1, 0.36), p(0.72, 0), 0xd3b361)
      }
    }
  }
}

// The slab pair joins at the west. At the east the top strip turns
// around the tall stair enclosure, above the lower north approach.
export function parkingGarage(
  g: Batch,
  lights: Batch,
  ground: (x: number, z: number) => number,
  near: boolean
) {
  // Each western return joins the two ramps on that storey. The
  // eastern return crosses the split onto the north ramp one level up.
  const cuts = [
    ...new Set([...stations, ...driveCuts.filter((d) => d.north).flatMap((d) => [d.a, d.b])]),
  ].sort((a, b) => a - b)
  for (let level = 0; level <= 6; level++) {
    const spans = level >= 5 ? cuts : stations
    for (let i = 1; i < spans.length; i++) {
      const a = spans[i - 1],
        b = spans[i]
      const recess = northDrive((a + b) / 2) === level
      const north = recess ? -D + bayRun : -D
      if (a === upperEdge && level <= 2) {
        // The stair well is open through the decks above the San Antonio level.
        deck(g, a, stairWell.a, north, split, false, level, near)
        deck(g, stairWell.a, b, north, stairWell.n, false, level, near)
        deck(g, stairWell.a, b, stairWell.s, split, false, level, near)
      } else if (level < 6 || b <= turn) deck(g, a, b, north, split, false, level, near)
      deck(g, a, b, split, D, true, level, near)
    }
    endWall(g, -W + 0.1, -D, D, deckHeight(-W, false, level), near)
    if (level === 0) {
      deck(g, upperEdge, W, -11.17, split, true, 0, near)
      endWall(g, upperEdge, -11.17, split, slab(W, true), near)
    }
  }
  // Close the back of the lowest return where the western cut ends.
  box(g, inside, turn - 0.07, (-D + split) / 2, 24.43, 0.14, D + split, 3.2)
  // A retaining wall below San Antonio keeps the lower ramps enclosed.
  box(g, inside, W - 0.15, 0, 25.14, 0.3, D * 2, 10.95)
  for (const { a, b, n, s, y } of cores) {
    const u = (a + b) / 2,
      v = (n + s) / 2
    if (a >= upperEdge) {
      // The north stair is open below its projecting roof. Under the roof,
      // walls close the head of the stair on three sides; the south side
      // opens onto the pad.
      box(g, 0xdac5a7, u, v, (y + stairCap) / 2, b - a, s - n, y - stairCap)
      const wallY = (43.74 + stairCap) / 2,
        wallH = stairCap - 43.74
      box(g, 0xdac5a7, a + 0.095, v, wallY, 0.19, s - n, wallH)
      box(g, 0xdac5a7, b - 0.095, v, wallY, 0.19, s - n, wallH)
      box(g, 0xdac5a7, u, n + 0.1, wallY, b - a, 0.2, wallH)
      box(g, 0x655e54, u, v, y - 0.078, b - a + 0.18, s - n + 0.22, 0.148)
      box(g, shadow, a + 0.096, v, 37.13, 0.192, s - n, 13.24)
      continue
    }
    box(g, 0xb2a48b, u, v, (y + 20) / 2, b - a, s - n, y - 20)
    box(g, trim, u, v, y - 0.104, b - a + 0.147, s - n + 0.147, 0.198)
    if (!near) continue
    box(g, steel, u, v, y - 0.265, b - a + 0.11, s - n + 0.11, 0.113)
    for (let z = 29; z < y - 0.5; z += 0.483) box(g, edge, u, v, z, b - a + 0.042, s - n + 0.042, 0.018)
    for (const side of [-1, 1]) {
      const face = wall(
        g,
        garagePoint(u + (side * (b - a)) / 2, v),
        garagePoint(u + (side * (b - a)) / 2, v - side),
        0
      )
      face.plate(0x5a5a50, 0, y - 1.22, 0.047, 1.42, 0.91)
      for (let i = 0; i < 7; i++) face.plate(0x888478, 0, y - 1.58 + i * 0.117, 0.065, 1.41, 0.047)
    }
  }
  for (const [i, u] of lampU.entries()) {
    const base = garageFloor(u, 1.7),
      top = lampY[i]
    const pole = (color: number, r: number, h: number, y: number) =>
      g.cyl(color, ...at(u, 1.7, y), r, h, 0, 0, near ? 10 : 5)
    pole(steel, 0.091, top - base - 0.16, (base + top - 0.16) / 2)
    pole(0x98917e, 0.143, 0.78, base + 0.39)
    box(g, 0x44413f, u, 1.7, top - 0.091, 0.237, 1.445, 0.182)
    for (const d of [-1, 1]) {
      box(g, steel, u, 1.7 + d * 0.79, top - 0.103, 0.447, 0.61, 0.184)
      box(lights, 0xffe8b2, u, 1.7 + d * 0.79, top - 0.22, 0.349, 0.513, 0.064)
    }
  }
  // A stepped plinth buries the lowest edge in the street at every
  // station. Openings above it reveal actual decks and interior supports.
  const pier = (u: number, v: number, south: boolean) => {
    const high = slab(u, south),
      low = Math.min(ground(...garagePoint(u, v)) - 0.82, high - 18.6)
    box(g, concrete, u, v, (low + high) / 2, 0.557, 0.528, high - low)
    if (near && Math.abs(v) > 18) {
      const z = v + Math.sign(v) * 0.259
      box(g, trim, u, z, (low + high) / 2, 0.414, 0.109, high - low)
    }
  }
  for (const s of [-1, 1]) {
    for (const [j, u] of columns.entries()) {
      pier(u, (D - 0.296) * s, s > 0)
      if (near) pier(u, split + 0.38 * s, s > 0)
      if (!near || j === columns.length - 1) continue
      const m = (u + columns[j + 1]) / 2
      for (let k = 1; k <= 6; k++) {
        if (k === 6 && s < 0 && m > turn) continue
        const y = deckHeight(m, s > 0, k) + 2.51
        box(g, shadow, m, (D - 2.44) * s, y + 0.094, 0.226, 5.06, 0.328)
        if ((j + 2 * k) % 3 === 0) box(lights, 0xffddab, m, (D - 3.18) * s, y - 0.097, 1.59, 0.163, 0.073)
      }
    }
  }
  // Downlights above each driving aisle repeat along the split.
  if (near)
    for (let level = 1; level <= 6; level++)
      for (const side of [-1, 1]) {
        rampMarkings(g, side > 0, level)
        for (const u of [-25, -13, 0, 13, 24]) {
          if (side < 0 && level === 6 && u > turn) continue
          const y = deckHeight(u, side > 0, level) + 2.66
          box(g, steel, u, side * 8, y + 0.061, 0.28, 1.47, 0.104)
          box(lights, 0xffedc2, u, side * 8, y, 0.21, 1.36, 0.044)
        }
      }
  // A continuous return on the lower storeys follows both slopes.
  // The west wall has no slot returns at any level.
  const top = slab(-W, false) + 1.05
  const west = wall(g, garagePoint(-W, -D), garagePoint(-W, D), 0)
  west.plate(concrete, D, (19 + top) / 2, 0.014, D * 2, top - 19)
  west.box(trim, D, top - 0.081, 0.012, D * 2, 0.158, 0.29)
  if (near) {
    for (let j = 1; j < 10; j++) west.plate(edge, (j * D) / 5, (top + 19) / 2, 0.031, 0.042, top - 19)
    for (let j = 0; j < 7; j++) {
      west.plate(0x877f70, D, top - 0.58 - j * 3.05, 0.035, D * 2, 0.063)
      west.plate(trim, D, top - 0.513 - j * 3.05, 0.036, D * 2, 0.029)
    }
  }
  for (const side of [-1, 1]) {
    const cuts = [
      ...Array.from({ length: 17 }, (_, i) => -W + (2 * W * i) / 16),
      ...driveCuts.filter((d) => d.north).flatMap((d) => [d.a, d.b]),
    ].sort((a, b) => a - b)
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1],
        b = cuts[i]
      if (side < 0 && driveCuts.some((d) => d.north && a >= d.a && b <= d.b)) continue
      const v = side * (D - 0.241)
      const h = (x: number) => Math.max(slab(x, side > 0) - 13.98, ground(...garagePoint(x, v)) + 1.61)
      g.quad(at(a, v, 18), at(b, v, 18), at(b, v, h(b)), at(a, v, h(a)), 0x877d6c)
    }
  }
  sanAntonio(g, lights, near)
  approaches(g, ground)
  if (near) {
    paint(g)
    // Corner guards, gasket frames and metal drains at the exposed ends.
    for (const side of [-1, 1]) {
      for (const u of [-30.71, 30.71]) {
        const v = side * (D + 0.063)
        const lo = ground(...garagePoint(u, v))
        const hi = slab(u, side > 0) + 0.84
        box(g, edge, u, v, (lo + hi) / 2, 0.126, 0.136, hi - lo)
        for (let y = hi - 0.42; y > lo; y -= 3.05) box(g, steel, u, v, y, 0.22, 0.155, 0.093)
      }
    }
  }
}

// The City survey fixes the pavement edges only. Use plain recessed
// openings with a dark interior. No invented foyer, signage or hardware.
function approaches(g: Batch, ground: (x: number, z: number) => number) {
  for (const { north, a, b, mouth, neck } of driveCuts) {
    const pt = (t: number, d: number) => (north ? garagePoint(t, -D - d) : garagePoint(W + d, t))
    const grade = (t: number, d: number) => ground(...pt(t, d))
    const point = (t: number, d: number, h: number): V => {
      const [x, z] = pt(t, d)
      return [x, h, z]
    }
    const level = north ? northDrive((a + b) / 2)! : a < 0 ? 3 : 4
    const top = north ? deckHeight(b, false, level - 1) - 0.8 : 32.55
    const end = north ? bayRun : 0
    const sill = (t: number, d: number) =>
      point(t, d, d < 0 ? driveFloor(t, -d, level, ground) : grade(t, d) + 0.089)
    if (north) {
      // The sloping threshold joins the assigned deck without a back wall.
      for (const t of [a, b]) {
        g.quad(point(t, 0, 19), point(t, -end, 19), point(t, -end, top), point(t, 0, top), 0x645e55)
      }
      g.quad(point(a, 0, top), point(a, -end, top), point(b, -end, top), point(b, 0, top), shadow)
      const lip = (t: number) => deckHeight(t, false, level - 1)
      g.quad(point(a, 0, top), point(a, 0, lip(a)), point(b, 0, lip(b)), point(b, 0, top), concrete)
    }
    // Blend the apron through the curb into the registered road, then
    // taper to a shadowed ramp inside the wall.
    const spans = [
      ...(north ? [[a, b, -end]] : []),
      [a, b, 0],
      [neck[0], neck[1], north ? 3.1 : 1.84],
      ...(north
        ? []
        : a < 0
          ? [
              [-3.52, 0.28, 4.36],
              [-3.71, 0.51, 5.36],
            ]
          : [
              [4.92, 9.17, 4.36],
              [4.62, 9.33, 5.36],
            ]),
      [mouth[0], mouth[1], north ? 5.34 : 6.18],
    ]
    for (let k = 1; k < spans.length; k++) {
      const [l, r, d] = spans[k - 1],
        [L, R, D] = spans[k]
      if (!north) {
        for (const [a, b] of [
          [l, L],
          [r, R],
        ]) {
          const p = sill(a, d),
            q = sill(b, D)
          g.quad(p, q, [q[0], q[1] - 0.42, q[2]], [p[0], p[1] - 0.42, p[2]], 0x8c8477)
        }
      }
      for (let j = 0; j < 6; j++) {
        const side = (t: number, h: number, i: number, v: number) => sill(t + ((h - t) * i) / 6, v)
        g.quad(
          side(l, r, j, d),
          side(l, r, j + 1, d),
          side(L, R, j + 1, D),
          side(L, R, j, D),
          north && k === 1 ? 0x58564f : 0xb0a99c
        )
      }
    }
  }
}

// Four bands from 2017 class 6 returns. The 2013 city panorama and
// 2016 park photo show the open stairs, paired metal fins and rail.
// The visible street-level slots have low sills between the drives.
function sanAntonio(g: Batch, lights: Batch, near: boolean) {
  const cream = 0xd1c9b9,
    bronze = 0x325755
  const piers = [-D + 0.42, -7.86, 1.64, 11.46, D - 0.38]
  const bands = [
    [32.55, 34.13],
    [35.7, 37.2],
    [38.74, 40.29],
    [41.79, 43.82],
  ]
  for (const v of piers) {
    box(g, cream, W - 0.221, v, 36.41, 0.421, 0.741, 14.72)
  }
  for (const [i, [y, h]] of bands.entries()) {
    box(g, cream, W - 0.123, 0, (y + h) * 0.5, 0.246, D * 2, h - y)
    if (!near) continue
    box(g, 0xbca789, W + 0.004, 0, y + 0.035, 0.022, D * 2, 0.055)
    box(g, 0xf0ddbf, W + 0.009, 0, h - 0.048, 0.028, D * 2, 0.057)
    if (i === 3) {
      box(g, 0x827d73, W + 0.018, 0, h - 0.416, 0.048, D * 2, 0.028)
      box(g, 0x705f53, W - 0.117, 0, h - 0.035, 0.36, D * 2 + 0.12, 0.078)
    }
    if (i === 0) continue
    const lo = bands[i - 1][1],
      mid = (lo + y) / 2
    for (let j = 0; j < 4; j++) {
      const a = piers[j] + 0.39,
        b = piers[j + 1] - 0.39
      box(g, bronze, W + 0.051, (a + b) / 2, lo + 0.52, 0.072, b - a, 0.065)
      for (let k = 0; k <= 4; k++) {
        const v = a + 0.19 + ((b - a - 0.38) * k) / 4
        for (const side of [-1, 1]) {
          box(g, bronze, W + 0.048, v + 0.078 * side, mid, 0.082, 0.064, y - lo + 0.642)
          box(g, 0x527675, W + 0.091, v + 0.078 * side, mid, 0.012, 0.015, y - lo + 0.624)
        }
        if (k > 0 && k < 4) {
          const streak = 0.23 + ((k * 7 + j * 3 + i * 11) % 9) / 15
          const t = v + 0.09
          g.quad(
            at(W + 0.022, t - 0.112, lo - 0.28),
            at(W + 0.022, t + 0.106, lo - 0.28),
            at(W + 0.022, t + 0.02, lo - streak),
            at(W + 0.022, t - 0.038, lo - streak),
            0xbfb8ab
          )
        }
      }
      if (j > 0) box(lights, 0xfff6d8, W - 2.9, (a + b) * 0.5, y - 0.24, 0.165, 1.32, 0.064)
    }
  }
  // The ground slot continues behind the outer columns. The short
  // upstands break at the two measured driveway edges.
  for (const [l, r] of [
    [-D, driveCuts[2].a],
    [driveCuts[2].b, driveCuts[3].a],
    [driveCuts[3].b, D],
  ]) {
    box(g, cream, W - 0.145, (l + r) / 2, 29.155, 0.283, r - l, 4.114)
  }
  // At the north end, paired half flights rise behind each horizontal slot.
  for (let i = 0; i < 4; i++) {
    const y = 30.58 + 3.05 * i
    for (const side of [-1, 1]) {
      const u = side < 0 ? 30.59 : 29.27
      const h = y + (side < 0 ? 0 : 1.525)
      const v = -14.22
      const p = (t: number, dy: number) => at(u, v + side * (t - 0.5) * 3.31, h + 1.525 * t + dy)
      g.quad(p(0, 0), p(1, 0), p(1, -0.28), p(0, -0.28), 0xb0a28a)
      // From afar the treads merge into one sloped surface along their nosings.
      if (!near) {
        const q = (t: number, du: number) => at(u + du, v + side * (t - 0.5) * 3.31, h + 1.525 * t + 0.047)
        g.quad(q(0, -1.015), q(0, 0.005), q(1, 0.005), q(1, -1.015), 0xc8bba6)
      } else
        for (let j = 0; j < 9; j++) {
          const k = (j + 0.5) / 9
          box(
            g,
            0xc8bba6,
            u - 0.505,
            v + side * (k - 0.5) * 3.31,
            h + 1.525 * k - 0.038,
            1.02,
            0.371,
            0.17
          )
        }
      box(g, 0xb8ab92, 29.96, v + side * 2.32, h + 1.404, 2.26, 1.38, 0.242)
    }
  }
}
