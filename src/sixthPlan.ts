import { avenue } from './avenuePlan'
import { setbacks } from './roofPlan'

export const sixth = '569077'
export const sixthWall = setbacks[sixth][0].p!
export const townClock = avenue(-21.6, 767.2)
export const clockHeight = 3.17
export const clockFoot = {
  id: 'sixth-clock',
  h: 4.05,
  p: [
    avenue(-21.795, 767.005),
    avenue(-21.405, 767.005),
    avenue(-21.405, 767.395),
    avenue(-21.795, 767.395),
  ],
}
// Party wall breaks and doors in metres from the Congress frame origin.
// The higher front parapets are separate from the two roof heights per lot.
export const stores = [
  { no: 617, start: 709.55, end: 716.35, door: 715.21, top: 29.3, tint: 0xdbb58e },
  { no: 615, start: 716.35, end: 723.5, door: 719.92, top: 29.3, tint: 0xe3d9c1 },
  { no: 613, start: 723.5, end: 730, door: 728.59, top: 29.9, tint: 0xc4ab8b },
  { no: 611, start: 730, end: 737.43, door: 731.67, top: 29.1, tint: 0xaa6653 },
  { no: 609, start: 737.43, end: 745.06, door: 741.25, top: 29, tint: 0xd5b48e },
  { no: 607, start: 745.06, end: 751.67, door: 748.54, top: 28, tint: 0xece8db },
]

export const centerId = '466764'
function arcadePier(u: number, v: number, a: number, b: number) {
  return { id: 'sixth-portal', h: 12.6, p: [avenue(u, v), avenue(a, v), avenue(a, b), avenue(u, b)] }
}
export const entryWalls = [
  arcadePier(-55.5, 730.39, -53.54, 738.61),
  ...[730.39, 738.61].map((v) => arcadePier(-53.97, v - 0.41, -53.1, v + 0.41)),
]
