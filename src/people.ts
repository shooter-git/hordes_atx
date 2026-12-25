import { hash } from './mesh'

// Who the other players are. Six people, each with a face, a build and clothes
// of their own, and four sets of colours: the same id always gives the same one,
// on every screen. src/survivors.ts draws them; until its files are here, and if
// they can't be had, src/horde.ts gives its distant bodies the same colours.

export type Top = 'jacket' | 'hoodie' | 'shirt'
type Person = { face: number; top: Top; hat?: 'cap' | 'beanie'; tail?: boolean; /** Metres off a neck that was made long. */ neck?: number; skin: number; hair: number }
export const people: Person[] = [
  { face: 0, top: 'jacket', skin: 0xb8846a, hair: 0x6e6860 },
  { face: 1, top: 'shirt', neck: 0.022, skin: 0x9c6b57, hair: 0x2c2522 },
  { face: 2, top: 'hoodie', skin: 0xb6836c, hair: 0x3a322c },
  { face: 3, top: 'jacket', hat: 'cap', skin: 0xad7e6c, hair: 0xa49d94 },
  { face: 4, top: 'shirt', hat: 'cap', tail: true, neck: 0.012, skin: 0xbf927f, hair: 0x2b2320 },
  { face: 5, top: 'hoodie', hat: 'beanie', skin: 0x855f50, hair: 0x4a4541 },
]
// Months outdoors: nothing bright but the team's band.
const tops: Record<Top, number[]> = {
  jacket: [0x5f6240, 0x34435a, 0x7d4f35, 0x4a4d50],
  hoodie: [0x74777a, 0x7a413a, 0x3a5546, 0x8f7548],
  shirt: [0xb0523f, 0x4d6c94, 0x748552, 0xb8934f],
}
const unders = [0xb9b2a2, 0x55606b, 0x7d5a4a, 0x8a8f86]
const bottoms = [0x43505f, 0x73674f, 0x3b3e42, 0x57543f]
const packs = [0x5b5038, 0x4a4f55, 0x57603f, 0x6e4f36]
const hats = [0x3d4650, 0x70402f, 0x565a3e, 0x6b6456]

export type Look = Person & { index: number; dyes: { top: number; under: number; bottom: number; pack: number; hat: number; boots: number; webbing: number } }
const known = new Map<string, Look>()
/** The person behind a player's id. */
export function personOf(id: string): Look {
  let look = known.get(id)
  if (!look) {
    // Mixed again: ids that differ in one letter must not share a wardrobe.
    let h = hash(id)
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
    h = (h ^ (h >>> 15)) >>> 0
    const who = h % people.length,
      set = (h >>> 8) & 3,
      other = (h >>> 12) & 3
    look = {
      ...people[who],
      index: who,
      dyes: { top: tops[people[who].top][set], under: unders[(set + 2 * other) & 3], bottom: bottoms[other], pack: packs[(set + other) & 3], hat: hats[(other + 1) & 3], boots: h & 0x10000 ? 0x59402d : 0x332d29, webbing: h & 0x20000 ? 0x4a4738 : 0x343633 },
    }
    known.set(id, look)
  }
  return look
}
/** The band on the arm and the patch on the pack: the teammates' colour on the map. */
export const team = 0x28ccb9

// A trade shows on the pack: white with a green cross, yellow, orange-red. No
// red cross, which belongs to the real one. Any other wears the pack they came with.
export const trades: Record<string, { pack: number; cross?: number }> = {
  medic: { pack: 0xe6e4da, cross: 0x1f8a4c },
  mechanic: { pack: 0xc9961c },
  demolitionist: { pack: 0xc8551a },
}
