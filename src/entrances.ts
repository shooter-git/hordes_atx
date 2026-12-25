import { austonian } from './secondWestPlan'
import { frostId } from './fourthEastPlan'
import { countyGarage } from './garagePlan'
import { civicBlock } from './civicGrade'
import { cornerId as sixthCorner } from './eastSixthPlan'
import { plant } from './roofPlan'
import measured from './data/entrances.json'

/** An entrance hung on a building: where its threshold meets the wall, and the
 * way it faces. */
export type Front = { x: number; y: number; z: number; yaw: number }

const own = [austonian, frostId, '466199', sixthCorner, countyGarage, civicBlock, plant]
/** Whether a building is entered by the plain doors the game hangs on its wall.
 * The others have glass entrances or a portico of their own. */
export const plainDoor = (room: { id: string; name: string }) => !own.includes(room.id) && room.name !== 'capitol'

/** Where a player stands to use the doors: the first of these distances before
 * them that is free. */
export const strides = [1.4, 1.8, 2.2, 2.7]

/** Where the doors of a building hang: its place on the drawn wall and the way it
 * faces. The outline of a building and its walls as drawn differ, and awnings,
 * porches and trees stand before many of them, so `src/data/entrances.json` has a
 * measured spot for each: x, z and the heading in degrees. A building without one
 * has its doors in the middle of the wall given, on the outline. */
export function hang(id: string, wall: { x: number; z: number; yaw: number }) {
  const spot = (measured as Record<string, number[] | undefined>)[id]
  return spot ? { x: spot[0], z: spot[1], yaw: (spot[2] * Math.PI) / 180 } : wall
}
