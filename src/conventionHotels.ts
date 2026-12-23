import { avenue } from './avenuePlan'
import { side, storefront, type Ground } from './brazosFacade'
import { conventionHotels, glassId, isConventionHotel, paleId } from './conventionHotelsPlan'
import type { Batch } from './mesh'
import { mech, part, portal, slats, type Kit } from './raineyTowers'
import { lettering } from './rioLetters'
import { coping, glazing, mass, noise, planter, upright } from './towerKit'
import type { Building } from './world'
import { probeWindows } from './windowGrid'

const WEST = 0,
  NORTH = 3
const steelBlue = 0x5d7f9e,
  slot = 0x1c2733,
  stone = 0xd8d4c8,
  slate = 0x565d66,
  dusk = 0x3a4752
// Cafe windows on the corner of Fifth and Neches, and the bar on Red River.
function rooms(id: string, g: Batch, ground: Ground, near: boolean, inside: boolean, l?: Batch) {
  const row = storefront(near, inside, l),
    p = conventionHotels[id].plates
  const list: [number, number, number, number, number, number, number, number][] =
    id === paleId
      ? [
          [7, NORTH, 0.06, 0.94, 18.4, 3, 3, slate],
          [7, WEST, 0.06, 0.94, 18.4, 4, 3, slate],
          [1, 2, 0.1, 0.55, 16.6, 9, 1, slate],
        ]
      : [
          [5, 0, 0.1, 0.9, 13.6, 9, 1, 0x8f9aa2],
          [6, 1, 0.1, 0.9, 14.4, 8, 6, 0x8f9aa2],
        ]
  for (const [i, edge, a, b, top, n, kind, trim] of list) {
    const f = side(g, p[i], edge),
      s = part(f, a * f.length, b * f.length, 0.06)
    let base = -99
    for (const t of [0, 0.5, 1]) {
      const [x, , z] = s.at(t * s.length, 0, 1)
      base = Math.max(base, ground(x, z))
    }
    row(s, Math.min(base + 0.16, top - 2.4), top, n, kind, trim, 1.4)
  }
}
export function conventionHotelDisplays(b: Building, g: Batch, ground: Ground) {
  if (isConventionHotel(b.id)) rooms(b.id, g, ground, true, true)
}
// Mirror-blue slabs on a clear, floor-lined podium, with a white mast.
function glassHotel(k: Kit) {
  const { g, near, p, foot } = k
  for (const i of [0, 1, 2, 3, 4]) {
    const top = p[i][2]
    mass(g, p[i], { wall: steelBlue, glass: steelBlue, floor: 3.35, bay: 1.45, band: [0x7793ab, 0.12, 0.05] }, near, 2100 + i * 40, foot, 0xa9adad)
    for (let e = 0; e < p[i][0].length; e++) {
      const f = side(g, p[i], e)
      if (f.length < 5) continue
      // Hairline fins of unequal spacing run the full height.
      for (let t = 1.45 * 2, j = 0; t < f.length - 1; t += 1.45 * (2 + Math.floor(3 * noise(j, e, i))), j++)
        if (near || j % 3 === 0) upright(f, j % 4 ? 0x86a0b5 : 0x3d5a78, t, 46, top + 1.8, 0.14, 0.09, false)
      f.plate(0x6f8ea9, f.m, top + 0.9, 0.06, f.length, 1.8)
      // Blue lamps wash the parapet after dark.
      if (k.l) for (let t = 1.2; t < f.length - 1; t += 2.9) if (noise(t, e, i) > 0.35) f.plate(0x2f55d8, t, top + 0.3, 0.09, 1.1, 2, k.l)
    }
  }
  // Slots where the slabs pass one another.
  for (const [u, v, V] of [[567.65, 1238, 1262], [615.85, 1238, 1262]] as const) {
    const [x, z] = avenue(u, (v + V) / 2)
    g.box(slot, x, (foot + 136) / 2, z, 0.94, 136 - foot, V - v, -0.306)
  }
  for (const i of [5, 6]) {
    mass(g, p[i], { wall: 0x8ea3b0, glass: 0x7c98a8, floor: 4.7, bay: 2.1, band: [0xbcc7cc, 0.4, 0.22] }, near, 2400 + i * 30, foot, 0xb3b0a6)
    for (let e = 0; e < p[i][0].length; e++) {
      const f = side(g, p[i], e)
      if (f.length < 12) continue
      // Printed horizontal lines soften the ballroom levels.
      slats(f, 27, 40.4, 0xaebcc4, 0.92, 0.2, near, e)
      for (let t = 0.6; t < f.length; t += 8.4) upright(f, 0xc9cfd1, t, foot, 26.6, 0.35, 0.7, near)
    }
    coping(g, p[i], 0xaeb9be, 1.2, near)
  }
  mech(k, 7, 0x8b9aa6)
  // Mast: white tube, lattice collar and needle.
  const [x, z] = avenue(554, 1253),
    y = 137.5
  g.cyl(0xe4e6e4, x, y + 8.5, z, 0.85, 17, 0, 0, 10)
  g.cyl(0xcdd2d2, x, y + 23.5, z, 0.5, 13, 0, 0, 8)
  g.cyl(0xe4e6e4, x, y + 36.2, z, 0.14, 12.5, 0, 0, 6)
  if (near) for (const h of [4, 9, 14, 17, 21, 25, 30]) g.cyl(0x9aa3a6, x, y + h, z, 1.2 - h * 0.022, 0.24, 0, 0, 10)
  if (k.l) for (const h of [17.4, 30.4, 42]) k.l.oval(h > 40 ? 0xff4030 : 0xfff2d8, x, y + h, z, 0.42, 0.3, 0.42, 0, 0, 0, true)
  // Terrace pool above the ballrooms.
  const deck = 42.6,
    at = (u: number, v: number, h: number): [number, number, number] => {
      const [a, b] = avenue(u, v)
      return [a, h, b]
    }
  g.quad(at(552, 1272, deck + 0.12), at(552, 1284, deck + 0.12), at(578, 1284, deck + 0.12), at(578, 1272, deck + 0.12), 0x3f9fa8)
  if (near) {
    for (let i = 0; i < 9; i++) {
      const [a, b] = avenue(553 + i * 3, 1288)
      g.box(0xe6e2d6, a, deck + 0.32, b, 0.75, 0.16, 1.9, -0.306)
      g.box(0xe6e2d6, a, deck + 0.6, b, 0.75, 0.5, 0.12, -0.306)
    }
    for (const [u, v] of [[549, 1296], [558, 1303], [570, 1300], [578, 1308]]) {
      const [a, b] = avenue(u, v)
      g.box(0x6d6a60, a, deck + 0.35, b, 3.4, 0.7, 2.2, -0.306)
      for (let i = 0; i < 7; i++) g.oval(i % 2 ? 0x55703f : 0x6b8449, a + 2.4 * (noise(i, u, 1) - 0.5), deck + 1.1, b + 1.6 * (noise(i, u, 2) - 0.5), 0.6, 0.65, 0.55, 0, i, 0, true)
    }
  }
  portal(k, side(g, p[1], NORTH), 24, 10, 4.6, 0xaeb9be, '101')
}
// Pale L-shaped tower with a frame-like corner porch and stone podium.
function paleHotel(k: Kit) {
  const { g, near, p, foot } = k
  for (const i of [0, 1, 2]) {
    const top = p[i][2],
      crown = i === 2 ? 14 : 20.5
    mass(g, p[i], { wall: stone, glass: dusk, floor: 3.2, bay: 1.3, inset: [15, 1.6, 0.8], band: [stone, 1.05, 0.1] }, near, 2700 + i * 50, foot, 0xaeaaa0)
    for (let e = 0; e < p[i][0].length; e++) {
      const f = side(g, p[i], e)
      if (f.length < 6) continue
      const n = Math.max(2, Math.round(f.length / 3.9))
      for (let j = 0; j <= n; j++) upright(f, stone, 0.8 + ((f.length - 1.6) * j) / n, 24, top - (j % n ? crown : 0), 0.32, j % n ? 1.25 : 1.8, near)
      // Darker glazed suites at the top, shaded by projecting trellises.
      glazing(f, dusk, f.m, top - crown + 0.6, top - 1.8, 0.2, f.length - 3, Math.round((f.length - 3) / 1.5), Math.round((crown - 2.4) / 3.2), 2800 + e * 30 + i)
      for (let h = top - crown; h < top - 1; h += 3.2) f.plate(stone, f.m, h, 0.26, f.length - 2, 0.42)
      for (let q = 0; q < 3; q++) {
        const w = Math.min(4.4, f.length * 0.24),
          t = f.length * (0.2 + 0.3 * q)
        for (let r = 0; r < 3; r++) {
          const h = top - crown + 4 + r * 6.4
          if (h > top - 1) continue
          f.box(stone, t, h, 0.95, w, 0.26, 1.5)
          if (near) for (let s = -w / 2 + 0.2; s < w / 2; s += 0.5) f.box(0xb9b5a9, t + s, h + 0.3, 1.05, 0.08, 0.3, 1.7)
        }
      }
      if (f.length > 30) {
        // Service floors at the base keep a few square openings.
        for (let t = 5; t < f.length - 5; t += 7.8) glazing(f, dusk, t, 18.4, 21.4, 0.05, 2.6, 2, 1, 2950 + Math.floor(t))
        // One full-height slate bay marks each long wall.
        upright(f, slate, f.length * 0.86, 24, top + 1.6, 0.42, 4.2, near)
        glazing(f, 0x2f3a44, f.length * 0.86, 27, top - 1, 0.46, 1.5, 1, 29, 2900 + e)
      }
    }
    coping(g, p[i], stone, 1.4, near)
  }
  for (const i of [3, 4, 5]) mech(k, i, 0xb9b5a9)
  for (const i of [6, 7, 8, 9, 10, 11]) {
    const top = p[i][2],
      framed = i === 7 || i === 8
    mass(g, p[i], framed ? { wall: stone, glass: dusk, floor: 7.2, bay: 2, inset: [8, 2, 1.2], band: [stone, 1.3, 0.5] } : { wall: 0xc4bcaa, floor: 300 }, near, 3000 + i * 20, foot, 0xaeaaa0)
    for (let e = 0; e < 4; e++) {
      const f = side(g, p[i], e)
      if (f.length < 9) continue
      if (framed) {
        const n = Math.max(1, Math.round(f.length / 5.6))
        for (let j = 0; j <= n; j++) upright(f, stone, 0.8 + ((f.length - 1.6) * j) / n, foot, top, 0.8, 1.5, near)
        // Open loggia storey with a trellis eave above.
        f.plate(0x20262c, f.m, top - 12.5, 0.12, f.length - 2, 5.4)
        if (near) for (const h of [0.35, 0.7, 1.05]) f.plate(0x8a9096, f.m, top - 15.2 + h, 0.62, f.length - 1.6, 0.05)
        f.box(stone, f.m, top + 0.4, 0.9, f.length + 0.6, 0.3, 2.2)
      } else {
        // Large cut-stone joints and one tall slot of glass.
        if (near) for (let h = 16; h < top; h += 2.4) f.plate(0xaaa28f, f.m, h, 0.02, f.length, 0.05)
        if (near) for (let t = 3.4; t < f.length; t += 3.4) f.plate(0xaaa28f, t, (16 + top) / 2, 0.02, 0.05, top - 16)
        glazing(f, dusk, f.length * 0.3, 19.4, top - 4, 0.07, Math.min(7, f.length * 0.28), 4, 4, 3100 + i * 9 + e)
      }
    }
    coping(g, p[i], stone, 1, near)
  }
  // Drive-through canopy on Neches Street.
  const roof = p[12]
  mass(g, roof, { wall: 0xd7d5cd, floor: 300 }, near, 1, 18.7, 0xc9c7bf)
  g.quad(...(roof[0].map(([x, z]) => [x, 18.7, z]) as [[number, number, number], [number, number, number], [number, number, number], [number, number, number]]), 0x8a7a66)
  const w = side(g, roof, WEST)
  lettering(w, 'HOTEL', w.m, 19.35, 0.08, 0.9, slate, k.l)
  for (const t of [1.2, w.length - 1.2]) w.box(stone, t, (foot + 18.7) / 2, -1, 0.9, 18.7 - foot, 0.9)
  if (k.l) for (let t = 2; t < w.length; t += 3.4) for (const d of [-2, -5.4]) {
    const a = w.at(t - 0.3, 18.66, d - 0.3),
      b = w.at(t + 0.3, 18.66, d - 0.3),
      c = w.at(t + 0.3, 18.66, d + 0.3),
      e = w.at(t - 0.3, 18.66, d + 0.3)
    k.l.quad(a, b, c, e, 0xffe6b8)
  }
  portal(k, side(g, p[9], WEST), 9, 5, 3.4, slate, '500')
  portal(k, side(g, p[1], 2), 60, 4, 3.4, slate)
  if (near) for (let i = 0; i < 4; i++) planter(side(g, p[7], NORTH), 1.8 + i * 2.6, 34.4, -0.4, 2, 0x8b8578, near, i)
  // Sixth-floor terrace pool in the crook of the tower.
  const at = (u: number, v: number): [number, number, number] => {
    const [x, z] = avenue(u, v)
    return [x, 44.32, z]
  }
  g.quad(at(466, 950), at(466, 958), at(486, 958), at(486, 950), 0x3f9fa8)
}
export function conventionHotelExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, l?: Batch) {
  if (!isConventionHotel(b.id)) return
  const start = g.uv.length,
    { foot, plates } = conventionHotels[b.id],
    k: Kit = { g, near, l: near ? l : undefined, ground, foot, p: plates }
  ;(b.id === glassId ? glassHotel : paleHotel)(k)
  rooms(b.id, g, ground, near, false, near ? l : undefined)
  probeWindows(g, start, probe)
}
