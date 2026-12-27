// node --import tsx pipeline/bike_racks.mjs [--check]
// The City of Austin's bicycle racks (its public layer Bike_Parking_VL) on the
// game's sidewalks: src/data/bikeRacks.json, rows of x, z and angle, one per
// stand. The download carries staff addresses, so it stays in raw/.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { City, within } from '../src/city.ts'
import { clearRoads, inLane } from '../src/clearance.ts'
import { profileStreets } from '../src/streetProfiles.ts'
import { measuredStreets, measureStreets } from '../src/streetWidths.ts'
import { streetTrees } from '../src/trees.ts'
import { registerPedestrians } from '../src/junction.ts'
import { signsFor } from '../src/streetSigns.ts'
import { riverDisplay } from '../src/riverSurface.ts'
import { firstDisplay } from '../src/firstStreet.ts'
import { latticeClearance } from '../src/lattice.ts'
import { isDrive } from '../src/southCongress.ts'
import { placeFurniture } from '../src/furniture.ts'
import { moonPosts } from '../src/moonTowers.ts'
import { standing } from '../src/woods.ts'
import { inBay } from '../src/avenueBays.ts'
import { inAvenue } from '../src/avenuePlan.ts'

const raw = JSON.parse(readFileSync('public/data/world.json'))
const city = new City(raw)
city.addAccess()
measureStreets(raw)
const world = riverDisplay(firstDisplay(measuredStreets(profileStreets(clearRoads(raw), raw), raw)))
const streets = world.roads.filter((r) => !r.foot && r.bridge == null)
const paths = [...world.sidewalks, ...world.roads.filter((r) => r.foot)]
const route = { roads: paths.map((r) => ({ ...r, foot: false, w: 0.46 })) }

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
// What stands there already keeps its place.
const extra = streetTrees(world, city),
  bulbs = []
registerPedestrians(world, extra, bulbs)
const sink = { fixtures: [], trees: [] }
placeFurniture(world, () => sink)
// The street trees seen from the air come after the racks in the game, and
// must find their places free.
for (const p of [...world.trees, ...extra, ...sink.trees, ...standing]) add(p, 0.8)
for (const p of signsFor(world, city, [...extra, ...bulbs])) add(p, 0.31)
for (const p of bulbs) add(p, 0.37)
for (const { x, z, r } of moonPosts()) add([x, z], r + 1)
for (const a of city.access) add([a.door.x, a.door.z], 2.6)
const racks = new Set(JSON.parse(readFileSync('src/data/bikeRacks.json')).map(([x, z]) => x + ',' + z))
const older = []
for (const { kind, row } of sink.fixtures) {
  if (kind === 'rack' && racks.has(row[0] + ',' + row[1])) continue
  add(row, { bench: 1.2, shelter: 2.6, stop: 0.6, rack: 0.6 }[kind] ?? 0.45)
  if (kind === 'rack') older.push(row)
}

/** The nearest street: how far x, z is past its kerb, the way along it and the way out. */
function kerb(x, z) {
  let best = { gap: Infinity }
  for (const r of streets)
    for (let j = 1; j < r.p.length; j++) {
      const [a, b] = r.p[j - 1],
        u = r.p[j][0] - a,
        v = r.p[j][1] - b,
        l = Math.hypot(u, v)
      if (!l || Math.min(Math.abs(x - a), Math.abs(x - r.p[j][0])) > l + 40) continue
      const f = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (l * l)))
      const d = Math.hypot(x - a - f * u, z - b - f * v),
        side = u * (z - b) > v * (x - a) ? 1 : -1
      if (d - r.w / 2 < best.gap)
        best = { gap: d - r.w / 2, u: u / l, v: v / l, out: [(-v / l) * side, (u / l) * side] }
    }
  return best
}
const clear = (x, z, angle) => {
  const h = city.ground(x, z),
    c = Math.cos(angle),
    s = Math.sin(angle)
  if (
    h < 0.22 ||
    !within(x, z, raw.boundary) ||
    latticeClearance(x, z, 5) ||
    reserved(x, z, 0.4) ||
    city.blocked(x, z, 0.5)
  )
    return false
  if (city.bridge(x, z) !== undefined) return false
  for (const a of [-0.45, 0, 0.45])
    for (const b of [-0.3, 0, 0.3]) {
      const X = x + a * c - b * s,
        Z = z + a * s + b * c
      if (
        inLane(world, X, Z) ||
        inBay(...inAvenue(X, Z), 0.2) ||
        city.wet(X, Z) ||
        isDrive(X, Z, 0.4) ||
        Math.abs(city.ground(X, Z) - h) > 0.14
      )
        return false
    }
  // Leave the middle of the walk to people.
  return ![-0.4, 0, 0.4].some((t) => inLane(route, x + c * t, z + s * t))
}
const out = [],
  count = { points: 0, stands: 0, moved: 0, dropped: 0, counted: 0 }
const list = JSON.parse(readFileSync('raw/real-austin/city/Bike_Parking_VL.json'))
  .Bike_Racks.features.filter(
    (f) =>
      f.geometry &&
      !['Inactive', 'Removed'].includes(f.properties.STATUS) &&
      !['Micromobility Station'].includes(f.properties.TYPE) &&
      f.properties.ROW_LOCATION !== 'On-Street'
  )
  .map((f) => [...f.geometry.coordinates, f.properties.NUMBER_OF_ASSETS || 1])
  .sort((a, b) => a[0] - b[0] || a[1] - b[1])
const places = list.map(([lon, lat, n]) => [(lon + 97.74) * 96200, (30.2747 - lat) * 110980, n])
// A stand the game has already is one of the City's when it lies this near to
// its place: both maps put them a few metres off.
const same = 8
const had = places.map(() => 0)
for (const [x, z] of older) {
  let nearest = -1,
    best = same
  for (const [i, [a, b]] of places.entries()) {
    const d = Math.hypot(a - x, b - z)
    if (d < best) [nearest, best] = [i, d]
  }
  if (nearest >= 0) had[nearest]++
}
for (const [i, [x, z, n]] of places.entries()) {
  if (!within(x, z, raw.boundary)) continue
  const k = kerb(x, z)
  if (k.gap > 25) continue
  count.points++
  // The City's points lie on or near the kerb line. Set the stands 0.8 m
  // behind the game's kerb. Some streets are drawn wider than they are, but
  // past 5.5 m the side of the street would be a guess.
  const push = Math.max(0, 0.8 - k.gap)
  const angle = Math.atan2(k.v, k.u)
  const wanted = Math.max(0, Math.min(n, 6) - had[i])
  if (!wanted) {
    count.counted++
    continue
  }
  let left = wanted
  if (push <= 5.5)
    for (const back of [0, 0.35, 0.7, 1.1])
      for (let i = 0; i < 15 && left; i++) {
        const along = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 1.3,
          X = Math.round((x + k.out[0] * (push + back) + k.u * along) * 10) / 10,
          Z = Math.round((z + k.out[1] * (push + back) + k.v * along) * 10) / 10
        if (!clear(X, Z, angle)) continue
        out.push([X, Z, Math.round(angle * 100) / 100])
        add([X, Z], 0.5)
        left--
      }
  if (left === wanted) count.dropped++
  else if (push > 0.1) count.moved++
}
count.stands = out.length
out.sort((a, b) => a[0] - b[0] || a[1] - b[1])
console.log(count)
const file = 'src/data/bikeRacks.json',
  data = JSON.stringify(out) + '\n'
if (process.argv.includes('--check')) assert.equal(readFileSync(file, 'utf8'), data)
else writeFileSync(file, data)
