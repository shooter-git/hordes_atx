import type { Building } from './world'
import { garage, hall, house, laboratory, office, store, tower, walkup, type Style } from './uptownLooks'
import type { Clad } from './uptownKit'
import { strip } from './eastAvenuePlan'

// Materials along the freeway. Rows with a comment follow photographs or
// published descriptions listed in docs/east-avenue.md; the rest take the
// City height, the roof form and the kind of business OpenStreetMap names.
const cream = 0xd9c69d,
  lime = 0xd2c7af,
  buff = 0xb39a7c
const stucco = (paint: number, trim: number, rest = {}) => tower(paint, trim, { foot: undefined, street: 'lobby', ...rest })
let rows: Record<string, Style> | undefined
// Built on first use: the shared looks and this table import one another.
const table = (): Record<string, Style> => ({
  // North of Dean Keeton, a medical tower and the Swisher Street flats.
  '526703': { kind: 'office', look: office(0xcdbfa8, { ribbon: true, h: 0.44, parapet: 1.4 }) },
  '592812': { kind: 'store', look: store('plain', 0xd8b981, 0x7a3b2c, { roof: 0x7b4a3a }) },
  '676441': { kind: 'walkup', look: walkup('brick', 0x9c674c, 0xe7dfcf, { balcony: 2 }) },
  '549428': { kind: 'walkup', look: walkup('brick', 0xb98f68, 0x5a4a40, { balcony: 2 }) },
  '567705': { kind: 'walkup', look: walkup('plain', 0xc9b48f, 0xefe7d6, { balcony: 3, roof: 0x6d655c }) },
  '551674': { kind: 'walkup', look: walkup('brick', 0x8d5a44, 0xd9ceb8, { balcony: 3, roof: 0x5e5853 }) },
  '547822': { kind: 'walkup', look: walkup('plain', 0xb8b39f, 0xf0ebdd, { balcony: 2, roof: 0x5e5853 }) },
  '718745': { kind: 'walkup', look: walkup('brick', 0xa9775a, 0xe2d8c4, { balcony: 2, roof: 0x6d655c }) },
  // The university's service yards and flats.
  '548752': { kind: 'lab', look: laboratory({ w: 0.24, h: 0.3, bands: false, floor: 4.6, pitch: 5 }) },
  '683695': { kind: 'lab', look: laboratory({ w: 0.24, h: 0.26, bands: false, floor: 5, pitch: 6, roof: 0xa9aca8 }) },
  '611080': { kind: 'lab', look: laboratory({ w: 0.3, h: 0.3, bands: false, pitch: 5, roof: 0x9fa39f }) },
  '506091': { kind: 'lab', look: laboratory({ w: 0.3, h: 0.3, bands: false, pitch: 5, roof: 0xa9aca8 }) },
  '654081': { kind: 'lab', look: laboratory({ w: 0.3, h: 0.3, bands: false, pitch: 5 }) },
  '503535': { kind: 'hall', look: hall({ foot: undefined, floor: 3.4, pitch: 2.8, w: 0.5, h: 0.5, roof: 0x6f7a74, tile: false }) },
  '588435': { kind: 'house', look: house(0xc3b397, 0xf0ebde, 0x6f7a74) },
  '463184': { kind: 'lab', look: laboratory({ w: 0.24, h: 0.3, bands: false }) },
  '719603': { kind: 'lab', look: laboratory({ w: 0.5, h: 0.5, parapet: 0.9 }) },
  '661147': { kind: 'tower', look: tower(buff, 0xe2d8c3, { clad: 'brick', w: 0.44, h: 0.52, balcony: 0, foot: { clad: 'stone', paint: lime, h: 4.2 }, street: 'lobby' }) },
  '488225': { kind: 'tower', look: tower(0xc3a985, 0xe2d8c3, { clad: 'brick', w: 0.44, h: 0.52, balcony: 0, foot: { clad: 'stone', paint: lime, h: 4.2 }, street: 'lobby' }) },
  '571190': { kind: 'hall', look: hall({ arched: true, floor: 4.6, pitch: 4.4, w: 0.5, h: 0.6 }) },
  '549486': { kind: 'lab', look: laboratory({ floor: 5.2, w: 0.72, h: 0.6, sill: 0.16, pitch: 4 }) },
  // Sixteenth to Eleventh.
  '549475': { kind: 'tower', look: stucco(0xdacfb9, 0x8b5a42, { w: 0.42, h: 0.46, balcony: 0, pitch: 3.6, parapet: 1.3 }) },
  '732944': { kind: 'store', look: store('plain', 0xdacfb9, 0x8b5a42, { street: 'lobby' }) },
  '726431': { kind: 'lab', look: laboratory({ clad: 'stone', paint: 0xd4c6aa, w: 0.56, h: 0.42, pitch: 3.6, bands: true, floor: 4.4 }) },
  '549469': { kind: 'office', look: office(0xb98a68, { clad: 'brick', w: 0.5, h: 0.44, deep: 0.25 }) },
  '551602': { kind: 'office', look: office(0xb07b5c, { clad: 'brick', w: 0.4, h: 0.46, roof: 0x77675a }) },
  '735164': { kind: 'office', look: office(0xd2c5ac, { clad: 'stone', w: 0.62, h: 0.5 }) },
  '634419': { kind: 'office', look: office(0xcfd0ca, { w: 0.84, h: 0.66, sill: 0.14, glass: 0x3c5058 }) },
  '676568': { kind: 'store', look: store('brick', 0xb98d68, 0xece4d2, { street: 'lobby', w: 0.6 }) },
  '551262': { kind: 'store', look: store('plain', 0xe3ded2, 0xc8702c) },
  '569781': { kind: 'store', look: store('plain', 0xe3ded2, 0x2f5a8c) },
  '714182': { kind: 'tower', look: stucco(0x7f3d31, 0xcfd2cf, { w: 0.6, h: 0.62, balcony: 2, pitch: 3.8, roof: 0x9fa39f }) },
  '624047': { kind: 'garage', look: garage('concrete', 0xb9b4a8) },
  '571251': { kind: 'store', look: store('brick', 0x9a5c45, 0xe0d6c3) },
  '569303': { kind: 'house', look: house(0x9c5a45, 0xefe8d8, 0x5e5853, { clad: 'brick' }) },
  // A 17-storey block over retail with its garage behind liner flats.
  // The hospital north of Dean Keeton: brown brick, dark strip windows.
  '593681': { kind: 'lab', look: laboratory({ clad: 'brick', paint: 0x9a7a62, h: 0.5, pitch: 7, parapet: 1.3 }) },
  '597125': {
    kind: 'tower',
    look: tower(0xa4644d, 0xdccfb5),
    tier: (top) =>
      top < 35
        ? { kind: 'lab', look: laboratory({ clad: 'stone', paint: 0xd8ccb4, w: 0.3, h: 0.36, bands: false, foot: undefined, pitch: 6, parapet: 1.1, roof: 0x7d8a62 }) }
        : top < 66
          ? { kind: 'tower', look: stucco(0xd9cbb0, 0xa4644d, { w: 0.66, h: 0.66, balcony: 2, glass: 0x47625f }) }
          : top > 79
            ? { kind: 'tower', look: stucco(0xd9cbb0, 0xeae0cb, { w: 0.84, h: 0.74, sill: 0.13, balcony: 2, pitch: 4.4, glass: 0x47625f, parapet: 1.8 }) }
            : { kind: 'tower', look: stucco(0xa4644d, 0xdccfb5, { clad: 'brick', w: 0.6, h: 0.6, balcony: 2, pitch: 3.9, glass: 0x47625f, parapet: 1.6 }) },
  },
  '699620': { kind: 'store', look: store('brick', 0xa8714f, 0xe6dcc7, { street: 'lobby', w: 0.56 }) },
  // The barbecue house on Eleventh: pale blue block with white trim.
  '732343': { kind: 'store', look: store('plain', 0x8fb8c6, 0xf1efe6, { parapet: 0.6 }) },
  '570726': { kind: 'store', look: store('brick', 0xb5855f, 0xe0d6c3) },
  // Eleventh to Sixth: the slope of flats above the frontage road.
  '656209': { kind: 'tower', look: tower(0xd9ceb9, 0x5b4a40, { w: 0.5, h: 0.6, balcony: 2, pitch: 3.6, foot: { clad: 'brick', paint: 0x8f5a43, h: 6.2 }, street: 'lobby' }) },
  '718263': { kind: 'tower', look: tower(0xa8654a, 0xe6ddcb, { clad: 'brick', w: 0.48, balcony: 2, pitch: 3.6, street: 'lobby', foot: { clad: 'stone', paint: lime, h: 3.6 } }) },
  '612370': { kind: 'tower', look: tower(0xe4e1d9, 0x34393c, { w: 0.68, h: 0.7, sill: 0.12, balcony: 2, pitch: 3.7, street: 'lobby', foot: { clad: 'brick', paint: 0x5a4a43, h: 7 } }) },
  '463302': { kind: 'walkup', look: walkup('plain', 0xd2a884, 0xf0e4cf, { balcony: 2, roof: 0x8c5a46, tile: true, foot: { clad: 'stone', paint: lime, h: 4 } }) },
  '591536': { kind: 'store', look: store('plain', 0xe2ddcf, 0xd3a92f) },
  '484640': { kind: 'store', look: store('plain', 0xe4dfd1, 0xb93a2e) },
  '663056': { kind: 'store', look: store('stone', 0xd3c5a7, 0x2f5a8c) },
  '508276': { kind: 'store', look: store('brick', 0xb7825f, 0x2d4f7c) },
  '466589': { kind: 'store', look: store('brick', 0xc09a72, 0x2d4f7c) },
  '718635': { kind: 'store', look: store('plain', 0xb9563f, 0xf0e2c0, { parapet: 0.5 }) },
  '657371': { kind: 'store', look: store('plain', 0xe7e2d3, 0x2f7378, { parapet: 0.9 }) },
  '625713': { kind: 'garage', look: garage('concrete', 0xbdb6a8) },
  '591012': { kind: 'store', look: store('brick', 0x8f5a43, 0xdacfba) },
  '652122': { kind: 'store', look: store('brick', 0x7d4c3a, 0x33383a, { w: 0.62, h: 0.62 }) },
  '507023': { kind: 'store', look: store('plain', 0x6f8f86, 0xeee7d6, { roof: 0x8a8f90 }) },
  '713778': { kind: 'store', look: store('brick', 0xa3634a, 0xd8cdb8) },
  // Brown brick tower of 1985, eighteen storeys.
  '587915': { kind: 'tower', look: tower(0x9c7657, 0xcbb393, { clad: 'brick', w: 0.58, h: 0.5, sill: 0.24, balcony: 0, pitch: 4.1, floor: 3.35, glass: 0x33393c, foot: { clad: 'brick', paint: 0x8a6549, h: 6.4 }, street: 'lobby' }) },
  // Sixth to the river.
  '526168': { kind: 'office', look: office(0x8a5b45, { clad: 'brick', w: 0.7, h: 0.66, sill: 0.14, glass: 0x35464e, foot: { clad: 'brick', paint: 0x4b4541, h: 5 }, street: 'shops' }) },
  '530390': { kind: 'store', look: store('plain', 0x7c8a8e, 0xe4e0d4, { w: 0.3, h: 0.34 }) },
  '591738': { kind: 'store', look: store('brick', 0xa06a4e, 0x4b4f50, { roof: 0xa4a8a5 }) },
  '505597': { kind: 'tower', look: tower(0xdcd8cc, 0x43484b, { w: 0.62, h: 0.66, balcony: 2, pitch: 3.7, foot: { clad: 'brick', paint: 0x8a5a45, h: 6.6 } }) },
  '614707': { kind: 'store', look: store('brick', 0xb08a68, 0x4a4540, { w: 0.24, h: 0.3 }) },
  '592732': { kind: 'garage', look: garage('concrete', 0xc6bdab) },
  '594374': { kind: 'store', look: store('brick', 0x9f6a4d, 0xd8ccb6, { w: 0.5 }) },
  // The former Palm School: cream brick, tall grouped sashes, a small red hip.
  '589046': { kind: 'hall', look: hall({ paint: cream, foot: undefined, floor: 4.5, pitch: 2.5, w: 0.62, h: 0.56, sill: 0.24, deep: 0.2, frame: 0x4a3a30, transom: true, roof: 0x9a4b38, overhang: 0.5 }) },
  '591831': { kind: 'hall', look: hall({ paint: cream, foot: undefined, floor: 4.2, pitch: 2.7, w: 0.6, h: 0.5, frame: 0x4a3a30, roof: 0x9a958b, parapet: 0.8, tile: false }) },
  '622591': { kind: 'house', look: house(0xd8c9a8, 0xf3eee0, 0x2e5f94, { w: 0.62, h: 0.56, overhang: 1 }) },
  '525265': { kind: 'store', look: store('plain', 0xd29a5b, 0x3a6a64) },
  '487482': { kind: 'lab', look: laboratory({ paint: 0xc59b74, trim: 0x2f6a8a, w: 0.6, h: 0.44, bands: false, foot: undefined }) },
  '507546': { kind: 'lab', look: laboratory({ paint: 0xbd9a76, w: 0.56, h: 0.56, sill: 0.18, floor: 5, pitch: 4 }) },
  '507448': { kind: 'garage', look: garage('concrete', 0xd6cbb5) },
  '506205': { kind: 'tower', look: stucco(0xe2d9c6, 0xb99c78, { w: 0.6, balcony: 2, pitch: 3.9 }) },
  '529473': { kind: 'walkup', look: walkup('plain', 0xdccfb5, 0xa8835e, { balcony: 2 }) },
  '588103': { kind: 'walkup', look: walkup('plain', 0xdccfb5, 0xa8835e, { balcony: 2 }) },
  '484338': { kind: 'walkup', look: walkup('plain', 0xdccfb5, 0xa8835e, { balcony: 2 }) },
  '594830': { kind: 'store', look: store('brick', 0xc09a72, 0x2d4f7c, { street: 'blank' }) },
  // The lakeside hotel: cream garage decks, glass bays between cream piers
  // and a red-brown crown over the terrace and the top floor.
  '594279': {
    kind: 'garage',
    look: garage('concrete', 0xdfd2b8),
    tier: (top) =>
      top < 21
        ? { kind: 'garage', look: garage('concrete', 0xdfd2b8) }
        : top < 26
          ? { kind: 'office', look: office(0x9b4a3a, { w: 0.8, parapet: 1.4 }) }
          : { kind: 'tower', look: stucco(0xdfd2b8, 0x8e4536, { w: 0.74, h: 0.84, sill: 0.08, pitch: 4.4, floor: 2.9, balcony: 0, glass: 0x2f3c40, parapet: 2.6 }) },
  },
})
export const avenueNamed = (id: string) => (rows ??= table())[id]

const pick = <T,>(list: T[], n: number) => list[Math.abs(n) % list.length]
export function avenueGuess(b: Building, size: number): Style {
  const row = strip[b.id],
    n = +b.id.replace(/\D/g, '') || 7,
    k = (n * 31 + (n >> 5)) % 9973
  const h = row.r ? Math.max(...row.r.map((w) => w[6])) - row.y : row.t ? row.t[row.t.length - 1][0] - row.y : b.h
  if (size < 46 || h < 2.8)
    return { kind: 'shed', look: { clad: 'plain', paint: pick([0xb9ad9a, 0x9a958c, 0xc9bfae, 0x8d8372], k), trim: 0x6f6a63, roof: 0x77736c, street: 'blank' } }
  if (size < 360 && h < 13 && (row.r || h < 6.5)) {
    // Weatherboard cottages, bungalows and the odd new box between them.
    const paint = pick([0xe6dfcd, 0xb9c7bd, 0xd8c08e, 0xa9b8c4, 0xefebdf, 0xa0705a, 0xc9b79c, 0x8fa394, 0xd6a27c, 0x7f949c], k)
    const trim = paint === 0xefebdf ? 0x4e6068 : 0xf1ede2
    return { kind: 'house', look: house(paint, trim, pick([0x5e5853, 0x6d655c, 0x4e5052, 0x77675a, 0x8f9696], k >> 3), { ...(paint === 0xa0705a ? { clad: 'brick' as Clad } : {}), parapet: 0.35 }) }
  }
  if (h > 15) return { kind: 'tower', look: stucco(pick([0xd8cfbd, 0xbf9b78, 0xc9c5ba], k), pick([0x51565a, 0xeee6d6], k >> 2), { balcony: 2, w: 0.55 }) }
  if (h > 7 && size > 150 && (row.r || k % 3))
    return { kind: 'walkup', look: walkup(pick<Clad>(['brick', 'plain', 'plain'], k), pick([0xa56f52, 0xcdbd9f, 0xb7b2a2, 0xc49a74], k >> 2), pick([0xeee7d8, 0x5a4a40], k >> 4), { balcony: 2, roof: row.r ? 0x665e57 : 0x8d877d }) }
  return { kind: 'store', look: store(pick<Clad>(['brick', 'plain', 'brick', 'stone'], k), pick([0x9a6248, 0xcfc2a8, 0xb98d66, 0x6f8078, 0xc77f55], k >> 2), pick([0xe0d6c3, 0x43484a], k >> 4), { parapet: 0.8 }) }
}
/** Direction (x, z) that shopfronts look when the City lists no street edge. */
export const facingRoad: Record<string, [number, number]> = {
  '484640': [-0.95, -0.31], '663056': [0.95, 0.31], '508276': [-0.95, -0.31], '466589': [0.98, -0.2], '657371': [-0.89, -0.46],
  '732343': [0.29, 0.96], '591012': [-0.95, -0.31], '652122': [-0.95, -0.31], '713778': [0.95, 0.31], '530390': [-0.95, -0.31],
  '591738': [-0.95, -0.31], '614707': [-0.95, -0.31], '622591': [0.3, 0.95], '592812': [0.88, 0.48], '551262': [0.95, 0.31],
  '569781': [0.95, 0.31], '591536': [0.95, 0.31], '507023': [-0.95, -0.31], '732944': [-0.89, -0.46],
}
