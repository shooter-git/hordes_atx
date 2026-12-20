import terrain from './data/rioGrade.json'
import { inAvenue } from './avenuePlan'
import { sample } from './seventhGrade'

// Blend beneath the existing split-level fit so the two carriageways
// retain their independent crown and crossfall down to the lower toe.
export function rioGrade(x: number, z: number, y: number) {
  if (x < -944 || x > -555 || z < 190 || z > 660) return y
  const [u, v] = inAvenue(x, z)
  return sample(terrain[1], u, v, sample(terrain[0], u, v, y, 10), 10)
}
