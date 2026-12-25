// The ground that the game has under the skate park and Myers Stadium, before
// pipeline/sports.py shapes it.
//
//   npx tsx bench/sports-ground.ts [out]    writes .cache/sports-ground.json
import { readFileSync, writeFileSync } from 'node:fs'
import { City } from '../src/city'
import { bedCut, pitch } from '../src/creekBeds'

const city = new City(JSON.parse(readFileSync('public/data/world.json', 'utf8')))
// Corner and size in squares of 10 m.
const areas = { skate: [-960, -300, 12, 9], myers: [850, -1000, 25, 24] }
const out: Record<string, unknown> = {}
for (const [name, [x, z, wide, deep]] of Object.entries(areas)) {
  const ground: number[] = []
  for (let j = 0; j <= deep * 4; j++)
    for (let i = 0; i <= wide * 4; i++) {
      const [a, b] = [x + i * pitch, z + j * pitch]
      ground.push(Math.round((city.ground(a, b) - bedCut(a, b)) * 1000) / 1000)
    }
  out[name] = { x, z, wide, deep, ground }
}
writeFileSync(process.argv[2] ?? '.cache/sports-ground.json', JSON.stringify(out))
