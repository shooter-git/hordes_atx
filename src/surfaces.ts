import * as T from 'three'
import { drawn, kinds } from './footing'
import { groundCover } from './lighting'

// What a round struck, as far as its dust, its mark and its sound go.
export type Surface = 'concrete' | 'brick' | 'glass' | 'metal' | 'wood' | 'grass' | 'asphalt' | 'plaster' | 'water'

export type Struck = {
  // The colours of the grit thrown out, light and dark.
  dust: [number, number]
  chip: number
  // Grit, sparks and solid chips for one round, before the quality's share.
  puffs: number; sparks: number; chips: number
  // Metres across for its mark, and the mark's tint.
  size: number; stain: number
}
export const struck: Record<Surface, Struck> = {
  concrete: { dust: [0xb9b2a4, 0x8e887d], chip: 0x9d968a, puffs: 5, sparks: 1, chips: 4, size: 0.15, stain: 0xffffff },
  brick: { dust: [0xb07a62, 0x7f4a39], chip: 0x8a4a38, puffs: 5, sparks: 0, chips: 5, size: 0.16, stain: 0xffffff },
  glass: { dust: [0xd4e2e6, 0xaebfc6], chip: 0xbfd6dc, puffs: 2, sparks: 0, chips: 7, size: 0.44, stain: 0xf2fbff },
  metal: { dust: [0x8f8f8c, 0x6b6b69], chip: 0x8c8f92, puffs: 1, sparks: 8, chips: 1, size: 0.085, stain: 0xffffff },
  wood: { dust: [0xbfa27a, 0x8f7350], chip: 0xa9824f, puffs: 3, sparks: 0, chips: 6, size: 0.12, stain: 0xffffff },
  grass: { dust: [0x6b5a3e, 0x4b4a2b], chip: 0x4d5a26, puffs: 5, sparks: 0, chips: 5, size: 0.2, stain: 0xffffff },
  asphalt: { dust: [0x8d8980, 0x5d5b57], chip: 0x4a4947, puffs: 5, sparks: 2, chips: 4, size: 0.13, stain: 0xb8b8b8 },
  plaster: { dust: [0xe2ddd2, 0xbdb6a8], chip: 0xd8d2c4, puffs: 5, sparks: 0, chips: 3, size: 0.13, stain: 0xffffff },
  water: { dust: [0xe6f1f4, 0xb9d2dc], chip: 0xdfeef2, puffs: 6, sparks: 0, chips: 0, size: 0.6, stain: 0xe8f4f8 },
}

const c = new T.Color(), hsl = { h: 0, s: 0, l: 0 }
// Buildings carry their colour on their corners: red clay is brick, the rest
// stone. Their windows are src/panes.ts's to find.
export function wallSurface(hit: T.Intersection): Surface {
  const a = (hit.object as T.Mesh).geometry?.getAttribute('color')
  if (!a || !hit.face) return 'concrete'
  c.setRGB(a.getX(hit.face.a), a.getY(hit.face.a), a.getZ(hit.face.a)).getHSL(hsl, T.SRGBColorSpace)
  return hsl.s > 0.17 && (hsl.h < 0.075 || hsl.h > 0.95) ? 'brick' : 'concrete'
}
export function groundSurface(x: number, z: number, paved: boolean): Surface {
  const kind = drawn(x, z),
    over = groundCover(x, z)
  if (kind > kinds.hard) return 'grass'
  // Where nothing tells a walk from a street, the bare ground says it is paved.
  if (kind && !over) return paved ? 'concrete' : 'asphalt'
  if (paved || !over) return paved ? 'concrete' : 'asphalt'
  if (over.road > 0.5) return 'asphalt'
  return !kind && over.green > 0.4 ? 'grass' : 'concrete'
}
const wooden = new Set(['bench'])
// Bodies the simulation names for itself.
export function namedSurface(name: string, prop = ''): Surface | undefined {
  if (name === 'water') return 'water'
  if (name === 'vehicle' || name === 'speaker') return 'metal'
  if (name === 'prop') return wooden.has(prop) ? 'wood' : prop === 'shelter' ? 'glass' : 'metal'
}
