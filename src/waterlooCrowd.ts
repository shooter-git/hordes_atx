// Who came to the last show at Moody Amphitheater, and what lies in the park
// (src/waterlooPlan.ts): x, z and about the level of the floor there.
type Spot = [x: number, z: number, y: number]

/** On the stage, before it, on the lawn, in the court, on the plaza and the terrace, under the oaks, in the rooms, in the yard. Taken from the infected of the two districts beside it. */
export const crowd: Spot[] = [
  [358.4, 20.6, 19.8], [350.6, 33.6, 19.8], [363.6, 13.6, 19.8], [374.6, 24.4, 18.4], [383.4, 15.4, 18.7], [391, 33.4, 18.9], [381.6, 47.6, 18.8],
  [380.6, -6.6, 19.6], [346.2, 20.6, 23.3], [390.2, -21.6, 23.3], [350.8, 65.2, 23.3], [365.6, -3.4, 19.8], [373.2, 4.8, 19.8], [368.8, -35.4, 19.5],
]
export const districts = ['Waterloo', 'Capitol']

/** Finds with names of their own, so that no other's changes. */
export const finds: [id: string, name: string, ...Spot][] = [
  // Among the dressing tables, on the terrace over the promenade, where the path meets the tunnel's inlet.
  ['moody:rooms', 'Guitar', 361.8, -8.6, 19.8],
  ['moody:terrace', 'Scoped rifle', 395.6, -20.4, 23.3],
  ['moody:inlet', 'Pipe bomb', 432.6, 167, 17.2],
]
/** In the blind alley behind the racks of the yard. */
export const ammo: [id: string, ...Spot][] = [['moody:ammo-yard', 361.4, -34.6, 19.4]]
