import { civicCanopy } from "../src/guadalupeEastPlan.ts"
import { lavacaCanopy } from '../src/lavacaEastPlan.ts'
import { mappedCrowns } from '../src/mappedCrowns.ts'
import { gatewayCanopy } from '../src/gatewayWalk.ts'
import { secondCanopy } from '../src/secondWalk.ts'
import { sideCanopy } from '../src/sideWalk.ts'
import { oldGatewayTree, retiredTree } from '../src/avenuePlan.ts'
import {coloradoTree} from '../src/fifthWalk.ts'
import { northRoof, westGreenhouse, westYardPlates } from '../src/westYardPlan.ts'
import { northPlan } from '../src/northPlan.ts'
import { ninthPlates, ninthWest } from '../src/ninthWest.ts'
import { offices, bakery, tenthPlates } from '../src/tenthPlan.ts'
// Use the same party walls, surveyed roof levels and tree offsets as the
// street model. The light and reflection generators sample these in Python.
import { readFileSync } from 'node:fs'
import {
  artsBlock,
  sampson,
  avenue,
  westLots,
  westWall,
  podium,
  towerDepth,
  treeByShop,
  eave,
  canopy,
  sampsonSlope,
  inAvenue,
} from '../src/avenuePlan.ts'
import { groundLots, onFront, seventhShade } from '../src/theatrePlan.ts'
import { City } from '../src/city.ts'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const building = (id) => world.buildings.find((b) => b.id === id)
const city = new City(world)
const street = building(artsBlock).p
const surfaces = { [artsBlock]: [], [sampson]: [], 651841: [] }
const local = (ring) => ring.map(([u, v]) => avenue(u, v))
const box = (x, y, u, v) =>
  local([
    [x, y],
    [x, v],
    [u, v],
    [u, y],
  ])
const west = surfaces[artsBlock]
for (const { front, rear, lower, top, back } of westLots(street)) {
  west.push([local(front), null, top])
  if (rear.length) west.push([local(rear), null, back])
  if (lower.length) west.push([local(lower), null, 30])
}
west.push(
  [box(-96.41, 649.12, -52.72, 663.56), 40.99, canopy],
  [box(-53.45, 650.6, -51.39, 664.45), 25.28, eave],
  [box(-62.59, 662.72, -53.45, 664.45), 25.28, eave],
  [box(-100.7, 650.3, -97.5, 653.2), 38.4, 42.9]
)
const sam = building(sampson).p,
  [[u], [v]] = [inAvenue(...sam[0]), inAvenue(...sam[2])]
surfaces[sampson].push(
  [sam, null, sampsonSlope((u + v) / 2)],
  [box(-69.2, 694.31, -66.3, 696.71), 36.64, 39.13]
)
const lots = groundLots(building('651841').p)
const [p] = lots
const width = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1])
const floor = (city.ground(...p[0]) + city.ground(...p[1])) / 2
surfaces[651841].push(
  [p, null, floor + podium],
  [
    [onFront(p, 0, -towerDepth), onFront(p, width, -towerDepth), p[2], p[3]],
    floor + podium,
    floor + 105.461,
  ]
)
for (let i = 1; i < 5; i++) {
  const [a, b] = lots[i],
    base = (city.ground(...a) + city.ground(...b)) / 2
  surfaces[651841].push([lots[i], null, [0, base + 12.2, base + 19.2024, 30.22, 30.34][i]])
}
const south = lots[4]
const shade = seventhShade(south)
surfaces[651841].push([shade.p,shade.underside,shade.h])
const bounds = (a, b, d, e) => [
  onFront(south, a, -d),
  onFront(south, b, -d),
  onFront(south, b, -e),
  onFront(south, a, -e),
]
surfaces[651841].push(
  [bounds(13.92, 29.76, 0.29, 47.68), 30.34, 71.87],
  [bounds(14.23, 25.75, 27.88, 42.6), 71.87, 77.08]
)
for(const b of world.buildings) {
  const fitted = northPlan(b.id)
  if(fitted) surfaces[b.id] = fitted(b)
}
// The supplemental greenhouse shares a reflection probe with this survey row.
surfaces[northRoof].push(...westYardPlates(westGreenhouse))
surfaces[ninthWest] = ninthPlates(building(ninthWest))
for (const id of [offices, bakery]) surfaces[id] = tenthPlates(building(id))
const trees = world.trees.flatMap((p) => (treeByShop(p) === p ? [] : [[p, treeByShop(p)]]))
const fit=mappedCrowns(world.trees)
const crowns=[...world.trees.filter(p=>!retiredTree(p)&&!oldGatewayTree(p)).map(fit),...civicCanopy,...lavacaCanopy,...gatewayCanopy,...sideCanopy,...secondCanopy]
process.stdout.write(JSON.stringify({ surfaces, trees, crowns, coloradoTree, west: westWall(street) }))
