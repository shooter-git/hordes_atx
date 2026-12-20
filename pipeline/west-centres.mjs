// Emit each fitted travel axis, including the separate arms of W Seventh.
// Distances are chord chainages. Lane offsets use the display survey.
import { readFileSync } from 'node:fs'
import { City } from '../src/city'
import { clearRoads } from '../src/clearance'
import { paving } from '../src/pavedEdges'
import { profileStreets } from '../src/streetProfiles'

const raw = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(raw)
const display = profileStreets(clearRoads(raw), raw)
const ids = process.argv.includes('--rio')
  ? [51, 52, 147, 243, 273, 330, 353, 390, 419, 474, 482, 483, 802, 871, 962, 1213, 1214]
  : [41, 51, 109, 147, 238, 242, 352, 353, 473, 647, 734, 1213, 1214]
const paths = ids.map((id) => {
  const road = display.roads[id]
  const fit = paving(road)
  if (!fit || road.p.length !== 2) throw Error('Missing road profile ' + id)
  const [[x, z], [a, b]] = road.p
  const length = Math.hypot(a - x, b - z)
  // The northern end of San Antonio reaches the lower Seventh lane.
  // Downtown.road trims the final 4.8 m of the graph at the bank.
  const run = id === 330 ? length - 4.8 : length
  const steps = Math.ceil(run)
  const stations = Array.from({ length: steps + 1 }, (_, j) => {
    const t = (j / steps) * (run / length)
    const offset = fit.offset(t * length, 0)
    const px = x + t * (a - x) + (offset * (b - z)) / length
    const pz = z + t * (b - z) - (offset * (a - x)) / length
    const y = city.ground(px, pz)
    if (![px, pz, y].every(Number.isFinite)) throw Error('Invalid station ' + id)
    return [px, pz, y]
  })
  return { id, name: road.name, stations }
})
process.stdout.write(JSON.stringify(paths))
