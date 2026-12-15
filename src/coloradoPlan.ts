import { avenue, inAvenue } from './avenuePlan'
import type { Building, Point } from './world'

export const coloradoBlock = '698845'
export const isColorado = (id: string) => id === coloradoBlock || id === '488208' || id === '615189'

type Plate = [Point[], number | null, number]
const tall = 70.09,
  low = 50.77

// Fit in the Congress frame. The municipal outline runs from W Tenth
// around Colorado to W Ninth and back north along the alley.
export function coloradoPlates(b: Building): Plate[] {
  const p = b.p
  // Fixed tops are the local terrain at the ring centre plus City heights.
  // 615189 is lower than the general export's 1.8 m minimum.
  if (b.id === '615189') return [[p, null, 28.8]]
  if (b.id === '488208') return [[p, null, 31.03]]
  if (b.id !== coloradoBlock) return []
  function divide(i: number, j: number, end: number): Point {
    const a = p[i],
      d = p[j],
      v = inAvenue(...a)[1]
    const t = (end - v) / (inAvenue(...d)[1] - v)
    return [a[0] + t * (d[0] - a[0]), a[1] + t * (d[1] - a[1])]
  }
  const west = divide(7, 8, 392.98),
    east = divide(10, 9, 393.4)
  const plates: Plate[] = [
    [[...p.slice(0, 8), west, east, ...p.slice(10)], null, tall],
    [[west, p[8], p[9], east], null, low],
  ]
  function raise(u: number, v: number, U: number, V: number, bottom: number, top: number) {
    plates.push([[avenue(u, v), avenue(u, V), avenue(U, V), avenue(U, v)], bottom, top])
  }
  // Broad raised shoulders at the two ends of the taller block.
  raise(-154.75, 370.2, -148.24, 381.98, tall, 74.35)
  raise(-113.04, 370.9, -106.76, 382.31, tall, 74.25)
  raise(-136.17, 421.2, -120.21, 439.02, low, 55.98)
  raise(-128.15, 398.2, -118.23, 406.54, low, 55.47)
  raise(-144.36, 405.42, -140.55, 412.81, low, 57.11)
  raise(-148.72, 424.1, -140.12, 435.24, low, 53.88)
  return plates
}
