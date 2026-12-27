import type { Building } from './world'
import { area, bounds, tint, type Clad, type Look } from './uptownKit'
import { fits } from './uptownPlan'
import { isStrip } from './eastAvenuePlan'
import { avenueGuess, avenueNamed } from './eastAvenueLooks'
import { nowGuess, nowNamed } from './nowLooks'
import { isClay, roofTone } from './roofTones'

// Materials and rhythm for the ordinary blocks north of 15th Street. Named
// buildings follow photographs; the rest follow their kind and street, which
// docs/uptown.md records as inferred.
const tile = 0x8c5a46,
  lime = 0xd2c7af,
  buff = 0xb39a7c,
  comp = 0x5e5853
const L = (clad: Clad, paint: number, trim: number, rest: Partial<Look> = {}): Look => ({ clad, paint, trim, ...rest })
export const hall = (rest: Partial<Look> = {}) =>
  L('brick', buff, lime, {
    pitch: 3.4, floor: 4.1, w: 0.42, h: 0.56, sill: 0.24, deep: 0.28, panes: 2, transom: true, frame: 0x3f4a45,
    foot: { clad: 'stone', paint: lime, h: 4.2 }, tile: true, roof: tile, overhang: 1.25, street: 'lobby', ...rest,
  })
export const limestone = (rest: Partial<Look> = {}) => hall({ clad: 'stone', paint: 0xcfc3aa, ...rest })
export const laboratory = (rest: Partial<Look> = {}) =>
  L('brick', 0xb59c7d, lime, {
    pitch: 3.2, floor: 4.3, w: 0.46, h: 0.42, sill: 0.33, deep: 0.35, bands: true, frame: 0x44403a,
    foot: { clad: 'stone', paint: lime, h: 4.4 }, street: 'lobby', parapet: 1.1, ...rest,
  })
export const office = (paint: number, rest: Partial<Look> = {}) =>
  L('concrete', paint, tint(paint, 1.06), {
    pitch: 3, floor: 3.9, w: 0.82, h: 0.5, sill: 0.3, deep: 0.4, glass: 0x33424a, frame: 0x33393c, street: 'lobby', parapet: 1, ...rest,
  })
export const tower = (paint: number, trim: number, rest: Partial<Look> = {}) =>
  L('plain', paint, trim, {
    pitch: 3.1, floor: 3.05, w: 0.6, h: 0.64, sill: 0.15, deep: 0.16, panes: 2, sills: false, glass: 0x42535c,
    frame: 0x2e3335, balcony: 4, street: 'shops', parapet: 1.1, foot: { clad: 'brick', paint: 0x6d4a3c, h: 5 }, ...rest,
  })
export const walkup = (clad: Clad, paint: number, trim: number, rest: Partial<Look> = {}) =>
  L(clad, paint, trim, { pitch: 3.5, floor: 2.95, w: 0.46, h: 0.47, sill: 0.28, deep: 0.13, panes: 2, balcony: 3, roof: 0x8d877d, parapet: 0.6, ...rest })
export const house = (paint: number, trim: number, roof: number, rest: Partial<Look> = {}) =>
  L('plain', paint, trim, { pitch: 3.1, floor: 3, w: 0.36, h: 0.55, sill: 0.24, deep: 0.09, transom: true, roof, overhang: 0.6, frame: trim, ...rest })
export const garage = (clad: Clad, paint: number, rest: Partial<Look> = {}) =>
  L(clad, paint, tint(paint, 1.08), { street: 'deck', floor: 3.2, parapet: 1, roof: 0x8f8d87, ...rest })
export const store = (clad: Clad, paint: number, trim: number, rest: Partial<Look> = {}) =>
  L(clad, paint, trim, { pitch: 3.2, floor: 3.9, w: 0.42, h: 0.5, sill: 0.28, street: 'shops', parapet: 0.9, bands: false, ...rest })

export type Kind = 'hall' | 'lab' | 'office' | 'tower' | 'walkup' | 'house' | 'garage' | 'store' | 'church' | 'shed'
/** `tier` restyles the stacked parts of one building by their roof height;
 * `split` gives the walls below a height above the street a look of their own. */
export type Style = { kind: Kind; look: Look; tier?: (top: number) => Style; split?: [number, Style] }
const brown = 0x8a6248,
  red = 0x8c4a39,
  gold = 0xc9ad80
// One line per building that photographs or City records identify.
const named: Record<string, Style> = {
  // Capitol complex and the blocks beside it.
  '527909': { kind: 'garage', look: garage('concrete', 0xcfc3ae) },
  '504039': { kind: 'garage', look: garage('concrete', 0xcdc0ab) },
  '462975': { kind: 'garage', look: garage('concrete', 0xcbbda6) },
  '550724': { kind: 'garage', look: garage('concrete', 0xd2c5b0) },
  '652201': { kind: 'office', look: office(0xd8cdb9, { ribbon: true, h: 0.46 }) },
  '571325': { kind: 'lab', look: laboratory({ paint: 0xcabba0, clad: 'concrete', w: 0.2 }) },
  '568174': { kind: 'store', look: store('brick', 0xb79872, 0x5d3a2b, { arched: true, street: 'lobby' }) },
  '485466': { kind: 'tower', look: tower(0xc9b594, 0xe5dcc9, { clad: 'brick', balcony: 2, w: 0.5, street: 'lobby' }) },
  '525515': { kind: 'office', look: office(0xcab79b, { ribbon: true }) },
  '525738': { kind: 'tower', look: tower(0xd7c5a4, 0xb58a63, { balcony: 0, w: 0.4, h: 0.5, street: 'lobby', tile: true, roof: tile }) },
  '592244': { kind: 'office', look: office(0xcbb99b, { ribbon: true, glass: 0x2c3338 }) },
  '718803': { kind: 'office', look: office(0xc49e75, { clad: 'brick', w: 0.6 }) },
  '683551': { kind: 'tower', look: tower(0xd9d8d2, 0x3b4043, { w: 0.86, h: 0.78, sill: 0.1, balcony: 3 }) },
  '463006': { kind: 'tower', look: tower(0xb08e6a, 0xddd0ba, { clad: 'brick', w: 0.44, balcony: 2, street: 'lobby' }) },
  '528581': { kind: 'tower', look: tower(0xc7ad86, 0xe5dccb, { balcony: 0, w: 0.42, h: 0.5 }) },
  '663060': { kind: 'tower', look: tower(0xd5c29f, 0xa87453, { balcony: 0, w: 0.42, h: 0.5 }) },
  '462904': { kind: 'store', look: store('stone', 0xcfbf9f, 0x64503c, { street: 'lobby' }) },
  // The University of Texas.
  '526723': { kind: 'hall', look: hall({ floor: 3.05, pitch: 2.75, w: 0.4, h: 0.46, paint: 0xa98e70, transom: false }) },
  '526236': { kind: 'hall', look: hall({ floor: 3.05, pitch: 2.75, w: 0.4, h: 0.46, paint: 0xa98e70, transom: false }) },
  '551554': { kind: 'hall', look: limestone({ arched: true }) },
  // The research library: two blank limestone storeys over a glazed base.
  '653897': { kind: 'lab', look: laboratory({ clad: 'stone', paint: 0xcfc3aa, pitch: 11, floor: 8.4, w: 0.16, h: 0.84, sill: 0.08, bands: false, sills: false, glass: 0x5b6a6c }) },
  '656127': { kind: 'hall', look: hall({ pitch: 5, floor: 6.5, w: 0.44, h: 0.66, arched: true, paint: 0xa57e62 }) },
  '734456': { kind: 'hall', look: limestone() },
  '675538': { kind: 'hall', look: hall({ foot: { clad: 'stone', paint: lime, h: 8.5 }, w: 0.55 }) },
  '505680': { kind: 'hall', look: hall({ floor: 3.4, pitch: 3.6, w: 0.42, foot: { clad: 'stone', paint: lime, h: 8 } }) },
  '507336': { kind: 'hall', look: hall({ foot: { clad: 'stone', paint: lime, h: 9 }, w: 0.5 }) },
  '589955': { kind: 'lab', look: laboratory({ w: 0.6, h: 0.55, foot: { clad: 'stone', paint: lime, h: 8.8 } }) },
  '655081': { kind: 'lab', look: laboratory({ w: 0.52, h: 0.52 }) },
  '715399': { kind: 'lab', look: laboratory({ w: 0.62, h: 0.62, sill: 0.2 }) },
  '463679': { kind: 'garage', look: garage('brick', buff) },
  '655726': { kind: 'garage', look: garage('brick', buff) },
  '502881': { kind: 'garage', look: garage('brick', buff) },
  '611629': { kind: 'garage', look: garage('brick', buff) },
  '589099': { kind: 'garage', look: garage('brick', buff) },
  '529861': { kind: 'garage', look: garage('brick', buff) },
  '503847': { kind: 'garage', look: garage('brick', 0xb58c62) },
  '525275': { kind: 'garage', look: garage('brick', buff) },
  '570241': { kind: 'garage', look: garage('brick', buff) },
  '613959': { kind: 'lab', look: laboratory({ pitch: 5.5, floor: 9, w: 0.42, h: 0.7, sill: 0.14 }) },
  '594130': { kind: 'lab', look: laboratory({ pitch: 5.5, floor: 9, w: 0.42, h: 0.7, sill: 0.14 }) },
  '466150': { kind: 'office', look: office(0xb9ab93, { clad: 'stone', pitch: 4.2, w: 0.74, h: 0.72, sill: 0.12, panes: 3, glass: 0x40535e }) },
  '551631': { kind: 'lab', look: laboratory({ clad: 'stone', paint: 0xd9cbae, w: 0.34, h: 0.75, sill: 0.1, bands: false, pitch: 2.8 }) },
  // The Drag and West Campus.
  '733792': { kind: 'store', look: store('stone', 0xd6c8ad, 0x9c7a55, { w: 0.6, h: 0.55 }) },
  '657418': { kind: 'tower', look: tower(0xb79873, 0xded3bf, { clad: 'brick', w: 0.5, balcony: 0 }) },
  '554717': { kind: 'tower', look: tower(0xe3e1da, 0x3b4f63, { w: 0.76, h: 0.74, balcony: 3 }) },
  '512858': { kind: 'tower', look: tower(0xd8d5cd, 0x5a3b30, { w: 0.68 }) },
  '490461': { kind: 'tower', look: tower(0xc9c4b8, 0x373c40, { w: 0.72, h: 0.7 }) },
  '641335': { kind: 'tower', look: tower(0xd3b687, 0xece2cf, { clad: 'brick', w: 0.5, tile: true, roof: tile }) },
  '528179': { kind: 'tower', look: tower(0x3e4244, 0xb99667, { w: 0.62, h: 0.7, balcony: 0 }) },
  '486699': { kind: 'tower', look: tower(0xbba27d, 0xe6dccb, { clad: 'brick', w: 0.55 }) },
  '735333': { kind: 'tower', look: tower(0xe5e0d6, 0x8d5640, { w: 0.66, balcony: 2 }) },
  '732897': { kind: 'tower', look: tower(0x51565a, 0xe8e6e0, { w: 0.74, h: 0.72 }) },
  '697152': { kind: 'tower', look: tower(0xd8c9ae, 0x7d4c39, { w: 0.6 }) },
  '726333': { kind: 'tower', look: tower(0xcbc9c3, 0x25282b, { w: 0.7, h: 0.7, balcony: 2 }) },
  '525341': { kind: 'tower', look: tower(0xa8563c, 0xe5dcca, { clad: 'brick', w: 0.55 }) },
  '503131': { kind: 'tower', look: tower(0xd4d3cc, 0x4a6a78, { w: 0.76, h: 0.74, balcony: 2 }) },
  '626512': { kind: 'walkup', look: walkup('brick', 0x93604a, 0xd8cdb8, { street: 'shops' }) },
}
for (const id of ['699548', '663258', '533878', '594257', '714509', '529270', '566642'])
  named[id] = { kind: 'church', look: L('stone', 0xd9cbb0, 0xece2cd, { pitch: 5, floor: 9, w: 0.3, h: 0.72, sill: 0.14, deep: 0.35, arched: true, glass: 0x3a3550, roof: 0x6a4a3b, overhang: 0.7, street: 'lobby' }) }

/** Position tests follow the street lines, in metres from the Capitol. */
export const campus = (x: number, z: number) => z < -780 && x > -185 + (-850 - z) * 0.067
export const drag = (x: number, z: number) => z < -780 && !campus(x, z) && x > -262 + (-850 - z) * 0.067
const pick = <T,>(list: T[], n: number) => list[Math.abs(n) % list.length]
const cache = new Map<string, Style>()
export function styleOf(b: Building): Style {
  let style = cache.get(b.id)
  if (style) return style
  style = nowNamed(b.id) ?? (isStrip(b.id) ? avenueNamed(b.id) : named[b.id]) ?? nowGuess(b) ?? (isStrip(b.id) ? avenueGuess(b, Math.abs(area(b.p)) / 2) : guess(b))
  // The photograph knows the roof better than a guess does.
  const roof = roofTone(b.id)
  if (roof !== undefined) style = { ...style, look: { ...style.look, roof, tile: !!style.look.tile && isClay(b.id) } }
  cache.set(b.id, style)
  return style
}
function guess(b: Building): Style {
  const [x0, z0, x1, z1] = bounds(b.p),
    x = (x0 + x1) / 2,
    z = (z0 + z1) / 2,
    size = Math.abs(area(b.p)) / 2
  const row = fits[b.id],
    pitched = !!row.r,
    n = +b.id.replace(/\D/g, '') || 7
  const h = pitched ? Math.max(...row.r!.map((w) => w[6])) - row.y : (row.t ? row.t[row.t.length - 1][0] - row.y : b.h)
  const k = (n * 31 + (n >> 5)) % 9973
  if (size < 60 || h < 3) return { kind: 'shed', look: L('plain', pick([0xb9ad9a, 0x9a958c, 0xc9bfae], k), 0x6f6a63, { roof: comp, street: 'blank' }) }
  if (campus(x, z)) {
    if (pitched) return { kind: 'hall', look: k % 3 === 0 && x < 330 ? limestone({ floor: 4.2 }) : hall({ paint: pick([buff, 0xab8f70, 0xbda587], k) }) }
    if (size < 320) return { kind: 'shed', look: L('brick', buff, lime, { street: 'blank' }) }
    return { kind: 'lab', look: laboratory({ paint: pick([buff, 0xab8f70, 0xbda587, 0xa68a6b], k), w: pick([0.46, 0.34, 0.6], k >> 2), ribbon: k % 5 === 0 }) }
  }
  if (z < -780 && x < 150) {
    if (drag(x, z) && h < 17)
      return { kind: 'store', look: store(pick<Clad>(['brick', 'brick', 'plain', 'stone'], k), pick([0xa0694c, 0xb99a76, 0xd8ceb9, 0x8c5741, 0xc8b492, 0x7d6a58], k >> 2), pick([0xe3d9c5, 0x4a4540, 0xcfc2a9], k >> 4), { arched: k % 6 === 0 }) }
    if (h > 21) {
      const wall = pick([0xd9d6cd, 0xc4a57c, 0xb9b4aa, 0xe1d8c6, 0x8f5f49, 0x6b7072], k)
      return { kind: 'tower', look: tower(wall, pick([0x3f4548, 0xe9e4d8, 0x7a4b39], k >> 3), { clad: wall === 0xc4a57c || wall === 0x8f5f49 ? 'brick' : 'plain', w: pick([0.5, 0.62, 0.72], k >> 4), balcony: pick([2, 3, 4], k >> 5) }) }
    }
  }
  if (pitched && size < 430 && h < 14.5) {
    const paint = pick([0xe4ddcb, 0xc7cfc6, 0xd7c49d, 0xb9c3cc, 0xf0ece1, 0xa2715a, 0xcdbfa8, 0x9fae9b], k)
    return { kind: 'house', look: house(paint, paint === 0xf0ece1 ? 0x55606a : 0xf1ede2, pick([0x5e5853, 0x6d655c, 0x4e5052, 0x77675a, 0x8a8f90], k >> 3), paint === 0xa2715a ? { clad: 'brick' } : {}) }
  }
  const west = x < -270
  if ((west || pitched) && h < 22 && (z < -780 || x < -560 || pitched)) {
    const [clad, paint] = pick<[Clad, number]>([['brick', 0xa3694d], ['brick', 0xbf9a72], ['plain', 0xd9cbb0], ['brick', 0x86543f], ['plain', 0xc3b59b], ['stone', 0xd3c5a7], ['plain', 0xe2dccd]], k)
    return { kind: 'walkup', look: walkup(clad, paint, pick([0xeee7d8, 0x5a4a40, 0xd8ccb6], k >> 3), { balcony: h > 6 ? pick([2, 3], k >> 4) : 0, roof: pitched ? pick([0x5e5853, 0x6d655c, 0x7a5a48], k >> 2) : 0x8d877d, street: 'blank' }) }
  }
  if (h < 7.5 && size < 900) return { kind: 'store', look: store(pick<Clad>(['brick', 'plain', 'stone'], k), pick([brown, 0xcfc2a8, gold, red], k >> 2), 0xe0d6c3, { street: k % 3 ? 'shops' : 'lobby' }) }
  return { kind: 'office', look: office(pick([0xcdbda1, 0xc9b99c, 0xd8cfbf, 0xb89672, 0xbfb5a5], k), { clad: k % 3 === 0 ? 'brick' : 'concrete', ribbon: k % 4 === 0, w: pick([0.7, 0.5, 0.82], k >> 3) }) }
}
