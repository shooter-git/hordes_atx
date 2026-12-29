import {middleSites,middleDocks} from '../src/middleWalk.ts'
import {civicCanopy} from '../src/guadalupeEastPlan.ts'
import { sideSites,sideCanopy,upperDocks } from '../src/sideWalk.ts'
import { gatewayCanopy, gatewaySites, gatewayDocks } from '../src/gatewayWalk.ts'
import { secondSites, secondCanopy } from '../src/secondWalk.ts'
import { thirdSites } from '../src/thirdWalk.ts'
import { fourthSites } from '../src/fourthWalk.ts'
// node --import tsx pipeline/furniture.mjs [--check] [--turn]
// Reduce the dated extracts to anonymous public fixtures at their mapped points.
// With --turn the seats and stands stay where they are and only face anew, but for
// those of the Great Walk, which are set against its kerbs.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { fifthSites, coloradoTree } from '../src/fifthWalk.ts'
import { City, within } from '../src/city.ts'
import { clearRoads, inLane } from '../src/clearance.ts'
import { profileStreets } from '../src/streetProfiles.ts'
import { streetTrees } from '../src/trees.ts'
import { registerPedestrians } from '../src/junction.ts'
import { signsFor } from '../src/streetSigns.ts'
import { riverDisplay } from '../src/riverSurface.ts'
import { firstDisplay } from '../src/firstStreet.ts'
import { latticeClearance } from '../src/lattice.ts'
import { libraryTrees } from '../src/libraryPlan.ts'
import { campusTrees } from '../src/hallsPlan.ts'
import { chapelOaks } from '../src/chapelPlan.ts'
import { cornerTrees } from '../src/churchPlan.ts'
import { avenue, inAvenue } from '../src/avenuePlan.ts'
import { isDrive } from '../src/southCongress.ts'
import { seatLine } from '../src/greatWalk.ts'

const sources = JSON.parse(readFileSync('pipeline/sources.json')).files
const raw = JSON.parse(readFileSync('public/data/world.json'))
const city = new City(raw)
city.addAccess()
const world = riverDisplay(firstDisplay(profileStreets(clearRoads(raw), raw)))
const paths = [...world.sidewalks, ...world.roads.filter((r) => r.foot)]
const deck = {
  roads: world.roads.filter((r) => r.bridge != null).map((r) => ({ ...r, foot: false, w: r.w + 4 })),
}
const walks = { roads: paths.map((r) => ({ ...r, foot: false })) }
const route = { roads: paths.map((r) => ({ ...r, foot: false, w: 0.46 })) }
// The game draws the walks of the Capitol, the campus and the parks apart from
// the street network. A seat looks at the drawn walk it stands by, or else at the
// nearest one mapped.
const drawn = [...paths, ...JSON.parse(readFileSync('src/data/gardens.json')).paths]
const lines = [...drawn, ...world.roads.filter((r) => !r.foot)]
const fixed = new Set([
  3218108790, 3218108789, 3218108788, 11601239003, 11724873095,
  // Omit a post in the Seventh parking entrance (City 603171) and
  // a tree intersecting Trinity driveway 584742 at the east return.
  13036454272, 14403785988,
])
const nodes = new Map(),
  spots = new Map(),
  ways = new Map()
const plan = ({ lat, lon }) => [
  Math.round((lon + 97.74) * 962000) / 10,
  Math.round((30.2747 - lat) * 1109800) / 10,
]
for (const name of ['train', 'west-sixth', 'east-sixth', 'towers', 'north']) {
  const data = readFileSync('raw/' + name + '.json')
  assert.equal(createHash('sha256').update(data).digest('hex'), sources[name + '.json'].sha256)
  for (const item of JSON.parse(data).elements) {
    if (item.type === 'node') spots.set(item.id, plan(item))
    if (item.type === 'way' && (ways.get(item.id)?.version ?? 0) < item.version) ways.set(item.id, item)
    if (item.type !== 'node' || !item.tags || fixed.has(item.id)) continue
    if ((nodes.get(item.id)?.version ?? 0) < item.version) nodes.set(item.id, item)
  }
}
for (const { tags: t = {}, nodes: ids } of ways.values()) {
  if (!['footway', 'path', 'pedestrian', 'cycleway', 'steps'].includes(t.highway)) continue
  if (t.footway === 'crossing' || t.area === 'yes' || t.indoor === 'yes' || t.tunnel || (t.level && t.level !== '0') || t.layer < 0) continue
  const p = ids.map((id) => spots.get(id)).filter(Boolean)
  if (p.length > 1) lines.push({ p })
}
function nearest(lines, x, z) {
  let best = { d: Infinity, angle: 0 }
  for (const r of lines)
    for (let j = 1; j < r.p.length; j++) {
      const [a, b] = r.p[j - 1],
        u = r.p[j][0] - a,
        v = r.p[j][1] - b
      if (!u && !v) continue
      const f = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v)))
      const d = Math.hypot(x - a - f * u, z - b - f * v)
      if (d < best.d) best = { d, angle: Math.atan2(v, u) + (u * (z - b) > v * (x - a) ? 0 : Math.PI) }
    }
  return best
}
// Four seats stand in a row along the plaza on Fifth. A walk crosses beside the
// second, which looks the same way as the others.
const row = new Map([['-759.2,745.4', [-763.5, 758.3]]])
function facing(x, z, t) {
  if (/^\d{1,3}$/.test(t.direction)) return (+t.direction * Math.PI) / 180
  ;[x, z] = row.get(x + ',' + z) ?? [x, z]
  if (besideGreatWalk(x, z)) return nearest(great, x, z).angle
  const by = nearest(drawn, x, z)
  return (by.d < 3 ? by : nearest(lines, x, z)).angle
}
// The seats of the Great Walk were mapped by hand, up to 1.2 m out across it. The
// City's aerial of 2023 shows the fourth pair with both backs to the kerbs, one
// straight across from the other and 83.3 m from the drive. Set every pair so.
const great = drawn.filter((r) => r.id === 25795452)
function besideGreatWalk(x, z) {
  let best = { d: Infinity },
    along = 0
  for (const { p } of great)
    for (let j = 1; j < p.length; j++) {
      const [a, b] = p[j - 1],
        l = Math.hypot(p[j][0] - a, p[j][1] - b),
        u = (p[j][0] - a) / l,
        v = (p[j][1] - b) / l,
        f = Math.max(0, Math.min(l, (x - a) * u + (z - b) * v)),
        d = Math.hypot(x - a - f * u, z - b - f * v)
      if (d < best.d) best = { d, along: along + f, side: Math.sign((x - a) * v - (z - b) * u) }
      along += l
    }
  return best.d > 1 && best.d < 4 && best
}
function atKerb({ along, side }) {
  along = Math.round(along * 10) / 10
  for (const { p } of great)
    for (let j = 1; j < p.length; j++) {
      const [a, b] = p[j - 1],
        l = Math.hypot(p[j][0] - a, p[j][1] - b),
        u = (p[j][0] - a) / l,
        v = (p[j][1] - b) / l
      if (along <= l) return [a + along * u + side * seatLine * v, b + along * v - side * seatLine * u].map((n) => Math.round(n * 100) / 100)
      along -= l
    }
}
const file = 'src/data/furniture.json'
if (process.argv.includes('--turn')) {
  const kept = JSON.parse(readFileSync(file)),
    tags = new Map([...nodes.values()].map((n) => [plan(n).join(), n.tags]))
  const seats = kept.bench.flatMap((item) => {
    const by = besideGreatWalk(item[0], item[1])
    return by ? [{ item, by }] : []
  })
  assert.equal(seats.length, 12)
  for (const { item, by } of seats) {
    const pair = seats.filter((s) => Math.abs(s.by.along - by.along) < 2)
    assert.equal(pair.length, 2)
    const along = (pair[0].by.along + pair[1].by.along) / 2
    item.splice(0, 2, ...atKerb({ along: Math.abs(along - 84) < 2 ? 83.3 : along, side: by.side }))
  }
  for (const item of kept.bin) {
    const by = besideGreatWalk(item[0], item[1])
    if (by) item.splice(0, 2, ...atKerb(by))
  }
  for (const item of [...kept.bench, ...kept.rack]) {
    const at = item[0] + ',' + item[1]
    item[2] = Math.round(facing(item[0], item[1], tags.get(at) ?? {}) * 1000) / 1000
  }
  const data = JSON.stringify(kept) + '\n'
  if (process.argv.includes('--check')) assert.equal(readFileSync(file, 'utf8'), data)
  else writeFileSync(file, data)
  process.exit()
}
// Clearance radii include pole bases. Reserve real seats first, then bins,
// stands, pedestrian lamps and additional trees, in a deterministic order.
const buckets = new Map()
const bin = (x, z) => Math.floor(x / 8) * 4096 + Math.floor(z / 8)
function add([x, z], r) {
  const k = bin(x, z)
  if (!buckets.has(k)) buckets.set(k, [])
  buckets.get(k).push([x, z, r])
}
function reserved(x, z, r) {
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      if (
        buckets
          .get(bin(x, z) + i * 4096 + j)
          ?.some(([a, b, s]) => (x - a) ** 2 + (z - b) ** 2 < (r + s) ** 2)
      )
        return true
  return false
}
for (const tree of JSON.parse(readFileSync('src/data/lavacaTrees.json'))) add(tree, 1.1)
const extra = streetTrees(world, city)
const bulbs = []
registerPedestrians(world, extra, bulbs)
for (const p of [
  ...world.trees,
  ...campusTrees,
  ...libraryTrees,
  ...chapelOaks,
  ...cornerTrees,
  ...extra,
])
  add(p, 0.98)
for (const p of signsFor(world, city, [...extra, ...bulbs])) add(p, 0.31)
for (const p of bulbs) add(p, 0.37)
for (const a of city.access) add([a.door.x, a.door.z], 2.6)
for (const p of [
  [-47.3, 764.5],
  [-79.86, 775.78],
  [-78.54, 775.78],
  [-60.52, 253.54],
  [-62.75, 253.53],
  [-58.17, 251.42],
  [-46.98, 316.62],
  [-19.5, 262.7],
])
  add(avenue(...p), 1)
for (const [, u, v] of [...fifthSites, ...fourthSites, ...thirdSites, ...secondSites, ...gatewaySites,...sideSites,...middleSites])
  add(avenue(u, v), 1)
add(coloradoTree, 1.1)
for (const [u,v] of middleDocks.flat()) add(avenue(u,v),1.88)
for (const [u,v] of upperDocks.flat()) add(avenue(u-.62,v),1.23)
for (const [u,v] of gatewayDocks) add(avenue(u,v),1.8)
for (const [x, z] of [...secondCanopy,...gatewayCanopy,...sideCanopy,...civicCanopy]) add([x, z], 1.2)
const out = { bench: [], bin: [], rack: [], lamp: [], tree: [] }
const kinds = {
  bench: 'bench',
  waste_basket: 'bin',
  bicycle_parking: 'rack',
  street_lamp: 'lamp',
  tree: 'tree',
}
const candidates = Object.groupBy(
  [...nodes.values()],
  ({ tags: t }) => kinds[t.amenity || t.highway || t.natural]
)
for (const kind of Object.keys(out)) {
  for (const { lat, lon, tags: t } of candidates[kind]) {
    if (
      t.indoor === 'yes' ||
      ['no', 'private'].includes(t.access) ||
      t.location === 'underground' ||
      t.bridge === 'yes' ||
      (t.level && t.level !== '0')
    )
      continue
    if (kind === 'rack' && t.bicycle_parking && !['rack', 'stands'].includes(t.bicycle_parking)) continue
    if (kind === 'lamp' && t.support && t.support !== 'pole') continue
    const [x, z] = plan({ lat, lon })
    // The post office plaza at West Sixth has its own garden and stone seating.
    const [east, south] = inAvenue(x,z)
    if (east > -272 && east < -211 && south > 675 && south < 746) continue
    const r = { bench: 1.17, bin: 0.41, rack: 0.56, lamp: 0.45, tree: 1.92 }[kind]
    if (
      !within(x, z, raw.boundary) ||
      inLane(deck, x, z) ||
      latticeClearance(x, z, 5) ||
      reserved(x, z, r)
    )
      continue
    if (kind === 'lamp' && bulbs.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 81)) continue
    if (kind === 'tree' && inLane(walks, x, z)) continue
    // The west walk here already carries the eight City tree stations.
    if (kind === 'tree') {
      const [u, v] = inAvenue(x, z)
      if (u > -54 && u < -45 && v > 794 && v < 882) continue
    }
    // Leave the custom bridge approaches and seating in Wooldridge Square alone.
    if (x > -610 && x < -456 && z > 130 && z < 330) continue
    const h = city.ground(x, z)
    if (h < 0.22) continue
    const angle = kind === 'bench' || kind === 'rack' ? facing(x, z, t) : 0
    const margin = Math.min(1.12, r)
    const side = kind === 'bench' ? 0.36 : margin
    const c = Math.cos(angle),
      s = Math.sin(angle)
    if (
      [
        [0, 0],
        [-1, 0],
        [1, 0],
        [0, 1],
        [0, -1],
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ].some(([a, b]) => {
        const u = x + a * margin * c - b * side * s,
          v = z + a * margin * s + b * side * c
        return (
          city.bridge(u, v) !== undefined ||
          city.ground(u, v) < 0.12 ||
          city.wet(u, v) ||
          inLane(world, u, v) ||
          isDrive(u, v, 0.4) ||
          Math.abs(city.ground(u, v) - h) > (kind === 'bench' ? 0.08 : 0.14)
        )
      }) ||
      city.blocked(x, z, r)
    )
      continue
    const point = [x, z]
    // Reserve the reported fixture even when a mapped walking line runs
    // through it. Never substitute another tree at a disputed location.
    add(point, r)
    if (
      kind !== 'tree' &&
      ((x < -1450 && x > -1520 && z > 910 && z < 989) ||
        [-1, -0.5, 0, 0.5, 1].some((t) => inLane(route, x + c * margin * t, z + s * margin * t)))
    )
      continue
    if (kind === 'bench' || kind === 'rack') point.push(Math.round(angle * 1000) / 1000)
    if (kind === 'bench')
      point.push(
        { wood: 1, limestone: 2, stone: 3 }[t.material] ?? 0,
        t.backrest === 'no' ? 0 : 1,
        Math.min(4, Math.max(1, parseInt(t.seats) || 3))
      )
    out[kind].push(point)
  }
  console.log(kind, out[kind].length)
}
const data = JSON.stringify(out) + '\n'
if (process.argv.includes('--check')) assert.equal(readFileSync(file, 'utf8'), data)
else writeFileSync(file, data)
