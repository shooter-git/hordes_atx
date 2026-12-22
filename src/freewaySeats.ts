import { freewayDecks, freewayFloor, freewayKind, groundKinds } from './freeway'
import { freewayFits, freewaySpot } from './freewayWalk'

type Place = { x: number; y: number; z: number }

/**
 * Where something beside I-35 belongs. A new world files bodies on both levels
 * of a viaduct and keeps vehicles and finds on the streets beneath it; an old
 * save keeps each on the surface nearest the height it was saved at. Then a
 * place clear of walls, barriers and columns, as near as there is.
 */
export function seatFreeway(
  a: Place,
  i: number,
  kind: 'body' | 'vehicle' | 'find',
  r: number,
  fresh: boolean,
  open: (x: number, z: number) => boolean
): Place | undefined {
  const floor = freewayFloor(a.x, a.z),
    decks = freewayDecks(a.x, a.z)
  if (floor === undefined && !decks.length) return
  let y = decks[0]?.y ?? floor!
  if (fresh) {
    const top = decks[0]
    if (top && floor !== undefined && top.deck.freeway && freewayKind(a.x, a.z) !== groundKinds.wall) {
      const below = kind !== 'body' || (top.deck.level === 2 ? i % 3 !== 0 : i % 2 === 1)
      if (below) y = decks.find((d) => d !== top && !d.deck.freeway)?.y ?? floor
    }
  } else {
    for (const h of [...decks.map((d) => d.y), ...(floor === undefined ? [] : [floor])])
      if (Math.abs(h - a.y) < Math.abs(y - a.y)) y = h
  }
  const room = Math.min(r, 1.7)
  if (freewayFits(a.x, a.z, y, room) && open(a.x, a.z)) return { x: a.x, y, z: a.z }
  return freewaySpot(a.x, a.z, y, room, open) ?? { x: a.x, y, z: a.z }
}
