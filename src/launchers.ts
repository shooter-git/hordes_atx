import type { Pos } from './sim'

// The two shoulder tubes: a light one that is thrown away after its one rocket,
// and an old steel one loaded again from the back. Their figures are with the
// other weapons in src/data/gear.json. What is only theirs is here: where they
// lie, and what comes out of the back as the rocket leaves the front.
export const rocketLauncher = 'Rocket launcher'
export const bazooka = 'Bazooka'
export const launcher = (name: string) => name === rocketLauncher || name === bazooka

// Where they lie in every run: id, name, x, z and the building, if it is in one.
// Soldiers would have stood outside the Army's headquarters on West Seventh and
// at the Capitol's west checkpoint. The old one is in the state history museum.
export const launcherSites: [id: string, name: string, x: number, z: number, inside: string][] = [
  ['arms:launcher-west', rocketLauncher, -408, 567.5, ''],
  ['arms:launcher-capitol', rocketLauncher, -100.4, -185.2, ''],
  ['arms:bazooka', bazooka, 88.5, -620.6, '529634'],
]

// Metres and points of health. The gas leaves the back in a cone, half this
// angle to each side, and dies away with distance. A wall close behind throws it
// back at whoever fired, and in a room it has nowhere to go at all.
export const backBlast = {
  half: Math.PI / 6,
  reach: 7,
  infected: 120,
  friend: 45,
  wall: 2.5,
  thrown: 35,
  room: 20,
  most: 40,
}
// So long after the shot the tube stays on the shoulder and the eye on its sights,
// to see the rocket strike. Only then is it taken down. Seconds.
export const stays = 0.46
// What the rocket itself does to a player at the middle of its burst.
export const burst = 60
// Fired indoors it comes out into the street through the door, and is heard
// this share as far.
export const muffled = 0.6
// How far off people hear one fired, or striking: a thump over the roofs. Metres.
export const audible = 700

/** How much of the back blast reaches somebody `height` tall standing at `a`: 1 at the tube's end, 0 out of it. `back` is the way it goes, one metre long. */
export function inBackBlast(from: Pos, back: Pos, a: Pos, height: number, girth = 0.35) {
  const x = a.x - from.x,
    z = a.z - from.z,
    flat = back.x * back.x + back.z * back.z
  // Pointed at one's own feet it goes straight up, over everybody.
  if (flat < 0.01) return 0
  // The part of the body nearest the middle of the cone.
  const middle = from.y + (back.y * (x * back.x + z * back.z)) / flat,
    y = Math.min(a.y + height, Math.max(a.y, middle)) - from.y
  const along = x * back.x + y * back.y + z * back.z,
    aside = Math.hypot(x - along * back.x, y - along * back.y, z - along * back.z)
  if (along <= 0 || along >= backBlast.reach || aside > along * Math.tan(backBlast.half) + girth) return 0
  return 1 - along / backBlast.reach
}
/** What it does to whoever fired it: `wall` is how far behind them the nearest wall or vehicle is. */
export function kickback(wall: number, room: boolean) {
  const back = wall < backBlast.wall ? backBlast.thrown * (1 - (0.6 * wall) / backBlast.wall) : 0
  return Math.min(backBlast.most, back + (room ? backBlast.room : 0))
}
