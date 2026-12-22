import type { Building, Point } from './world'
import { hash, type Batch } from './mesh'
import type { Face } from './frontage'
import { face, windows, shelf, mechanical, type Ground, type Pass } from './lavacaDetails'
import { floodPool, floodWall, lateOffice, openLobby, probeWindows } from './windowGrid'
import { openDecks, weathered } from './weathered'
import { lettering } from './rioLetters'
import { disc, siteProps } from './siteProps'
import { stalls } from './policeYard'
import { siteFrame, outward } from './siteFrame'
import {
  annexRoof,
  annexTop,
  barriers,
  barrierSize,
  bed,
  courtRoof,
  courtTop,
  deckLevels,
  deckRise,
  dockRoof,
  doorDepth,
  eastSteps,
  fence,
  flagpoles,
  garageEast,
  garageRings,
  garageWest,
  gate,
  isPoliceHq,
  linkRoof,
  lowDepth,
  lowRoof,
  northSteps,
  overhang,
  patrolRoof,
  patrolTop,
  policeAngle,
  policeLamps,
  policeGarage,
  policePoint,
  policeRings,
  prow,
  terrace,
  towerRoof,
  towerTop,
  upperSoffit,
} from './policeHqPlan'

const brick = 0xb99d7f,
  bricks = [0xb99d7f, 0xb4967a, 0xbea388],
  brickDark = 0x9d846a,
  tan = 0xa98a62,
  cope = 0xc4b094,
  glass = 0x2a3338,
  frame = 0x3a3733,
  shadow = 0x1d1c1b,
  roof = 0x9a948a,
  steel = 0x8b9092,
  paver = [0xb4aa9b, 0xaca294, 0xb9af9f],
  navy = 0x20315c

type Finish = { lamp?: number; rows?: number[]; c?: number | number[]; cast?: boolean; l?: number; r?: number; d?: number }
const masonry = (o: Pass, f: Face, y: number, Y: number, w: Finish = {}) =>
  weathered(f, { y, Y, c: bricks, near: o.near, grade: o.ground, rows: [16.2, 20.4, 24.6, 28.8, 33], ...w })
// Runs of dirt at uneven spacing below a coping or along a sill.
function weep(o: Pass, stain: ReturnType<typeof weathered>, l: number, r: number, y: number, seed: number, drop = 1.7) {
  if (!o.near) return
  for (let i = 0, t = l + 0.5; t < r - 0.3; i++) {
    const k = (hash(seed + ':' + i) % 97) / 97
    stain(t, y, 0.16 + 0.34 * k, drop * (0.55 + 0.6 * k), 0.16 + 0.24 * k)
    t += 1.5 + 3.6 * ((hash(i + ':' + seed) % 89) / 89)
  }
}
// Light whatever was drawn since vertex `start` as if fittings hung at `lamp`.
function underLamps(g: Batch, start: number, lamp: number) {
  for (let i = start; i < g.pos.length / 3; i++) {
    g.uv[i * 2] = floodWall + 1.3
    g.uv[i * 2 + 1] = g.pos[i * 3 + 1] - lamp
  }
}
// Repaint what was drawn since `start` as ground under one pool of light.
function pooled(g: Batch, start: number, u: number, v: number) {
  const [x, z] = policePoint(u, v)
  for (let i = start; i < g.pos.length / 3; i++) {
    g.uv[i * 2] = floodPool + g.pos[i * 3] - x
    g.uv[i * 2 + 1] = g.pos[i * 3 + 2] - z
  }
}
// A soffit whose fittings run along the middle of its depth.
function soffit(f: Face, y: number, d: number, D: number, c: number) {
  f.g.quad(f.at(0, y, d), f.at(f.length, y, d), f.at(f.length, y, D), f.at(0, y, D), c)
  const h = (D - d) / 2
  f.g.uv.splice(-8, 8, floodWall, -h, floodWall + f.length, -h, floodWall + f.length, h, floodWall, h)
}
// The inside of a parapet and its coping, seen from the roofs around it.
function parapet(g: Batch, ring: Point[], low: number, top: number, c = brickDark) {
  for (let i = 0; i < ring.length; i++) {
    const f = face(g, ring, i)
    if (f.length < 0.3) continue
    f.plate(c, f.m, (low + top) / 2, -0.32, f.length, top - low)
    g.quad(f.at(0, top, -0.33), f.at(f.length, top, -0.33), f.at(f.length, top, 0.05), f.at(0, top, 0.05), cope)
  }
}
/** Continuous dark glass between rounded concrete bands, one storey each. */
function ribbon(o: Pass, f: Face, l: number, r: number, y: number, h: number, seed: number, d = 0.05) {
  const m = (l + r) / 2,
    w = r - l,
    n = Math.max(1, Math.round(w / 1.5))
  windows(f, glass, m, w, y, y + h, d, n, 1, lateOffice + seed)
  if (!o.near) return
  for (let i = 0; i <= n; i++) f.plate(frame, l + (w * i) / n, y + h / 2, d + 0.03, 0.06, h)
  f.plate(frame, m, y + 0.03, d + 0.035, w, 0.06)
}
// Half-round lip below a window band, as three facets.
function bullnose(f: Face, l: number, r: number, y: number, d: number, c = tan) {
  const rim: [number, number][] = [
    [0, 0.24],
    [0.17, 0.12],
    [0.17, -0.12],
    [0, -0.24],
  ]
  for (let i = 1; i < rim.length; i++) {
    const [a, b] = rim[i - 1],
      [A, B] = rim[i]
    f.g.quad(f.at(l, y + B, d + A), f.at(r, y + B, d + A), f.at(r, y + b, d + a), f.at(l, y + b, d + a), c)
  }
}

// The front between the two brick masses: three projecting upper floors, two
// set back below them and the doors deeper still, all under one roof band.
function front(o: Pass, f: Face) {
  const { near, light } = o,
    L = f.length,
    m = f.m
  const render = (y: number, Y: number, d: number, lamp?: number) =>
    weathered(f, { y, Y, d, c: [tan, 0xa3845d, 0xae9069], cast: true, near, lamp })
  weep(o, render(35, towerTop, 0.06), 0, L, towerTop - 0.01, 71)
  bullnose(f, 0, L, 34.9, 0.06)
  for (const [k, y] of [33.0, 28.75].entries()) {
    ribbon(o, f, 0, L, y, k ? 2.35 : 1.75, 40 + k * 19, -0.35)
    weep(o, render(y - 1.9, y, 0.02), 0, L, y - 0.38, 73 + k, 1.2)
    bullnose(f, 0, L, y - 0.15, 0.02)
    f.g.quad(f.at(0, y, -0.36), f.at(L, y, -0.36), f.at(L, y, 0.02), f.at(0, y, 0.02), tan)
    if (near) f.plate(0x7f6748, m, y - 1.05, 0.035, L, 0.05)
  }
  // Undersides of the two setbacks.
  soffit(f, upperSoffit, -lowDepth, 0.02, 0x8d7657)
  f.plate(tan, m, (26.85 + upperSoffit) / 2, 0.02, L, 26.85 - upperSoffit)
  const d = -lowDepth
  for (const [k, y] of [23.9, 20.0].entries()) {
    ribbon(o, f, 0, L, y, 2.0, 85 + k * 23, d - 0.3)
    weep(o, render(y - 1.645, y + 0.005, d, k ? overhang + 0.2 : undefined), 0, L, y - 0.35, 79 + k, 1)
    bullnose(f, 0, L, y - 0.12, d)
  }
  f.plate(tan, m, (upperSoffit + 25.9) / 2, d, L, upperSoffit - 25.9)
  f.plate(tan, m, 22.3, d - 0.02, L, 0.9)
  soffit(f, overhang, -doorDepth, d, 0x9a8262)
  if (light) for (let i = 0; i < 4; i++) f.plate(0xffe3b5, ((i + 0.5) * L) / 4, overhang - 0.02, -2.2, 1.1, 0.03, light)
  // Doors: five leaves of a glazed lobby, lit from inside.
  const e = -doorDepth + 0.03,
    base = terrace + 0.03
  windows(f, 0x39454a, m, L, base, overhang, e, 9, 1, openLobby)
  if (light)
    for (const x of [0.22, 0.42, 0.62, 0.82]) f.plate(0xe8c58c, L * x, overhang - 0.62, e + 0.012, 1.5, 0.14, light)
  if (near) {
    for (let i = 0; i <= 9; i++) f.box(frame, (L * i) / 9, (base + overhang) / 2, e + 0.05, 0.09, overhang - base, 0.12)
    f.box(frame, m, base + 2.45, e + 0.05, L, 0.13, 0.12)
    f.box(frame, m, base + 0.09, e + 0.05, L, 0.18, 0.1)
    for (const i of [3, 4, 5]) for (const s of [-1, 1]) f.box(steel, (L * (i + 0.5)) / 9 + s * 0.09, base + 1.05, e + 0.14, 0.035, 0.75, 0.05)
    // Notices beside the doors and two round posts under the soffit.
    f.plate(0xe9e6da, L * 0.27, base + 1.5, e + 0.12, 0.5, 0.66)
    f.plate(0x24406e, L * 0.72, base + 1.62, e + 0.12, 0.42, 0.42)
  }
  // The lamps stand in the soffit just behind the two posts.
  for (const x of [0.33, 0.68]) {
    const from = f.g.uv.length / 2
    f.box(tan, L * x, (base + overhang) / 2, d - 0.45, 0.55, overhang - base, 0.55)
    underLamps(f.g, from, overhang)
  }
}
function banner(o: Pass, f: Face) {
  const L = f.length,
    x = L * 0.5,
    y = 31.6
  weathered(f, { y: y - 4.3, Y: y + 4.3, l: x - L / 2 + 0.8, r: x + L / 2 - 0.8, d: 0.07, c: navy, cast: true, near: false, lamp: y + 4.4 })
  if (!o.near) return
  const from = f.g.pos.length / 3
  lettering(f, 'ONE AUSTIN', x + 1.6, y + 1.35, 0.09, 1.25, 0xe9edf0)
  f.plate(0xe9edf0, x + 1.6, y + 0.35, 0.09, 12.2, 0.1)
  lettering(f, 'SAFER TOGETHER', x + 1.6, y - 0.75, 0.09, 0.89, 0xe9edf0)
  underLamps(f.g, from, y + 1.9)
  for (const s of [-1, 1]) f.plate(0x141e38, x + s * (L / 2 - 0.86), y, 0.085, 0.1, 8.6)
}
// Precast ribbons on the walls no photograph shows. Dimensions are estimates.
function plain(o: Pass, f: Face, y: number, top: number, floors: number[], seed: number, lamp?: number) {
  const stain = masonry(o, f, y, top, { lamp, rows: floors.length ? floors.map((h) => h - 0.3) : undefined })
  shelf(f, cope, f.m, f.length, top - 0.24, 0.24, 0.1)
  weep(o, stain, 0, f.length, top - 0.24, seed + 3, 2.2)
  if (f.length < 5) return
  for (const [i, h] of floors.entries()) {
    if (h < y + 0.8 || h + 1.7 > top) continue
    ribbon(o, f, 1.6, f.length - 1.6, h, 1.55, seed + i * 17, 0.03)
    shelf(f, tan, f.m, f.length - 3.0, h - 0.3, 0.28, 0.13)
    weep(o, stain, 1.5, f.length - 1.4, h - 0.3, seed + i * 7, 1.3)
    if (o.near) shelf(f, tan, f.m, f.length - 3.0, h + 1.57, 0.16, 0.09)
  }
}
const storeys = [19.4, 23.7, 28.0, 32.3]
function headquarters(o: Pass) {
  const { g, near, b, light } = o,
    r = policeRings(b)
  const T = (i: number) => face(g, r.tower, i)
  front(o, T(0))
  g.cap(r.tower, towerRoof, roof)
  parapet(g, r.tower, towerRoof, towerTop)
  // Brick returns either side of the setback, with the dark slot by the glass.
  const slot = T(10)
  weep(o, masonry(o, slot, 13, towerTop), 0, slot.length - 1.6, towerTop - 0.24, 5, 3)
  shelf(slot, cope, slot.m, slot.length, towerTop - 0.24, 0.24, 0.1)
  windows(slot, glass, slot.length - 0.85, 1.3, terrace + 0.2, 34.6, 0.03, 1, 5, lateOffice + 19)
  if (near) for (const x of [slot.length - 1.52, slot.length - 0.18]) slot.plate(frame, x, 24.7, 0.05, 0.08, 19.8)
  for (const p of [r.tower[0], r.tower[1]]) {
    // Cheeks that close the recess at either end.
    const q = r.inset(p, doorDepth)
    g.quad([p[0], terrace - 1.6, p[1]], [q[0], terrace - 1.6, q[1]], [q[0], overhang + 8.1, q[1]], [p[0], overhang + 8.1, p[1]], brickDark)
  }
  const east = T(8)
  weep(o, masonry(o, east, 12.3, towerTop, { lamp: 13.4 }), 0, east.length, 27.3, 11, 2.4)
  shelf(east, cope, east.m, east.length, towerTop - 0.24, 0.24, 0.1)
  banner(o, east)
  masonry(o, T(9), 12.6, towerTop)
  masonry(o, T(1), annexTop - 0.3, towerTop)
  masonry(o, T(2), courtRoof, towerTop)
  masonry(o, T(3), courtRoof, towerTop)
  plain(o, T(4), 12.2, towerTop, [], 0)
  plain(o, T(5), 12.4, towerTop, storeys, 211)
  plain(o, T(7), 12.4, towerTop, storeys, 251)
  for (let i = 0; i < 5; i++) {
    const f = face(g, r.stair, i)
    masonry(o, f, 12.4, 38.55)
    shelf(f, cope, f.m, f.length, 38.31, 0.24, 0.08)
  }
  g.cap(r.stair, 38.5, roof)

  // The lower wing: the wall with the name, then folded brick planes.
  const A = (i: number) => face(g, r.annex, i)
  g.cap(r.annex, annexRoof, roof)
  parapet(g, r.annex, annexRoof, annexTop)
  const name = A(8)
  weep(o, masonry(o, name, 12.4, annexTop, { lamp: 18.35 }), 0, name.length, annexTop - 0.2, 23, 2.6)
  shelf(name, cope, name.m, name.length, annexTop - 0.2, 0.2, 0.08)
  lettering(name, 'POLICE HEADQUARTERS', name.m, 17.62, 0.07, 0.36, 0x2f2215, undefined, 0.72)
  if (light) name.plate(0xffe6bd, name.m, 18.35, 0.16, 5.6, 0.05, light)
  const north = A(0),
    N = north.length
  const lintel = 29.4
  weep(o, masonry(o, north, lintel, annexTop, { rows: [] }), 0, N, annexTop - 0.2, 29, 1.6)
  shelf(north, cope, N / 2, N, annexTop - 0.2, 0.2, 0.08)
  // Three planes step back behind each other under one long lintel.
  const folds = [
    [0, 1.3, 0],
    [1.3, 5.6, -1.7],
    [5.6, 6.7, -0.35],
    [6.7, N, -1.7],
  ]
  for (const [l, R, d] of folds) {
    const f = north
    masonry(o, f, 12.4, lintel, { l, r: R, d, c: d < -1 ? [brickDark, 0x97805f] : bricks, lamp: d < -1 ? 14.6 : undefined })
    if (d > -1.7) for (const x of [l, R]) g.quad(f.at(x, 12.4, -1.7), f.at(x, 12.4, d), f.at(x, lintel, d), f.at(x, lintel, -1.7), brickDark)
    if (d < -1) {
      windows(f, glass, R - 0.62, 0.95, 14.2, lintel - 0.5, d + 0.03, 1, 4, lateOffice + 301 + Math.round(l))
      if (near) f.plate(frame, R - 1.13, 21.6, d + 0.05, 0.07, lintel - 14.8)
    }
  }
  g.quad(north.at(0, lintel, -1.72), north.at(N, lintel, -1.72), north.at(N, lintel, 0), north.at(0, lintel, 0), 0x6d5a45)
  plain(o, A(1), 12.2, annexTop, [], 0)
  plain(o, A(3), lowRoof, annexTop, [23.6, 28.0], 331)
  plain(o, A(4), lowRoof, annexTop, [], 0)
  masonry(o, A(5), courtRoof, annexTop)
  masonry(o, A(6), courtRoof, annexTop)
  for (const i of [0, 1, 2]) {
    const f = face(g, r.stub, i)
    masonry(o, f, i === 2 ? lowRoof : 12, 35.3)
    shelf(f, cope, f.m, f.length, 35.06, 0.24, 0.08)
  }
  g.cap(r.stub, 35.25, roof)
}
// A rolling door in a concrete surround.
function dock(o: Pass, f: Face, x: number, w: number, y: number, h: number, sign = '') {
  f.plate(shadow, x, y + h / 2, 0.03, w, h)
  for (let i = 0; i < (o.near ? 14 : 4); i++) {
    const s = h / (o.near ? 14 : 4)
    f.plate(i % 2 ? 0x8f9292 : 0x858989, x, y + (i + 0.5) * s, 0.05, w, s * 0.86)
  }
  for (const s of [-1, 1]) f.box(cope, x + s * (w / 2 + 0.17), y + h / 2, 0.08, 0.34, h, 0.3)
  f.box(cope, x, y + h + 0.24, 0.08, w + 0.68, 0.48, 0.3)
  if (sign) {
    // White on blue, wide enough to read from the far side of Eighth.
    f.plate(0x1e3a66, x, y + h + 0.93, 0.13, w + 1.1, 0.78)
    if (o.near) lettering(f, sign, x, y + h + 0.93, 0.15, (w + 0.7) / sign.length, 0xf1efe6, undefined, 0.95)
    if (o.light) f.plate(0xfff0d0, x, y + h + 1.38, 0.3, w, 0.05, o.light)
  }
  if (o.light) f.plate(0xffe2b2, x, y + h - 0.06, 0.28, 0.8, 0.05, o.light)
  if (o.near)
    for (const s of [-1, 1]) {
      const [a, , c] = f.at(x + s * (w / 2 + 0.17), 0, 0.55)
      f.g.cyl(0xd9a92f, a, y + 0.5, c, 0.1, 1.05, 0, 0, 8)
    }
}
// The old Municipal Court: brick piers around ochre panels, with the ground
// floor in shadow behind them.
function municipal(o: Pass) {
  const { g, near, b, ground, light } = o,
    r = policeRings(b)
  const C = (i: number) => face(g, r.court, i)
  g.cap(r.court, courtRoof, roof)
  parapet(g, r.court, courtRoof, courtTop)
  const bays = (f: Face, count: number, names: boolean) => {
    const [x0, , z0] = f.at(f.m, 0, 0.5),
      grade = ground(x0, z0)
    const L = f.length,
      pitch = L / count,
      head = grade + 8.35,
      sill = grade + 4.35,
      w = pitch - 0.74
    weep(o, masonry(o, f, head, courtTop, { rows: [head + 2.6], lamp: head - 0.4 }), 0, L, courtTop - 0.2, 41, 2.4)
    shelf(f, cope, f.m, L, courtTop - 0.2, 0.2, 0.07)
    for (let i = 0; i <= count; i++) {
      const x = Math.min(L - 0.37, Math.max(0.37, i * pitch))
      masonry(o, f, grade - 0.6, head, { l: x - 0.37, r: x + 0.37, d: 0.02, rows: [], lamp: head - 0.4 })
      for (const s of [-1, 1]) g.quad(f.at(x + s * 0.37, grade - 0.6, -1.7), f.at(x + s * 0.37, grade - 0.6, 0.02), f.at(x + s * 0.37, head, 0.02), f.at(x + s * 0.37, head, -1.7), brickDark)
    }
    for (let i = 0; i < count; i++) {
      const x = (i + 0.5) * pitch,
        door = names && (i === 2 || i === 3)
      weathered(f, { y: sill, Y: head, l: x - w / 2, r: x + w / 2, d: -0.38, c: names && (i === 2 || i === 3) ? 0xbb9c70 : tan, cast: true, near, lamp: head })
      g.quad(f.at(x - w / 2, sill, -1.7), f.at(x + w / 2, sill, -1.7), f.at(x + w / 2, sill, -0.38), f.at(x - w / 2, sill, -0.38), 0x7b6546)
      g.quad(f.at(x - w / 2, head, -0.38), f.at(x + w / 2, head, -0.38), f.at(x + w / 2, head, 0), f.at(x - w / 2, head, 0), 0x7b6546)
      windows(f, glass, x, w, grade + 0.5, sill, -1.68, 3, 1, (door ? openLobby : lateOffice) + 400 + i * 7)
      if (light && door) f.plate(0xffe0ad, x, sill - 0.05, -1.1, 1.4, 0.05, light)
      if (near) {
        for (let j = 0; j <= 3; j++) f.plate(frame, x + w * (j / 3 - 0.5), grade + 2.42, -1.64, 0.07, 3.85)
        f.plate(frame, x, grade + 3.05, -1.64, w, 0.09)
        for (const s of [-1, 1]) f.plate(brickDark, x + s * w * 0.32, courtTop - 1.7, 0.05, 0.22, 0.85)
      }
      if (!door)
        for (let j = 0; j < 4; j++) {
          const t = x + (j - 1.5) * w * 0.225
          f.plate(0x7b6546, t, sill + 2.25, -0.365, w * 0.155, 1.72)
          windows(f, glass, t, w * 0.13, sill + 1.45, sill + 3.05, -0.35, 1, 1, lateOffice + 430 + i * 5 + j)
        }
      else if (i === 2) {
        lettering(f, 'MUNICIPAL', x, sill + 2.55, -0.33, 0.42, 0x21170d, undefined, 0.85)
        lettering(f, 'COURT', x, sill + 1.78, -0.33, 0.56, 0x21170d, undefined, 0.85)
      } else {
        disc(f, x, sill + 2.1, -0.34, 0.62, 0x3f3021, near ? 18 : 8)
      }
      // Planters between the piers; steps at the two door bays.
      const [px, , pz] = f.at(x, 0, 0)
      const y = ground(px, pz)
      if (door) {
        for (let k = 0; k < 4; k++) f.box(0xa79c8b, x, y + 0.09 + k * 0.15, -0.1 - k * 0.36, w, 0.18, 0.4)
      } else {
        f.box(brick, x, y + 0.28, -0.35, w, 0.85, 0.7)
        f.box(0x4a3c2c, x, y + 0.71, -0.38, w - 0.24, 0.02, 0.46)
      }
    }
    f.plate(0xa79c8b, f.m, grade + 0.45, -1.7, L, 0.1)
  }
  bays(C(1), 5, true)
  const back = [15.6, 20.2]
  plain(o, C(0), 11.8, courtTop, [], 0)
  // Wall lamps over the lot and the yard light the brick behind them.
  plain(o, C(2), 11.8, courtTop, back, 461, o.ground(...policePoint(-11, 74.5)) + 5.2)
  plain(o, C(3), 11.8, courtTop, [], 0)
  plain(o, C(4), 11.8, courtTop, back, 481, o.ground(...policePoint(-3.7, 56)) + 5.2)
  plain(o, C(5), 12.2, courtTop, [], 0)
  plain(o, C(11), dockRoof, courtTop, [], 0)
  plain(o, C(12), dockRoof - 0.4, courtTop, [], 0)
  // Service court on the garage side: brick walls with two rolling doors.
  const D = (i: number) => face(g, r.dock, i)
  g.cap(r.dock, dockRoof, roof)
  g.cap(r.link, linkRoof, roof)
  masonry(o, face(g, r.link, 1), dockRoof - 0.2, linkRoof + 0.4)
  masonry(o, face(g, r.link, 3), lowRoof - 0.2, linkRoof + 0.4)
  for (const i of [0, 1]) plain(o, D(i), 11.6, dockRoof + 0.4, [], 0, 17)
  const south = D(1)
  dock(o, south, south.m, 4.6, 12.72, 3.6)
  const L = (i: number) => face(g, r.low, i)
  g.cap(r.low, lowRoof, roof)
  parapet(g, r.low, lowRoof, lowRoof + 0.5)
  for (const i of [0, 1, 2]) plain(o, L(i), 11.6, lowRoof + 0.5, i < 2 ? [15.4] : [], 511 + i)
  // The sallyport off Eighth, reached by the drive beside the garage.
  const [sx, , sz] = L(2).at(L(2).m, 0, 0.4)
  dock(o, L(2), L(2).m, 5.6, ground(sx, sz) + 0.02, 3.7, 'VEHICLE ENTRANCE')
}
function garage(o: Pass) {
  const { g, near, b } = o,
    r = policeRings(b),
    concrete = 0xb7a78d
  // The levels are those of the garage players can drive into: its real decks
  // show through these openings, so only the gap to its edge is drawn here.
  const side = (ring: Point[], i: number, top: number, depth: number) => {
    const f = face(g, ring, i)
    openDecks(f, { near, foot: 11.4, floors: deckLevels, rise: deckRise, top, depth, concrete, back: false, grade: o.ground })
    shelf(f, cope, f.m, f.length, top - 0.02, 0.16, 0.12)
  }
  const W = garageWest + 1.0,
    E = garageEast + 1.0
  side(r.decksWest, 0, W, 0.32)
  side(r.decksWest, 2, W, 0.32)
  side(r.decksWest, 3, W, 1.05)
  side(r.decksWest, 5, W, 0.14)
  side(r.decksEast, 1, E, 1.0)
  side(r.decksEast, 4, E, 2.75)
  side(r.decksEast, 5, E, 0.14)
  masonry(o, face(g, r.decksWest, 1), 11.4, W, { c: concrete, cast: true })
  masonry(o, face(g, r.decksEast, 3), 11.4, E, { c: concrete, cast: true })
  const step = face(g, r.decksWest, 4)
  step.plate(concrete, step.m, (garageEast + W) / 2, 0, step.length, W - garageEast)
  g.cap(r.decksWest, garageWest, 0x8f8c84)
  g.cap(r.decksEast, garageEast, 0x8b8880)
  parapet(g, r.decksWest, garageWest, W, concrete)
  parapet(g, r.decksEast, garageEast, E, concrete)
  if (near) {
    // Stalls on both top decks, square to the aisles.
    const paint = (u: number, v: number, U: number, V: number, y: number) => {
      const q = (a: number, c: number): [number, number, number] => {
        const [x, z] = policePoint(a, c)
        return [x, y, z]
      }
      g.quad(q(u, v), q(u, V), q(U, V), q(U, v), 0xd9d4c2)
    }
    for (const [u, y] of [
      [-81.6, garageWest],
      [-68.4, garageWest],
      [-62.2, garageEast],
      [-51.4, garageEast],
    ])
      for (let v = 3; v < 61; v += 2.75) paint(u, v, u + 4.7, v + 0.1, y + 0.03)
  }
  const Br = (i: number) => face(g, r.bridge, i)
  g.cap(r.bridge, 25.8, roof)
  plain(o, Br(0), 11.6, 26.2, [], 0)
  plain(o, Br(2), 11.2, 26.2, [], 0)
  // The patrol building at the creek end.
  g.cap(r.patrol, patrolRoof, roof)
  parapet(g, r.patrol, patrolRoof, patrolTop)
  for (let i = 0; i < 6; i++) plain(o, face(g, r.patrol, i), i === 5 ? 25.8 : i > 1 ? 7.4 : 11.4, patrolTop, i === 1 || i === 3 ? [14.2, 18.1, 22.0, 25.9 - 0.2] : i === 2 ? [18.1, 22.0] : [], 541 + i * 9)
}
function rooftops(o: Pass) {
  const { g, near } = o,
    f = siteFrame(policePoint(0, 0), policeAngle)
  const unit = (u: number, v: number, U: number, V: number, y: number, Y: number, c = 0x8e8a80) =>
    mechanical(o, [f.rect(u, v, U, V), y, Y], c)
  unit(-11.2, 21.9, -2.4, 31.4, courtRoof, 39.62, brickDark)
  unit(-103.6, 3.6, -97.4, 11.6, patrolRoof, 31.1)
  if (!near) return
  unit(3.6, 24, 8.4, 28.5, towerRoof, 37.6)
  unit(-24.5, 14.6, -19, 18.6, annexRoof, 33.6)
  unit(-31, 52, -23, 57.5, courtRoof, 27.3)
  unit(-15, 62, -10, 66, courtRoof, 26.9)
  // The radio mast that shows above the wing in every photograph.
  const mast = (u: number, v: number, y: number, h: number) => {
    const [x, z] = policePoint(u, v)
    g.cyl(0x6d7072, x, y + h / 2, z, 0.07, h, 0, 0, 5)
    for (const t of [0.55, 0.78]) g.box(0x6d7072, x, y + h * t, z, 1.1, 0.05, 0.05, 0.6)
  }
  mast(-7.5, 14.5, annexRoof, 11.5)
  mast(-9, 24.5, 39.62, 6)
  mast(-4.2, 29.5, 39.62, 4.5)
}

function grounds(o: Pass) {
  const { g, near, ground, light } = o,
    f = siteFrame(policePoint(0, 0), policeAngle),
    s = siteProps(f, g, ground, near, light)
  // The entrance court and both flights.
  const slab: Point[] = [
    [1.0, 1.3],
    [12.4, 1.3],
    [19.0, 6.3],
    [19.4, 10.45],
    [19.9, 10.45],
    [14.49, 15.64],
    [12.1, 17.9],
    [2.7, 7.6],
    [4.98, 5.35],
  ]
  const court0 = g.pos.length / 3
  g.cap(s.place(slab), terrace + 0.02, paver[0])
  const stone = 0xbcb09c
  s.flight(stone, [northSteps.u, 1.3], [12.4, 1.3], [northSteps.u, northSteps.foot], [17.45, northSteps.foot], terrace + 0.02, 10)
  s.flight(stone, [19.4, eastSteps.V], [19.0, 6.3], [eastSteps.foot + 0.2, eastSteps.V], [eastSteps.foot, 1.75], terrace + 0.02, 8)
  const soil = 0x4d3d2b
  pooled(g, court0, 11.2, 9.4)
  for (const [ring, y, Y] of [[prow, 12.2, 15.15], [bed, 12, 14.35]] as const) {
    const p = outward(s.place(ring))
    g.cap(p, Y, soil)
    for (let i = 0; i < p.length; i++) masonry(o, face(g, p, i), y, Y, { rows: [], lamp: ring === prow ? Y + 0.3 : undefined })
  }
  if (near) {
    const lip = (ring: Point[], y: number) =>
      ring.forEach(([u, v], i) => {
        const [U, V] = ring[(i + 1) % ring.length]
        s.box(cope, (u + U) / 2, y, (v + V) / 2, Math.hypot(U - u, V - v) + 0.2, 0.1, 0.3, Math.atan2(V - v, U - u))
      })
    lip(prow, 15.17)
    lip(bed, 14.37)
    const foot = (u: number, v: number) => s.height(u, v)
    for (const u of [4.4, 9.2]) s.rail([u, 1.45], [u, -2.35], terrace, foot(u, -2.5), 0.92)
    s.rail([19.3, 8.2], [22.7, 8.2], terrace, foot(23, 8.2), 0.92)
    s.rail([1.05, 1.2], [1.05, -2.3], terrace, foot(1.0, -2.5), 0.92)
    // The dedication stone in the corner bed and lamps on the piers.
    s.box(0x8f8a80, 17.6, 15.55, 1.6, 1.5, 0.8, 0.3, Math.PI / 4)
  }
  for (const [i, [u, v, kind]] of flagpoles.entries()) s.flag(u, v, kind, 12.6, i + 2)
  // Red and white barriers left where the line was held.
  for (const [i, [u, v, turn]] of barriers.entries()) s.barrier(u, v, turn, i % 2 ? 0xd8d6cf : 0xb23a2c, barrierSize)

  // Paving: the walk in front of the steps, the sallyport drive, the yard.
  const walk = [0xaaa294, 0xa79f91, 0xada597]
  s.pave(walk, -36.3, -4.7, 1, -2.4, 0.058)
  s.pave(walk, 1, -4.7, 26, northSteps.foot, 0.058)
  s.pave(walk, eastSteps.foot, -2.3, 26.6, 12.4, 0.058)
  s.pave([0x99958b, 0x938f86], -43.2, -5.3, -36.3, 10.8, 0.055)
  s.pave([0x99958b, 0x938f86], 4.2, 81.8, 9.4, 87.2, 0.06)
  // The asphalt itself is drawn with the streets, in policeYard.ts.
  if (near) {
    const stripe = (u: number, v: number, U: number, V: number) => s.pave([0xc9c5b6, 0xbab6a8], u, v, U, V, 0.07, 1.3)
    for (let u = 12.6; u < 23.5; u += 2.7) {
      stripe(u, 58.4, u + 0.1, 63.4)
      stripe(u, 76.4, u + 0.1, 81.4)
    }
    for (let v = 58.6; v < 81; v += 2.7) stripe(-3.6, v, 1.2, v + 0.1)
    for (let u = -72; u < -48; u += 2.7) stripe(u, 77.2, u + 0.1, 82)
    for (const [u, v, turn] of stalls) s.box(0xb9b3a5, u, s.height(u, v) + 0.11, v, 1.75, 0.13, 0.17, turn)
  }
  for (const { at: [u, v], h, arm: [a, b], pole } of policeLamps) {
    const y = s.height(u + (pole ? 0 : a), v + (pole ? 0 : b)) + h,
      reach = Math.hypot(a, b),
      turn = Math.atan2(b, a)
    if (pole) g.cyl(0x3a4043, ...s.at(u, y - h / 2, v), 0.075, h, 0, 0, near ? 8 : 5)
    s.box(0x3a4043, u + a / 2, y, v + b / 2, reach, 0.07, 0.07, turn)
    s.box(0x3a4043, u + a, y, v + b, 0.62, 0.11, 0.3, turn)
    if (light) s.box(0xfff2d6, u + a, y - 0.065, v + b, 0.52, 0.03, 0.24, turn, light)
  }
  yard(o, s)
}
// Steel pickets with a rail top and bottom, and the rolling gate stopped
// part way across the drive.
function yard(o: Pass, s: ReturnType<typeof siteProps>) {
  const { g, near, light } = o,
    iron = 0x23282b,
    tall = 2.4
  const run = ([u, v]: Point, [U, V]: Point, c = iron, lift = 0) => {
    const l = Math.hypot(U - u, V - v),
      turn = Math.atan2(V - v, U - u),
      spans = Math.max(1, Math.round(l / 2.45))
    for (let i = 0; i < spans; i++) {
      const at = (t: number): Point => [u + (U - u) * t, v + (V - v) * t]
      const [a, b] = [at(i / spans), at((i + 1) / spans)]
      const y = s.height(...a) + lift,
        Y = s.height(...b) + lift,
        w = l / spans
      s.box(c, a[0], y + tall / 2, a[1], 0.075, tall + 0.1, 0.075, turn)
      const q = (t: number, h: number) => s.at(a[0] + (b[0] - a[0]) * t, y + (Y - y) * t + h, a[1] + (b[1] - a[1]) * t)
      for (const h of [0.2, tall - 0.28]) g.quad(q(0, h), q(1, h), q(1, h + 0.05), q(0, h + 0.05), c)
      if (!near) continue
      const n = Math.round(w / 0.15)
      for (let k = 1; k < n; k++) {
        const t = k / n,
          e = 0.012 / w
        g.quad(q(t - e, 0.08), q(t + e, 0.08), q(t + e, tall), q(t - e, tall), c)
      }
    }
    s.box(c, U, s.height(U, V) + lift + tall / 2, V, 0.075, tall + 0.1, 0.075, turn)
  }
  for (const line of fence) for (let i = 1; i < line.length; i++) run(line[i - 1], line[i])
  run([gate.U, gate.v - 0.12], [gate.U - gate.open + 0.2, gate.v - 0.12], 0x4c5355, 0.06)
  for (const u of [gate.u - 0.2, gate.U + 0.2]) {
    const y = s.height(u, gate.v)
    s.box(brickDark, u, y + 1.3, gate.v, 0.42, 2.8, 0.42)
    if (light) s.box(0xffe0a8, u, y + 2.86, gate.v, 0.2, 0.2, 0.2, 0, light)
  }
  if (!near) return
  // A reader on a post and the sign on the gate.
  const y = s.height(2.6, 59.4)
  s.box(0xd1a52f, 2.6, y + 0.55, 59.4, 0.12, 1.1, 0.12)
  s.box(0x2e3335, 2.6, y + 1.2, 59.4, 0.24, 0.34, 0.2)
  s.box(0xdedbcf, gate.U - 1.9, s.height(gate.U - 1.9, gate.v) + 1.5, gate.v + 0.0, 1.0, 0.62, 0.03)
  const [ax, az] = policePoint(gate.U - 2.4, gate.v + 0.02),
    [bx, bz] = policePoint(gate.U - 1.4, gate.v + 0.02)
  const plate = face(g, [[ax, az], [bx, bz]], 0),
    h = s.height(gate.U - 1.9, gate.v)
  lettering(plate, 'POLICE', 0.5, h + 1.62, 0.03, 0.14, 0x8a2a22)
  lettering(plate, 'VEHICLES', 0.5, h + 1.4, 0.03, 0.11, 0x2b2b2b)
}

// The department's garage across Eighth. No photograph found shows its walls:
// the openings and finishes are inferred, the deck heights measured.
function eighthGarage(o: Pass) {
  const { g, near, b } = o,
    r = garageRings(b),
    concrete = 0xb4aa99
  const tops = { east: 21.2, northEast: 22.4, northWest: 20.6, south: 19.4 }
  for (const key of ['east', 'northEast', 'northWest', 'south'] as const) {
    const ring = r[key],
      top = tops[key]
    g.cap(ring, top - 1, 0x8d8a82)
    parapet(g, ring, top - 1, top, concrete)
    for (let i = 0; i < ring.length; i++) {
      const f = face(g, ring, i),
        p = ring[i],
        q = ring[(i + 1) % ring.length]
      const k = b.p.indexOf(p),
        outer = k >= 0 && (b.p[(k + 1) % b.p.length] === q || (key === 'northWest' && i === 3) || (key === 'northWest' && p === b.p[0]))
      const shared = !outer && !(key === 'northEast' && i === 3) && !(key === 'south' && i === 0) && !(key === 'northWest' && i === 1)
      if (f.length < 0.2) continue
      if (shared) {
        f.plate(concrete, f.m, top - 1.2, 0, f.length, 2.4)
        continue
      }
      const [x, , z] = f.at(f.m, 0, 0.4),
        low = o.ground(x, z)
      f.plate(concrete, f.m, low - 0.1, 0.02, f.length, 1.3)
      if (f.length < 4.2) f.plate(concrete, f.m, (low + top) / 2, 0.01, f.length, top - low)
      else {
        const rows = Math.max(2, Math.round((top - low) / 3)),
          rise = (top - 1 - low) / rows
        openDecks(f, {
          near,
          foot: low - 0.6,
          floors: Array.from({ length: rows }, (_, k) => low + 0.1 + k * rise),
          rise,
          top,
          depth: 6.4,
          concrete,
          back: true,
          light: o.light,
          grade: o.ground,
        })
      }
      shelf(f, cope, f.m, f.length, top - 0.03, 0.15, 0.1)
    }
  }
}

export function policeHq(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, light?: Batch) {
  if (!isPoliceHq(b.id)) return
  const start = g.uv.length,
    o: Pass = { b, g, near, ground, light }
  if (b.id === policeGarage) eighthGarage(o)
  else {
    headquarters(o)
    municipal(o)
    garage(o)
    rooftops(o)
    grounds(o)
  }
  probeWindows(g, start, probe)
}
type Leaves = { shrub(at: [number, number, number], radius: number, height: number): void }
/** Low planting in the shared leaf material: the hedge and the entry beds. */
export function policeShrubs(planting: Leaves, ground: Ground) {
  const add = (u: number, v: number, r: number, h: number, y?: number) => {
    const [x, z] = policePoint(u, v),
      k = (hash(u.toFixed(1) + v.toFixed(1)) % 100) / 100
    planting.shrub([x, y ?? ground(x, z), z], r * (0.85 + 0.3 * k), h * (0.8 + 0.4 * k))
  }
  for (let v = 13.2; v < 31.5; v += 1.45) add(21.7, v, 0.8, 1.5)
  for (let u = -10.6; u < 0.6; u += 1.15) add(u, -1.2, 0.55, 0.85, 14.35)
  for (const [u, v] of [
    [16.6, -0.6],
    [18.2, -1.2],
    [20.6, 1.3],
    [19.6, 2.9],
    [16.2, 1.6],
    [18.6, 5.0],
  ])
    add(u, v, 0.5, 0.75, 15.15)
  for (let u = -36; u < -13; u += 1.9) if (Math.abs(u + 24) > 1.4) add(u, -1.4, 0.65, 1.0)
}
