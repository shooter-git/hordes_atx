import type { Building, Point } from './world'
import { hash, type Batch } from './mesh'
import { wall, type Face } from './frontage'
import { windows, shelf, mechanical, type Ground, type Pass } from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { lettering } from './rioLetters'
import { disc, siteProps } from './siteProps'
import { siteFrame } from './siteFrame'
import {
  bollards,
  bumpTop,
  bumpV,
  cabins,
  columns,
  coreDeck,
  coreTop,
  coreV,
  courtsAngle,
  courtsId,
  courtsPoint,
  face,
  flagpoles,
  floor,
  isCivilCourts,
  lamps,
  lawn,
  lobbyV,
  pavilions,
  peak,
  planters,
  plantTop,
  plazaWalls,
  porchWalls,
  ramp,
  shoulderTop,
  sideSteps,
  soffit,
  stair,
  steps,
  storey,
  third,
  vent,
  wingTop,
  wings,
} from './civilCourtsPlan'

const teal = 0x36575a,
  lobbyGlass = 0x4c5a5b,
  band = 0x303536,
  mullion = 0x2b3031,
  pale = [0xd3ccbb, 0xbcb5a5, 0xdfd8c8, 0xaaa496, 0xcfc8b7],
  louver = 0x57524c,
  slate = 0x5c656c,
  limestone = 0xd2c7b0,
  bronze = 0x4a3026,
  wood = 0xc9b08e,
  formed = 0xa89f90,
  roof = 0xdedcd4,
  deck = [0xb7b0a1, 0xb3ac9d, 0xbab3a4],
  soil = 0x51402d
const level = (k: number) => floor + storey * k

type Site = Pass & { f: ReturnType<typeof siteFrame>; props: ReturnType<typeof siteProps> }
const side = (o: Pass, u: number, v: number, U: number, V: number) =>
  wall(o.g, courtsPoint(u, v), courtsPoint(U, V), 0)

// Precast panels: strips of slightly different tone, broken at every third
// floor so that no seam runs the height of the building.
function precast(o: Pass, f: Face, l: number, r: number, y: number, Y: number, seed: number, d = 0) {
  if (!o.near) return f.plate(pale[seed % 2], (l + r) / 2, (y + Y) / 2, d, r - l, Y - y)
  for (let low = y, k = 0; low < Y - 0.01; k++) {
    const top = Math.min(Y, k ? low + storey * 3 : level(Math.floor((low - floor) / storey + 0.02) + 2))
    const n = Math.max(1, Math.round((r - l) / 1.7))
    let x = l
    for (let i = 0; i < n; i++) {
      const h = hash('p' + seed + ',' + k + ',' + i),
        next = i === n - 1 ? r : l + ((r - l) * (i + 1 + ((h % 7) - 3) * 0.09)) / n
      f.plate(pale[(h >>> 4) % pale.length], (x + next) / 2, (low + top) / 2, d, next - x, top - low)
      x = next
    }
    low = top
  }
}
// Full-height glazing between panels, with a dark spandrel at each floor.
function strip(o: Pass, f: Face, l: number, r: number, y: number, Y: number, seed: number, d = 0.03) {
  const w = r - l,
    m = (l + r) / 2,
    cols = Math.max(1, Math.round(w / 1.45))
  const first = Math.floor((y - floor) / storey + 0.05),
    rows = Math.max(1, Math.round((Y - y) / storey))
  windows(f, teal, m, w, y, Y, d, cols, rows, seed)
  for (let k = first; level(k) < Y - 0.4; k++) {
    if (level(k) < y - 0.6) continue
    f.plate(0x24383b, m, level(k) + 0.42, d + 0.02, w, 0.84)
    if (o.near && k < 8) f.plate(mullion, m, level(k) + 2.9, d + 0.03, w, 0.05)
  }
  if (!o.near) return
  for (let i = 0; i <= cols; i++) f.plate(mullion, l + (w * i) / cols, (y + Y) / 2, d + 0.045, 0.07, Y - y)
}
// The continuous dark line at every floor, and the coping.
function lines(o: Pass, f: Face, y: number, Y: number) {
  for (let k = 1; level(k) < Y - 0.7; k++) {
    if (level(k) < y - 0.3) continue
    if (o.near) {
      // Face and underside. The top and ends of these thin lines never show.
      const low = level(k) - 0.17
      f.plate(band, f.m, level(k), 0.11, f.length, 0.34)
      f.g.quad(f.at(0, low, 0), f.at(f.length, low, 0), f.at(f.length, low, 0.11), f.at(0, low, 0.11), band)
    }
    if (!o.near) f.plate(band, f.m, level(k), 0.06, f.length, 0.36)
  }
  shelf(f, band, f.m, f.length, Y - 0.42, 0.42, 0.13)
}
// [kind, width] from left to right: p panel, g glass, d dark louvre.
type Bay = readonly ['p' | 'g' | 'd', number]
function elevation(o: Pass, f: Face, bays: readonly Bay[], y: number, Y: number, seed: number) {
  const total = bays.reduce((s, [, w]) => s + w, 0)
  let x = 0
  for (const [i, [kind, w]] of bays.entries()) {
    const r = x + (w / total) * f.length
    if (kind === 'p') precast(o, f, x, r, y, Y, seed + i)
    else if (kind === 'g') strip(o, f, x, r, y, Y, seed * 5 + i * 9)
    else dark(o, f, x, r, y, Y)
    x = r
  }
  lines(o, f, y, Y)
}
function dark(o: Pass, f: Face, l: number, r: number, y: number, Y: number) {
  const m = (l + r) / 2,
    w = r - l,
    foot = Math.max(y, level(3))
  strip(o, f, l, r, Math.max(y, level(1)), foot, 77)
  f.plate(louver, m, (foot + Y) / 2, -0.12, w, Y - foot)
  for (const x of [l, r]) f.g.quad(f.at(x, foot, -0.12), f.at(x, foot, 0.02), f.at(x, Y, 0.02), f.at(x, Y, -0.12), 0x8d897f)
  if (!o.near) return
  for (let k = 3; level(k) < Y - 1; k++)
    for (const s of [-1, 1]) f.plate(0x4b4742, m + s * w * 0.36, level(k) + 2.6, -0.1, w * 0.2, 3.7)
  for (let t = l + 0.9; t < r - 0.3; t += 0.9) f.plate(0x47433e, t, (foot + Y) / 2, -0.09, 0.05, Y - foot)
}
function parapet(g: Batch, ring: Point[], low: number, top: number) {
  for (let i = 0; i < ring.length; i++) {
    const f = wall(g, ring[i], ring[(i + 1) % ring.length], 0)
    if (f.length > 0.3) f.plate(0xb4b0a6, f.m, (low + top) / 2, -0.3, f.length, top - low)
  }
}

// Terraces cut two storeys high into the glass on Guadalupe: [from, to] in
// metres north of the south end, then the floors they open.
const voids = [
  [1.6, 10.2, 10, 12],
  [1.6, 8.6, 4, 6],
  [59.6, 70.6, 8, 10],
  [59.6, 70.6, 4, 6],
] as const
function guadalupe(o: Pass) {
  const { g, near, light } = o,
    f = side(o, 0, 0, 0, -73.46),
    L = f.length
  // Two storeys at a time: the terraces are cut on the same pairs of floors.
  for (let k = 2; k < 12; k += 2) {
    const cuts = voids.filter((q) => k >= q[2] && k < q[3]).sort((a, b) => a[0] - b[0])
    let x = 0
    for (const [l, r] of [...cuts, [L, L] as const]) {
      if (l - x > 0.2) {
        const w = l - x,
          m = (x + l) / 2,
          cols = Math.max(1, Math.round(w / 1.5)),
          y = level(k)
        windows(f, teal, m, w, y, y + 2 * storey, 0, cols, 2, 600 + k * 53 + Math.round(x))
        for (const h of [0, storey]) f.plate(0x22373a, m, y + h + 0.5, 0.02, w, 1.35)
        if (near) {
          for (let i = 0; i <= cols; i++) f.plate(mullion, x + (w * i) / cols, y + storey, 0.05, 0.07, 2 * storey)
          for (const h of [1.2, 3.95, storey + 1.2, storey + 3.95]) f.plate(mullion, m, y + h, 0.055, w, 0.06)
        }
      }
      x = r
    }
  }
  for (const [l, r, k, K] of voids) {
    const y = level(k) + 0.02,
      Y = level(K),
      d = -3.1,
      m = (l + r) / 2,
      w = r - l
    const cols = Math.round(w / 1.5)
    windows(f, teal, m, w, y, Y, d, cols, 2, 640 + k * 7)
    if (near) for (let i = 0; i <= cols; i++) f.plate(mullion, l + (w * i) / cols, (y + Y) / 2, d + 0.05, 0.08, Y - y)
    const lid = (h: number, c: number) => g.quad(f.at(l, h, d), f.at(r, h, d), f.at(r, h, 0), f.at(l, h, 0), c)
    lid(y, 0xaeaaa0)
    lid(Y - 0.06, wood)
    for (const x of [l, r]) g.quad(f.at(x, y, d), f.at(x, y, 0), f.at(x, Y, 0), f.at(x, Y, d), 0x9b968b)
    f.plate(0x5d7274, m, y + 0.6, -0.04, w, 0.1)
    if (near) {
      for (let i = 0; i <= cols; i++) f.plate(mullion, l + (w * i) / cols, y + 0.6, -0.05, 0.05, 1.2)
      f.plate(mullion, m, y + 1.2, -0.04, w, 0.06)
    }
    if (light) for (const t of [0.3, 0.7]) f.plate(0xffe2b0, l + w * t, Y - 0.1, d + 0.09, 1.5, 0.05, light)
  }
  lines(o, f, third, wingTop)
  // Two glazed storeys below, flush with the bar north of the lobby.
  const s = side(o, 0, lobbyV, 0, -73.46)
  strip(o, s, 0, s.length, 36.2, third, 705, -0.04)
  shelf(s, slate, s.m, s.length, 35.6, 1.35, 0.12)
  const cheek = side(o, face.lobby, lobbyV, 0, lobbyV)
  strip(o, cheek, 0, cheek.length, 36.4, soffit, 719, -0.02)
}
function tower(o: Pass) {
  const { g, near, b } = o,
    p = b.p
  const [v0, v1] = coreV
  // West: two wings, the taller core between them and three lower bays.
  const nw = side(o, face.west, -74.05, face.west, v0),
    sw = side(o, face.west, v1, -40.0, 11.53)
  elevation(o, nw, [['g', 2.3], ['p', 5.4], ['g', 1.7], ['p', 7.9], ['g', 3.3], ['p', 2.9]], 34.4, wingTop, 11)
  elevation(o, sw, [['p', 2.4], ['g', 1.6], ['p', 1.5], ['g', 1.6], ['p', 7.9], ['g', 1.5], ['p', 3.9], ['g', 2.4]], soffit, wingTop, 23)
  const core = side(o, -43.76, v0, face.core, v1)
  elevation(o, core, [['p', 2.1], ['d', 9.2], ['p', 15], ['d', 10.8], ['p', 1.9]], floor, level(13), 37)
  precast(o, core, 0, core.length, level(13), coreTop, 41, 0.01)
  shelf(core, band, core.m, core.length, coreTop - 0.4, 0.4, 0.14)
  shelf(core, band, core.m, core.length, level(13) - 0.17, 0.34, 0.12)
  // Ground floor of the core on the plaza: dark storefront and one door.
  for (const [l, r] of [[2.1, 11.3], [26.3, 37.1]]) {
    core.plate(0x2f3233, (l + r) / 2, floor + storey / 2, 0.03, r - l, storey - 0.3)
    if (near) for (let t = l; t <= r; t += 1.53) core.plate(mullion, t, floor + 2.4, 0.06, 0.08, 4.8)
  }
  core.plate(0x33302d, 18.6, floor + 1.15, 0.05, 1.1, 2.3)
  const run = (f: Face, y: number, Y: number, bays: Bay[], seed: number) => elevation(o, f, bays, y, Y, seed)
  run(side(o, -42.62, -70.36, -42.75, bumpV), 35.2, shoulderTop, [['p', 3], ['g', 1.3], ['p', 3.4]], 51)
  run(side(o, face.west, -70.39, -42.62, -70.36), 35, shoulderTop, [['p', 1]], 55)
  run(side(o, -42.75, bumpV, -43.03, v0), floor, bumpTop, [['p', 2.4], ['g', 9.1], ['p', 0.5]], 57)
  run(side(o, face.west, bumpV, -42.75, bumpV), floor, bumpTop, [['p', 1]], 61)
  run(side(o, face.core, v1, -43.81, -0.27), floor, bumpTop, [['p', 1.2], ['g', 8.6], ['p', 1.4]], 65)
  run(side(o, -43.81, -0.27, -39.99, -0.42), floor, bumpTop, [['p', 1]], 69)
  // The core's returns above the wing roofs and the bays.
  run(side(o, face.west, v0, -43.76, v0), bumpTop, level(13), [['p', 1]], 73)
  run(side(o, face.core, v1, face.west, v1), bumpTop, level(13), [['p', 1]], 74)
  for (const f of [side(o, -22, v0, -43.76, v0), side(o, face.core, v1, -22, v1), side(o, -22, v1, -22, v0)]) {
    precast(o, f, 0, f.length, wingTop - 0.6, coreTop, 78, -0.01)
    shelf(f, band, f.m, f.length, coreTop - 0.4, 0.4, 0.14)
  }
  // South, over the porch.
  run(side(o, -40.01, 11.53, -27.69, 11.57), soffit, wingTop, [['g', 2.3], ['p', 6.6], ['g', 1.4], ['p', 2]], 83)
  run(side(o, -27.69, 11.57, -27.69, 9.66), soffit, wingTop, [['p', 1]], 87)
  run(side(o, -27.69, 9.66, -22.41, 9.68), soffit, wingTop, [['g', 1]], 88)
  run(side(o, -22.41, 9.68, -22.42, 11.82), soffit, wingTop, [['p', 1]], 89)
  run(side(o, -22.42, 11.82, -2.79, 11.87), soffit, wingTop, [['p', 5.2], ['g', 1.4], ['p', 2.6], ['g', 1.4], ['p', 6.7], ['g', 2.3]], 91)
  run(side(o, -2.79, 11.87, -2.77, 0), soffit, wingTop, [['g', 2.3], ['p', 9.6]], 95)
  run(side(o, -2.77, -0.01, 0, 0), soffit, wingTop, [['g', 1]], 97)
  guadalupe(o)
  // North, on 18th. The lowest three floors are glass at the corner.
  const n = side(o, 0, -73.46, -19.19, -73.69)
  elevation(o, n, [['p', 7.5], ['g', 2.6], ['p', 4], ['g', 1.3], ['p', 3.8]], third + storey, wingTop, 101)
  strip(o, n, 0, 10.1, 35.8, third + storey, 105)
  precast(o, n, 10.1, 14.4, third, third + storey, 106)
  strip(o, n, 10.1, 14.4, 35.8, third, 107)
  precast(o, n, 14.4, n.length, 33.8, third + storey, 108)
  lines(o, n, 35.8, third + storey + 0.4)
  shelf(n, slate, n.m, n.length, 34.2, 1.9, 0.1)
  run(side(o, -19.19, -73.69, -19.19, -71.14), 33.8, wingTop, [['p', 1]], 111)
  run(side(o, -19.19, -71.14, -27.01, -71.15), 33.8, wingTop, [['g', 1]], 113)
  run(side(o, -27.01, -71.15, -27.01, -74.03), 33.8, wingTop, [['p', 1]], 115)
  const service = side(o, -27.01, -74.03, -39.9, -74.07)
  run(service, 33.4, wingTop, [['p', 4.5], ['g', 1.5], ['p', 4.6], ['g', 2.3]], 117)
  // A service bay on 18th behind a rolling door.
  const [sx, , sz] = service.at(4.6, 0, 0.4),
    sy = o.ground(sx, sz)
  service.plate(0x3a3a38, 4.6, sy + 2.3, 0.09, 5.2, 4.6)
  for (let i = 0; i < (near ? 12 : 3); i++) service.plate(i % 2 ? 0xa3a29d : 0x9a9994, 4.6, sy + ((i + 0.5) * 4.4) / (near ? 12 : 3), 0.12, 4.9, (4.4 / (near ? 12 : 3)) * 0.88)
  shelf(service, band, 4.6, 5.8, sy + 4.55, 0.3, 0.7)

  // Roofs.
  g.cap([p[0], courtsPoint(face.west, v0), ...p.slice(7)], wings, roof)
  parapet(g, [p[0], ...p.slice(7)], wings, wingTop)
  const frame = siteFrame(courtsPoint(0, 0), courtsAngle)
  const coreRing = [courtsPoint(-22, v0), courtsPoint(-43.76, v0), courtsPoint(face.core, v1), courtsPoint(-22, v1)]
  g.cap(coreRing, coreDeck, roof)
  parapet(g, coreRing, coreDeck, coreTop)
  g.cap([p[1], p[2], courtsPoint(-42.75, bumpV), courtsPoint(face.west, bumpV)], shoulderTop - 0.05, 0xc9c5bb)
  g.cap([courtsPoint(face.west, bumpV), courtsPoint(-42.75, bumpV), p[3], p[4], courtsPoint(face.west, v0)], bumpTop - 0.05, 0xc9c5bb)
  g.cap([courtsPoint(face.west, v1), courtsPoint(face.core, v1), p[5], p[6]], bumpTop - 0.05, 0xc9c5bb)
  const unit = (u: number, v: number, U: number, V: number, y: number, Y: number, c = 0x8d9395) =>
    mechanical(o, [frame.rect(u, v, U, V), y, Y], c)
  unit(-22, -52, -7.5, -10, wings, plantTop, 0x9ba0a1)
  unit(-31, -24, -24.5, -14.5, coreDeck, peak)
  if (near) {
    // Small units stand behind the parapets, too far off to count louvres.
    const small = (u: number, v: number, U: number, V: number, y: number, Y: number) =>
      mechanical({ ...o, near: false }, [frame.rect(u, v, U, V), y, Y], 0x7f8587)
    small(-38, -44, -33.5, -38, coreDeck, level(13) + 2.9)
    small(-37, -68, -32, -63, wings, wings + 1.9)
    small(-14, 2.5, -8.5, 7, wings, wings + 1.9)
    small(-19, -66, -13, -60, wings, wings + 2.1)
    small(-18, -44, -12, -36, plantTop, plantTop + 1.3)
  }
}

// The double-height lobby. Its glass is clear, so the room itself is drawn:
// limestone, a round desk, benches and the ring lamps over them.
function lobby(o: Site) {
  const { g, near, light, props } = o,
    { at, place, box } = props
  const glow = light ?? g,
    top = soffit - 0.05
  const back = -17.6
  g.cap(place([[-19, face.porch], [face.lobby, face.porch], [face.lobby, lobbyV], [-19, lobbyV]]), floor + 0.03, 0xd9d6cc)
  // Seen from below, so it is wound the other way from a floor.
  glow.quad(at(-19, top, lobbyV), at(face.lobby, top, lobbyV), at(face.lobby, top, face.porch), at(-19, top, face.porch), 0x9d8461)
  const room = side(o, back, lobbyV, back, face.porch)
  const inner = (l: number, r: number, y: number, Y: number, c: number, d = 0, batch = glow) => {
    // The far wall faces the street, so it runs the other way.
    batch.quad(at(back + d, y, l), at(back + d, y, r), at(back + d, Y, r), at(back + d, Y, l), c)
  }
  inner(lobbyV, face.porch, floor, top, 0x9c8b6d)
  inner(-37, -26, floor, top, 0xa99a7b, 0.03)
  inner(-25, -10, floor + 3.7, floor + 5, 0x77736a, 0.03)
  inner(-25, -10, floor + 0.05, floor + 3.7, 0x6f6450, 0.02)
  if (near)
    for (let k = 1; k < 12; k++) {
      const y = floor + k * 0.76
      inner(-37, -26, y, y + 0.03, 0x7c6f57, 0.05)
    }
  glow.quad(at(back, floor, lobbyV + 0.02), at(face.lobby, floor, lobbyV + 0.02), at(face.lobby, top, lobbyV + 0.02), at(back, top, lobbyV + 0.02), 0x8c7d63)
  for (const v of [-16, -25.5, -35]) g.cyl(0xb3aea3, ...at(-8.4, (floor + top) / 2, v), 0.55, top - floor, 0, 0, near ? 14 : 7)
  // Ring lamps: a dark bronze hoop with a lit inner face.
  for (const [u, v, r, y] of [
    [-10.6, -20, 1.9, 5.9],
    [-12.6, -23.4, 1.5, 6.7],
    [-9.8, -24.6, 1.2, 5.3],
    [-12.2, -18.2, 1.1, 5.2],
    [-9.4, -31, 1.7, 6.3],
    [-12, -33.4, 1.2, 5.6],
  ]) {
    const n = near ? 12 : 7
    for (let i = 0; i < n; i++) {
      const p = (j: number, h: number, k = r) => at(u + k * Math.cos((j * 2 * Math.PI) / n), floor + y + h, v + k * Math.sin((j * 2 * Math.PI) / n))
      g.quad(p(i, 0), p(i + 1, 0), p(i + 1, 0.5), p(i, 0.5), 0x3c4a40)
      glow.quad(p(i, 0.02, r - 0.05), p(i + 1, 0.02, r - 0.05), p(i + 1, 0.48, r - 0.05), p(i, 0.48, r - 0.05), 0xffd9a0)
    }
  }
  if (near) {
    g.cyl(0x2c2a29, ...at(-11.4, floor + 0.55, -21), 1.9, 1.06, 0, 0, 20)
    g.cyl(0x9a6a3e, ...at(-11.4, floor + 1.1, -21), 1.96, 0.06, 0, 0, 20)
    for (const v of [-14, -20, -29, -36]) box(0xa8743f, -6.9, floor + 0.25, v, 0.75, 0.42, 3)
    for (let i = 0; i < 14; i++) box(0xcfc8b8, -15.6 + 0.02 * i, floor + 0.28 + i * 0.27, -36.6 + i * 0.62, 1.7, 0.12, 0.62)
    for (let i = 0; i < 4; i++) box(0x8d9294, -13.6 + i * 1.35, floor + 0.52, -11.4, 0.3, 1.04, 1.3)
  }
  // The plinth under the glass, which shows as the walk falls away.
  const plinth = side(o, face.lobby, face.porch, face.lobby, lobbyV)
  plinth.plate(slate, plinth.m, floor - 1.7, 0.03, plinth.length, 3.5)
  // Mullions full height at ten feet, with thin rods between the panes.
  for (const f of [side(o, face.lobby, face.porch, face.lobby, lobbyV), side(o, face.stone, face.porch, face.lobby, face.porch)]) {
    const n = Math.round(f.length / 3.05)
    for (let i = 0; i <= n; i++) f.box(mullion, (f.length * i) / n, (floor + soffit) / 2, -0.12, 0.13, soffit - floor, near ? 0.32 : 0.2)
    const heights = [0.1, 2.35, 3.9, 5.05, 6.6, 7.4, 8.9]
    for (const y of near ? heights : [0.1, 8.9]) f.box(0x3a3f40, f.m, floor + y, 0.01, f.length, 0.045, 0.045)
    // A pane or two still catches the sky.
    if (near) for (let i = 0; i < n; i += 4) windows(f, lobbyGlass, (f.length * (i + 0.5)) / n, f.length / n - 0.2, floor + 7.45, floor + 8.85, -0.03, 1, 1, 4640 + i)
  }
  void room
}
function porch(o: Site) {
  const { g, near, light, props, ground } = o,
    { at, place, box, block, masonry, flight, rail, height, pave } = props
  // Paving of the porch, the walk to the plaza and the ramp by the lobby.
  const deckY = floor + 0.025
  const slab: Point[] = [
    [-43.6, face.walk],
    [-43.6, steps.v],
    [steps.U, steps.v],
    [steps.U, sideSteps.V],
    [sideSteps.u, sideSteps.V],
    [sideSteps.u, face.porch],
    [face.stone, face.porch],
    [face.stone, face.walk],
  ]
  g.cap(place(slab), deckY, deck[0])
  if (near) {
    const joint = (u: number, v: number, U: number, V: number) => {
      const y = deckY + 0.007
      g.quad(at(u, y, v), at(u, y, V), at(U, y, V), at(U, y, v), 0xa9a497)
    }
    for (let u = -42; u < -6; u += 2.6) {
      const [v, half] = u < face.stone ? [1.5, 2.5] : [-0.6, 4.7]
      joint(u - 0.01, v - half, u + 0.01, v + half)
    }
    for (const v of [-6.3, -3.2, 0, 3]) joint(-18.8, v - 0.01, -6.4, v + 0.01)
  }
  pave(deck, ramp.u, ramp.foot - 2.4, ramp.U, ramp.v, 0.075)
  g.cap(place([[ramp.u, ramp.v], [ramp.u, sideSteps.v], [ramp.U, sideSteps.v], [ramp.U, ramp.v]]), deckY, deck[1])
  const riser = 0xb9b2a3
  flight(riser, [steps.u, steps.v], [steps.U, steps.v], [steps.u, steps.foot], [steps.U, steps.foot], deckY, 15)
  flight(riser, [sideSteps.u, sideSteps.V], [sideSteps.u, sideSteps.v], [sideSteps.U, sideSteps.V], [sideSteps.U, sideSteps.v], deckY, 10)
  // Slate-coloured walls: beds west of the steps in three tiers, the corner
  // bed in three more, and the retaining wall beside the ramp.
  for (const [u, v, U, V, y] of [
    [-43.8, 9.2, -16.2, 11.6, 35.35],
    [-43.8, 6.7, -16.2, 9.2, 36.2],
    [-43.8, 4.0, -16.2, 6.7, 37.0],
    [-6.6, 9.4, -0.5, 11.6, 35.85],
    [-6.6, 6.0, -0.5, 9.4, 36.8],
    [-6.6, 1.8, -0.5, 6.0, 37.75],
  ]) {
    masonry(slate, 0x737c82, u, v, U, V, y)
    block(soil, place([[u + 0.3, v + 0.3], [u + 0.3, V - 0.3], [U - 0.3, V - 0.3], [U - 0.3, v + 0.3]]), y - 0.1, y + 0.025)
  }
  for (let i = 0; i < 8; i++) {
    const v = ramp.v + 3.5 - ((ramp.v + 3.5 - ramp.foot) * i) / 8,
      V = ramp.v + 3.5 - ((ramp.v + 3.5 - ramp.foot) * (i + 1)) / 8
    const top = (q: number) => height(ramp.U - 0.3, q) + 0.16
    const [a, b] = [-2.0, -1.55]
    const foot = Math.min(height(-1.2, v), height(-1.2, V)) - 0.3
    g.quad(at(b, foot, v), at(b, foot, V), at(b, top(V), V), at(b, top(v), v), slate)
    g.quad(at(a, top(v) - 0.3, v), at(a, top(V) - 0.3, V), at(a, top(V), V), at(a, top(v), v), slate)
    g.quad(at(a, top(v), v), at(b, top(v), v), at(b, top(V), V), at(a, top(V), V), 0x737c82)
  }
  masonry(slate, 0x737c82, -4.6, -5.3, -1.55, -5.0, floor + 0.12)
  // Columns, the wood soffit and its long lamps.
  for (const [u, v] of columns) {
    const y = height(u, v + (v > 5 ? 2 : 0)) - 0.4
    g.cyl(0xb7b1a5, ...at(u, (y + soffit) / 2, v), 0.6, soffit - y, 0, 0, near ? 18 : 8)
  }
  const lid: Point[] = [
    [-39.95, -0.4],
    [-40.0, 11.5],
    [-27.69, 11.5],
    [-27.69, 9.66],
    [-22.41, 9.66],
    [-22.41, 11.8],
    [-2.8, 11.8],
    [-2.8, 0],
    [-0.02, 0],
    [-0.02, lobbyV],
    [face.lobby, lobbyV],
    [face.lobby, face.porch],
    [face.stone, face.porch],
    [face.stone, -0.4],
  ]
  g.cap(place(lid), soffit, wood)
  if (near)
    for (let v = 0.4; v < 11.4; v += 0.95) {
      const [u, half] = v > 9.5 ? [-12.6, 9.5] : [-21.4, 18.5],
        y = soffit - 0.012
      g.quad(at(u - half, y, v + 0.015), at(u - half, y, v - 0.015), at(u + half, y, v - 0.015), at(u + half, y, v + 0.015), 0xa58c6c)
    }
  if (light) {
    for (const [u, v] of [[-12, 8.6], [-12, 5.4], [-12, 2.2], [-12, -1], [-12, -4.2]]) box(0xffecc8, u, soffit - 0.03, v, 6.4, 0.04, 0.14, 0, light)
    for (let u = -36; u < -18; u += 4.4) box(0xffe8c0, u, soffit - 0.03, 4, 0.3, 0.04, 0.3, 0, light)
    for (let v = -8; v > -39; v -= 3.05) box(0xffe8c0, -2.6, soffit - 0.03, v, 0.22, 0.04, 0.22, 0, light)
  }
  // The limestone wall with the name, and glass further along the walk.
  const stone = (f: Face, l: number, r: number) => {
    const n = near ? Math.round((r - l) / 0.72) : 1
    for (let i = 0; i < n; i++) {
      const x = l + ((r - l) * (i + 0.5)) / n,
        h = hash('s' + i + Math.round(l * 7))
      const cuts = near ? [floor + 1.0, floor + 2.6 + (h % 5) * 0.42, floor + 5.6 + (h % 7) * 0.31, soffit] : [floor + 1.0, soffit]
      for (let k = 1; k < cuts.length; k++)
        f.plate([limestone, 0xc8bda6, 0xdad0ba, 0xcfc3ab][(h >>> (3 * k)) % 4], x, (cuts[k] + cuts[k - 1]) / 2, 0, (r - l) / n - (near ? 0.012 : 0), cuts[k] - cuts[k - 1])
    }
    if (near) f.plate(0xa89d88, (l + r) / 2, (floor + soffit) / 2, -0.01, r - l, soffit - floor)
    f.plate(slate, (l + r) / 2, floor + 0.5, 0.03, r - l, 1.0)
  }
  const south = side(o, face.west, face.walk, face.stone, face.walk),
    name = side(o, face.stone, face.walk, face.stone, face.porch)
  stone(south, 11.6, south.length)
  strip(o, south, 0, 11.6, floor, soffit, 151)
  south.plate(0x55595a, 15.4, (floor + soffit) / 2, 0.02, 1.0, soffit - floor)
  south.plate(0x77736a, 15.4, floor + 1.1, 0.05, 0.95, 2.2)
  stone(name, 0, name.length)
  disc(name, name.m, floor + 5.9, 0.06, 0.98, 0x34383a, near ? 28 : 12)
  if (near) disc(name, name.m, floor + 5.9, 0.075, 0.82, 0x6b7072, 28)
  lettering(name, 'TRAVIS COUNTY CIVIL AND', name.m, floor + 4.35, 0.07, 0.268, 0x2b2e2f, undefined, 0.58)
  lettering(name, 'FAMILY COURTS FACILITY', name.m, floor + 3.88, 0.07, 0.268, 0x2b2e2f, undefined, 0.58)
  if (near) name.plate(0x2f3436, name.m, floor + 2.1, 0.04, 1.15, 0.85)
  if (light) name.plate(0xffe6bb, name.m, soffit - 0.12, 0.35, 5.2, 0.05, light)
  // The bronze vestibule: five glazed leaves under the street number.
  const [vu, vv, vU, vV, vt] = porchWalls[4]
  const portal = side(o, vu, vV, vU, vV),
    W = portal.length
  portal.plate(0x5d5341, portal.m, floor + 1.55, -0.12, W - 0.7, 3.1, light ?? g)
  for (const x of [0.17, W - 0.17]) portal.box(bronze, x, (floor + vt) / 2, -1.05, 0.34, vt - floor, 2.3)
  portal.box(bronze, portal.m, vt - 0.17, -1.05, W, 0.34, 2.3)
  if (light) portal.plate(0xe9c48a, portal.m, floor + 2.95, -0.1, W - 0.9, 0.12, light)
  if (near) {
    for (let i = 0; i <= 5; i++) portal.box(0x1f2324, 0.35 + ((W - 0.7) * i) / 5, floor + 1.55, -0.06, 0.08, 3.1, 0.1)
    portal.box(0x1f2324, portal.m, floor + 2.35, -0.06, W - 0.7, 0.09, 0.1)
    portal.box(0x1f2324, portal.m, floor + 1.02, -0.05, W - 0.7, 0.06, 0.06)
    lettering(portal, '1700', portal.m + 0.9, floor + 2.68, -0.03, 0.27, 0x2a1d14, undefined, 0.5)
  }
  for (const s of [side(o, vU, vV, vU, vv), side(o, vu, vv, vu, vV)]) s.plate(bronze, s.m, (floor + vt) / 2, 0.01, s.length, vt - floor)
  // The sign on the corner bed, read from Guadalupe.
  const sign = side(o, -0.46, 6.0, -0.46, 1.8)
  lettering(sign, 'TRAVIS COUNTY CIVIL AND', sign.m, floor + 0.14, 0.03, 0.165, 0xd9dcdc, undefined, 0.55)
  lettering(sign, 'FAMILY COURTS FACILITY', sign.m, floor - 0.13, 0.03, 0.165, 0xd9dcdc, undefined, 0.55)
  if (light) sign.plate(0xffedcd, sign.m, floor + 0.36, 0.06, 3.6, 0.03, light)
  // A steel loop stands where the building has its sculpture. It is a plain
  // stand-in and not a copy of that work.
  const steel = 0xa9adae
  box(steel, -3.5, floor + 1.35, 4.0, 0.7, 1.7, 0.35, 0.5)
  const hoop = (r: number, y: number, tilt: number, n = near ? 16 : 8) => {
    const p = (i: number, w: number) => {
      const a = (i * 2 * Math.PI) / n,
        x = r * Math.cos(a)
      return at(-3.5 + x * Math.cos(tilt) - w * Math.sin(tilt), y + r * Math.sin(a), 4 + x * Math.sin(tilt) + w * Math.cos(tilt))
    }
    for (let i = 0; i < n; i++) g.quad(p(i, -0.2), p(i + 1, -0.2), p(i + 1, 0.2), p(i, 0.2), steel)
  }
  hoop(0.85, floor + 2.9, 0.5)
  hoop(0.62, floor + 3.2, 1.7)
  if (near) {
    const foot = (u: number, v: number) => ground(...courtsPoint(u, v))
    for (const u of [-12.4, -9.5]) rail([u, 4.3], [u, 10.4], floor, foot(u, 10.6), 0.95)
    rail([-15.35, 4.1], [-15.35, 10.4], floor, foot(-15.3, 10.6), 0.95)
    for (const v of [-4.8, 1.6]) rail([-5.1, v], [-1.5, v], floor, foot(-1.3, v), 0.95)
    rail([-43.6, 4.15], [-16.2, 4.15], floor, floor, 1.05, true)
    rail([-1.75, -5.2], [-1.75, -37.3], floor + 0.16, height(-2.3, -37.2) + 0.16, 0.95, true)
    rail([-5.0, -9.2], [-5.0, -37.3], floor, height(-5, -37.2), 0.92)
  }
  for (const [i, [u, v, kind]] of flagpoles.entries()) props.flag(u, v, kind, 11.4, i)
}

function streets(o: Site) {
  const { near, props } = o,
    { pave, masonry, bench, bollard, box, place, block, height } = props
  // Unit paving from the building to each kerb.
  const units = [0xa49c8d, 0xa1998a, 0xa79f90]
  pave(units, -1.55, -78.4, 5.0, -37.4, 0.062, 3.3)
  pave(units, -1.55, -37.4, 5.6, sideSteps.v, 0.062, 3.3)
  pave(units, sideSteps.U, sideSteps.v, 6.0, 1.8, 0.062, 3.3)
  pave(units, -0.5, 1.8, 6.0, 13.9, 0.062, 3.3)
  pave(units, -18, 11.6, -0.5, 14.2, 0.062, 3.3)
  pave(units, -78, 11.6, -18, 15.0, 0.062, 3.3)
  pave(units, steps.u, steps.foot, steps.U, 11.6, 0.062, 3.3)
  pave(units, -79, 8.25, -51.1, 11.6, 0.062, 3.3)
  pave(units, -51.1, 4.62, -43.8, 11.6, 0.062, 3.3)
  pave(units, -82.7, -78.4, -1.55, -74.1, 0.062, 3.3)
  pave(units, -91.8, -78.4, -82.75, -57.1, 0.062, 3.3)
  pave(units, -91.8, -57.1, -83.75, -40.6, 0.062, 3.3)
  pave(units, -91.8, -40.6, -82.75, -17.4, 0.062, 3.3)
  pave(units, -91.8, -17.4, -82.75, -13.4, 0.062, 3.3)
  pave(units, -82.75, stair.v, -79.45, -13.4, 0.062, 3.3)
  pave([0x97928a, 0x959088], -91.8, -13.4, -82, -4.9, 0.064, 2.4)
  pave(units, -91.8, -4.9, -79.45, 10.2, 0.062, 3.3)
  pave(units, -84, 10.2, -78, 12.2, 0.062, 3.3)
  if (!near) return
  // Raised kerbside beds with benches, as built along Guadalupe and 18th.
  for (const [u, v, U, V] of [
    [1.9, -19.6, 3.5, -12.4],
    [1.9, -34, 3.5, -27],
    [1.9, -48.6, 3.5, -41.6],
    [1.9, -65, 3.5, -57.6],
    [-30, -77.4, -24, -75.9],
    [-68.5, -77.4, -60, -75.9],
    [-58.6, -77.4, -50, -75.9],
    [-90.2, -72, -88.2, -66],
    [-90.2, -47, -88.2, -33],
    [-90.2, -30, -88.2, -18.5],
  ]) {
    const y = Math.max(height(u, v), height(U, V), height(u, V), height(U, v))
    masonry(formed, 0xb9b1a2, u, v, U, V, y + 0.42)
    block(soil, place([[u + 0.18, v + 0.18], [u + 0.18, V - 0.18], [U - 0.18, V - 0.18], [U - 0.18, v + 0.18]]), y + 0.3, y + 0.44)
  }
  for (const v of [-9.5, -23.4, -38, -53]) bench(1.2, v, Math.PI / 2)
  for (const u of [-24.8, -35.4]) bench(u, 12.6, 0)
  for (const [u, v] of bollards) bollard(u, v)
  // Rusted grates at the trees along 17th, bins and cycle hoops.
  for (const u of [-20, -30, -41]) box(0x87492c, u, height(u, 14.1) + 0.075, 14.1, 1.7, 0.03, 1.5)
  for (const [u, v] of [[4.2, 9.8], [-17.8, 12.9], [4, -70]]) {
    o.g.cyl(0x4a4f51, ...props.at(u, height(u, v) + 0.55, v), 0.29, 0.95, 0, 0, 10)
    o.g.cyl(0x202324, ...props.at(u, height(u, v) + 1.04, v), 0.31, 0.06, 0, 0, 10)
  }
  for (let i = 0; i < 6; i++) {
    const v = -33 + i * 1.1,
      y = height(-87, v)
    for (const s of [-1, 1]) box(0xa9acaa, -87 + s * 0.36, y + 0.42, v, 0.05, 0.84, 0.05)
    box(0xa9acaa, -87, y + 0.84, v, 0.77, 0.05, 0.05)
  }
}

function plazaDeck(o: Site) {
  const { g, near, light, props } = o,
    { at, place, box, block, rail, height } = props
  const y = floor + 0.02
  const slab: Point[] = [
    [-82.4, -72.1],
    [-42.6, -72.1],
    [-42.6, -50.4],
    [-43.6, -50.4],
    [-43.6, 4.3],
    [-51.5, 4.3],
    [-51.5, 7.9],
    [-79.0, 7.9],
    [-79.0, -40.9],
    [-83.5, -40.9],
    [-83.5, -51.7],
    [-82.0, -51.7],
    [-82.0, -57.1],
    [-82.4, -57.1],
  ]
  g.cap(place(slab), y, deck[1])
  g.cap(place([[lawn.u, lawn.v], [lawn.u, lawn.V], [lawn.U, lawn.V], [lawn.U, lawn.v]]), y + 0.03, 0x5f7f35)
  if (near) {
    const joint = (u: number, v: number, U: number, V: number) => box(0xaca799, (u + U) / 2, y + 0.006, (v + V) / 2, Math.max(0.025, U - u), 0.008, Math.max(0.025, V - v))
    for (let v = -70; v < 7; v += 4.5) if (v < lawn.v - 0.5 || v > lawn.V + 0.5) joint(-78.6, v, -44, v)
    for (let u = -76; u < -45; u += 5) if (u < lawn.u - 0.5 || u > lawn.U + 0.5) joint(u, -71, u, u > -51 ? 4 : 7.4)
    // Mown strips on the lawn.
    for (let i = 0; i < 6; i++) g.cap(place([[lawn.u, lawn.v + i * 2.37], [lawn.u, lawn.v + i * 2.37 + 1.18], [lawn.U, lawn.v + i * 2.37 + 1.18], [lawn.U, lawn.v + i * 2.37]]), y + 0.034, 0x688a3b)
  }
  // Board-formed concrete outside, a kerb and a mesh railing on top.
  for (const [u, v, U, V] of plazaWalls) {
    const foot = Math.min(height(u - 0.5, v - 0.3), height(u - 0.5, V + 0.3), height(U, V + 0.4), height(U, v - 0.4)) - 0.4
    const top = floor + 0.2,
      ring = place([[u, v], [u, V], [U, V], [U, v]])
    g.cap(ring, top, 0xbab2a3)
    for (let i = 0; i < 4; i++) {
      const [a, b] = [ring[i], ring[(i + 1) % 4]],
        f = wall(g, a, b, 0)
      f.plate(formed, f.m, (foot + top) / 2, 0, f.length, top - foot)
      g.uv.splice(-8, 8, 11001 + i, 0, 11001 + i + f.length, 0, 11001 + i + f.length, top - foot, 11001 + i, top - foot)
      if (near && f.length > 3) {
        for (let x = 0.4; x < f.length; x += 0.62) f.plate(hash('b' + x.toFixed(1)) % 3 ? 0x9a9183 : 0xb2a999, x, (foot + top) / 2, 0.008, 0.16, top - foot)
      }
    }
    if (!near) continue
    const long = U - u > V - v
    rail(long ? [u + 0.1, (v + V) / 2] : [(u + U) / 2, v + 0.1], long ? [U - 0.1, (v + V) / 2] : [(u + U) / 2, V - 0.1], top, top, 0.95, true)
  }
  // The street stair, in one flight along the wall to a landing.
  const n = near ? 27 : 6
  const bottom = height(-81, stair.v + 0.2)
  for (let i = 0; i < n; i++) {
    const a = stair.v + ((stair.top - stair.v) * i) / n,
      b = stair.v + ((stair.top - stair.v) * (i + 1)) / n
    const h0 = bottom + ((y - bottom) * i) / n,
      h = bottom + ((y - bottom) * (i + 1)) / n
    g.quad(at(stair.u, h0, a), at(stair.U, h0, a), at(stair.U, h, a), at(stair.u, h, a), 0x9d968a)
    g.quad(at(stair.u, h, a), at(stair.U, h, a), at(stair.U, h, b), at(stair.u, h, b), 0xbdb6a9)
  }
  g.cap(place([[stair.u, stair.top], [stair.U + 0.7, stair.top], [stair.U + 0.7, stair.end], [stair.u, stair.end]]), y, deck[0])
  if (near) for (const u of [-82.2, -79.6]) rail([u, stair.v], [u, stair.top], bottom, floor, 0.95)
  // Loading dock: rolling door, steel header and the shaft housing by it.
  const door = side(o, -82.36, -57.0, -82.36, -51.7),
    dy = height(-83.4, -54.4)
  door.plate(0x2e3031, door.m, dy + 2.0, 0.02, door.length, 4.2)
  for (let i = 0; i < (near ? 13 : 3); i++) door.plate(i % 2 ? 0xb8b5ac : 0xaeaba2, door.m, dy + ((i + 0.5) * 3.9) / (near ? 13 : 3), 0.05, door.length - 0.5, (3.9 / (near ? 13 : 3)) * 0.96)
  block(0x3b4043, place([[-84.7, -57.1], [-84.7, -51.6], [-82.3, -51.6], [-82.3, -57.1]]), 36.1, 37.3)
  if (light) box(0xffe6bd, -83.6, 36.06, -54.35, 1.6, 0.05, 0.16, 0, light)
  const [a, b, c, d, t] = vent
  block(0xe1dfd8, place([[a, b], [a, d], [c, d], [c, b]]), floor, t)
  if (near) for (let i = 1; i < 5; i++) box(0xc6c4bd, (a + c) / 2, floor + (i * (t - floor)) / 5, (b + d) / 2, c - a + 0.02, 0.03, d - b + 0.02)
  // The garage mouth's sign; the opening itself is cut with its ramp.
  const mouth = side(o, -79.42, -14, -79.42, -4.2)
  box(0x1e3a66, -79.5, 36.6, -9.1, 0.06, 1.0, 5.6)
  if (near) lettering(mouth, 'PARKING', mouth.m, 36.6, 0.13, 0.7, 0xf1f2ee, undefined, 0.95)
  if (light) box(0xfff0d0, -79.72, 37.2, -9.1, 0.1, 0.05, 5, 0, light)
}
function plazaRooms(o: Site) {
  const { near, light, props } = o,
    { place, box, block, shade, lamp, masonry } = props
  for (const [i, [u, v, U, V, t]] of cabins.entries()) {
    const ring = place([[u, v], [u, V], [U, V], [U, v]])
    block(0xcfcac0, ring, floor, t)
    block(0x7d7a75, place([[u - 0.02, v - 0.02], [u - 0.02, V + 0.02], [U + 0.02, V + 0.02], [U + 0.02, v - 0.02]]), floor, floor + 0.95)
    box(0x2c2f30, i ? (u + U) / 2 : U + 0.02, floor + 1.1, i ? v - 0.02 : (v + V) / 2, i ? 1.0 : 0.06, 2.2, i ? 0.06 : 1.0)
  }
  for (const [i, { u, v, U, V }] of pavilions.entries()) {
    const y = floor + 4.05 + i * 0.35
    const roofRing = place([[u, v], [u, V], [U, V], [U, v]])
    block(0x33383a, roofRing, y, y + 0.3, 0xe4e3de)
    const n = i ? 5 : 2
    for (let k = 0; k <= n; k++)
      for (const x of [u + 0.35, U - 0.35]) box(0x2b2f31, x, floor + 2.0 + i * 0.17, v + 0.35 + ((V - v - 0.7) * k) / n, 0.16, 4.1 + i * 0.35, 0.16)
    if (near) for (let k = 1; k < 14; k++) box(0x3c4143, (u + U) / 2, y - 0.05, v + ((V - v) * k) / 14, U - u - 0.2, 0.1, 0.06)
    if (light) for (let k = 0; k < n; k++) box(0xffe8c2, (u + U) / 2, y - 0.03, v + ((V - v) * (k + 0.5)) / n, 1.8, 0.04, 0.12, 0, light)
  }
  // The raised roof lantern that gives the plaza its highest City reading.
  block(0xe6e5df, place([[-59.4, -14.6], [-59.4, -11.4], [-56.4, -11.4], [-56.4, -14.6]]), 41.9, 43.64)
  // A covered way along the south edge joins the pavilion to the porch.
  const way = place([[-56, -4.4], [-56, -1.0], [-44.0, -1.0], [-44.0, -4.4]])
  block(0xe4e3de, way, floor + 3.6, floor + 3.75, 0xeeede8)
  for (let u = -55.4; u < -44; u += 3.65) for (const v of [-4.2, -1.2]) box(0x2b2f31, u, floor + 1.8, v, 0.13, 3.6, 0.13)
  for (const [u, v, U, V, t] of planters) {
    masonry(0xc2bcb0, 0xcfc9bd, u, v, U, V, t)
    block(soil, place([[u + 0.2, v + 0.2], [u + 0.2, V - 0.2], [U - 0.2, V - 0.2], [U - 0.2, v + 0.2]]), t - 0.1, t + 0.025)
  }
  for (const [u, v] of lamps) lamp(u, v)
  if (!near) return
  // A timber stage under the bright parasol, tables and wooden bench tops.
  block(0x7a4a30, place([[-77.6, -58], [-77.6, -53.6], [-73.4, -53.6], [-73.4, -58]]), floor, floor + 0.07)
  shade(-75.5, -55.8, 0xc93fa0)
  for (const [u, v] of [[-75.6, -64.2], [-70, -64.6], [-75, -44.5], [-69.4, -47.6], [-68, -9.5], [-73.4, -11.6], [-67.6, -5.2], [-52.6, -61]]) shade(u, v, (u * 10) % 2 ? 0xb9ad90 : 0x8ea09c)
  for (const [u, v, U, V] of planters.slice(3, 8)) {
    box(0x7a4a30, (u + U) / 2, floor + 0.62, V + 0.2, U - u, 0.08, 0.42)
    void v
  }
}
type Leaves = { shrub(at: [number, number, number], radius: number, height: number): void }
export function courtsShrubs(planting: Leaves) {
  const row = (u: number, v: number, U: number, V: number, y: number, gap: number, r: number, h: number) => {
    const n = Math.max(1, Math.round(Math.hypot(U - u, V - v) / gap))
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        k = (hash('c' + i + ',' + Math.round(u * 3) + ',' + Math.round(v * 3)) % 100) / 100
      const [x, z] = courtsPoint(u + (U - u) * t + (k - 0.5) * 0.3, v + (V - v) * t + (k - 0.5) * 0.3)
      planting.shrub([x, y, z], r * (0.8 + 0.4 * k), h * (0.75 + 0.5 * k))
    }
  }
  row(-43.4, 10.5, -16.6, 10.5, 35.35, 1.5, 0.5, 0.6)
  row(-43.4, 8, -16.6, 8, 36.2, 1.5, 0.5, 0.6)
  row(-43.4, 5.5, -16.6, 5.5, 37.0, 1.4, 0.55, 0.75)
  row(-6.2, 10.7, -0.9, 10.7, 35.85, 1.3, 0.45, 0.5)
  row(-6.2, 7.8, -0.9, 7.8, 36.8, 1.3, 0.45, 0.5)
  for (const [u, v, U, V, y] of planters) {
    const long = U - u > V - v
    row(long ? u + 0.3 : (u + U) / 2, long ? (v + V) / 2 : v + 0.3, long ? U - 0.3 : (u + U) / 2, long ? (v + V) / 2 : V - 0.3, y, 1.05, 0.62, 0.95)
  }
}

export function civilCourts(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, light?: Batch) {
  if (!isCivilCourts(b.id)) return
  const start = g.uv.length,
    f = siteFrame(courtsPoint(0, 0), courtsAngle),
    o: Site = { b, g, near, ground, light, f, props: siteProps(f, g, ground, near, light) }
  if (b.id === courtsId) {
    tower(o)
    lobby(o)
    porch(o)
    streets(o)
  } else {
    plazaDeck(o)
    plazaRooms(o)
  }
  probeWindows(g, start, probe)
}
