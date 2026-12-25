// Who came to the last game at Memorial Stadium, and what lies there. Every
// place is one of the walking net's (src/stadiumRoute.ts): x, z and its floor.
type Spot = [x: number, z: number, y: number]

/** On the grass, in the lower rows, in the halls, on the upper decks. Taken from the infected of the two districts beside it. */
export const crowd: Spot[] = [
  [699.6, -1014.8, 30.3], [738, -963.6, 30.3], [712.4, -944.4, 30.3], [725.2, -1034, 30.3], [718.8, -989.2, 30.3], [689.4, -1037.1, 30.3],
  [667.1, -1008.7, 35.2], [674, -970, 33.3], [763.6, -1008.4, 33.8], [773.5, -960.7, 35.2], [718.8, -1078.8, 35.2], [744.4, -1078.8, 35.2], [699.6, -1078.8, 39.2],
  [654.8, -1072.4, 44.2], [686.8, -1104.4, 45.1], [738, -1110.8, 45.1], [789.2, -1072.4, 44.3], [814.8, -1002, 44.2], [814.8, -950.8, 44.2],
  [688.4, -919.6, 35.2], [616.4, -1002, 71.2], [616.4, -957.2, 72], [718.8, -1123.6, 62.9], [827.6, -1053.2, 62.9],
]
export const districts = ['UT South', 'Medical District']

/** Finds with names of their own, so that no other's changes. The best lie highest. */
export const finds: [id: string, name: string, ...Spot][] = [
  ['dkr:west', 'Scoped rifle', 610, -1027.6, 76.5],
  ['dkr:north', 'Fireworks', 725.2, -1117.2, 69],
  ['dkr:field', 'Baseball bat', 718.8, -989.2, 30.3],
  ['dkr:hall', 'Shotgun', 725.2, -1104.4, 45.1],
  ['dkr:south', 'Pipe bomb', 712.4, -906, 35.2],
]
export const ammo: [id: string, ...Spot][] = [
  ['dkr:ammo-field', 718.8, -931.6, 30.3],
  ['dkr:ammo-west', 642, -1085.2, 62.9],
]
/** The cart that carried the injured off, on the west sideline. */
export const cart = [['dkr:cart', 'Golf cart', 686.8, -1002, 0.09]]
