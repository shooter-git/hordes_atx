// How far the streets of src/data/creekStreets.json stand over the creeks, and
// where above the ground beside them, with the beds of src/creekBeds.ts dug.
// Run it after either changes:
//   npx tsx bench/creek-clear.ts        writes the two numbers back
import { readFileSync, writeFileSync } from 'node:fs'
import { City } from '../src/city'
import { creekStreets } from '../src/creekStreets'
import type { World } from '../src/world'

const city = new City(JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World)
city.bridge = () => undefined
const file = 'src/data/creekStreets.json',
  rows = JSON.parse(readFileSync(file, 'utf8')) as { clear: number; walls: (number[] | null)[] }[]
const tenth = (v: number) => Math.round(v * 10) / 10
creekStreets.forEach((c, i) => {
  if (!c.bridged || c.row.piers) return
  const middle = (c.start(0) + c.stop(0)) / 2
  let under = Infinity
  for (let s = c.start(0) + 1.5; s <= c.stop(0) - 1.5; s += 0.5)
    under = Math.min(under, city.ground(...c.at(s, 0)))
  const clear = tenth(c.height(middle, 0) - under)
  const walls = [c.left, c.right].map((edge, side) => {
    const high: number[] = []
    for (let s = c.from; s <= c.to; s += 1)
      if (
        c.height(s, side ? edge - 1 : edge + 1) - city.ground(...c.at(s, edge + (side ? 0.5 : -0.5))) >
        0.8
      )
        high.push(s)
    return high.length ? [tenth(high[0] - 2), tenth(high.at(-1)! + 2)] : null
  })
  console.log(
    c.name.padEnd(28),
    'clear',
    rows[i].clear,
    '->',
    clear,
    ' walls',
    JSON.stringify(rows[i].walls),
    '->',
    JSON.stringify(walls)
  )
  rows[i].clear = clear
  rows[i].walls = walls
})
if (!process.argv.includes('--look')) writeFileSync(file, JSON.stringify(rows))
