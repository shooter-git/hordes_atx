// Run node bench/west-surfaces.mjs [--dense] [--details] from a game checkout.
// Five lines at 20 cm intervals on each segment. Dense mode also sweeps
// the nominal profile at 20 cm intervals before curb offsets are applied.
// Exercise the same road batches and both terrain index buffers as the renderer,
// replacing image decoding so this geometry audit can run without a canvas.
import { readFileSync } from 'node:fs'
import { createServer } from 'vite'
import { MeshBVH } from 'three-mesh-bvh'
import * as T from 'three'
T.TextureLoader.prototype.loadAsync = async () => new T.Texture()
T.TextureLoader.prototype.load = () => new T.Texture()
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
})
const load = (name) => server.ssrLoadModule('/src/' + name + '.ts')
const { Downtown } = await load('downtown')
const { Simulation } = await load('sim')
const { bremondGrounds } = await load('bremondGrounds')
const { isBremond } = await load('bremondPlan')
const { Batch } = await load('mesh')
const { inAvenue } = await load('avenuePlan')
const { inLane } = await load('clearance')
const { paving } = await load('pavedEdges')
const { middlePaving } = await load('middlePaving')
const { curbLine } = await load('curbs')
await server.close()
globalThis.document = { baseURI: 'http://localhost/' }
const raw = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new Simulation(raw, ['west'], 'runner')
const dt = new Downtown(city)
const ids = [734, 109, 238, 647, 353, 1213, 1214, 51, 147, 41, 352, 242, 473]
const spans = []
const roads = new Batch(),
  curbs = new Batch(),
  extra = new Batch()
const inside = (x, z, pad = 0) => {
  const [u, v] = inAvenue(x, z)
  return u >= -604 - pad && u <= -385 + pad && v >= 452 - pad && v <= 676 + pad
}
for (const road of dt.world.roads) {
  if (!road.p.some(([x, z]) => inside(x, z, 35)) || road.foot) continue
  spans.push([
    roads.pos.length / 3,
    raw.roads.findIndex(
      (q) =>
        q.name === road.name &&
        String(q.p[0]) === String(road.p[0]) &&
        String(q.p.at(-1)) === String(road.p.at(-1))
    ),
  ])
  dt.road(road, roads, extra, extra, true)
  curbLine(curbs, road, dt.world, dt.ground)
}
const walk = new Batch(),
  parking = new Batch()
middlePaving(raw.buildings, walk, parking, dt.ground)
const fine = [],
  coarse = []
for (const mesh of dt.land.children) {
  const g = mesh.geometry
  g.computeBoundingBox()
  if (
    !g.boundingBox.intersectsBox(
      new T.Box3(new T.Vector3(-805, -100, 220), new T.Vector3(-470, 100, 550))
    )
  )
    continue
  fine.push(new MeshBVH(g.clone()))
  coarse.push(new MeshBVH(g.clone().setIndex(mesh.userData.coarse.clone())))
}
// Rocks on the divided section and the plantings along the frontages
// use different meshes at distance. Sweep both against the asphalt.
const frontages = dt.world.buildings.filter((b) => isBremond(b.id))
const landscaping = [true, false].map((near) => {
  const g = new Batch()
  for (const b of frontages) bremondGrounds(b.id, g, dt.ground, near)
  return new MeshBVH(g.geo())
})
const street = [new MeshBVH(roads.geo())],
  sidewalk = [curbs, walk, parking].map((g) => new MeshBVH(g.geo()))
const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0))
function top(trees) {
  let h = -Infinity
  for (const tree of trees) {
    const hit = tree.raycastFirst(ray, T.FrontSide)
    if (hit) h = Math.max(h, hit.point.y)
  }
  return h
}
const report = {}
const details = process.argv.includes('--details') ? [] : undefined
const dense = process.argv.includes('--dense')
let peakDeviation = 0,
  peakStep = 0
function issue(name, id, x, z, distance) {
  details?.push([name, id, ...inAvenue(x, z), distance])
  const label = name + ' ' + id
  const row = report[label] ?? (report[label] = { count: 0, max: 0 })
  row.count++
  if (!row.where || Math.abs(distance) > Math.abs(row.max)) {
    row.where = inAvenue(x, z).map((n) => +n.toFixed(2))
    row.max = distance
    if (name === 'grade') {
      const face = street[0].raycastFirst(ray, T.FrontSide).face
      row.from = spans.findLast(([a]) => a <= face.a)[1]
      row.vertices = [face.a, face.b, face.c].map((i) => [
        ...inAvenue(roads.pos[3 * i], roads.pos[3 * i + 2]),
        roads.pos[3 * i + 1],
      ])
      row.player = city.ground(x, z)
      row.drawn = dt.ground(x, z)
    }
  }
}
let trees = 0,
  samples = 0
for (const cell of dt.cells.values())
  for (const [x, z] of cell.trees) {
    if (!inside(x, z)) continue
    trees++
    if (city.blocked(x, z, 0.24)) issue('tree wall', 'site', x, z, 0)
    if (inLane(dt.world, x, z)) issue('tree road', 'site', x, z, 0)
  }
for (const id of ids) {
  // River display prep removes a distant road and changes array indices.
  const src = raw.roads[id]
  const r = dt.world.roads.find(
      (road) =>
        road.name === src.name &&
        road.p[0].every((x, i) => x === src.p[0][i]) &&
        road.p.at(-1).every((x, i) => x === src.p.at(-1)[i])
    ),
    fit = paving(r)
  if (!fit) throw Error('Missing fitted road ' + id)
  for (let i = 1; i < r.p.length; i++) {
    const [[x, z], [a, b]] = r.p.slice(i - 1),
      length = Math.hypot(a - x, b - z),
      steps = Math.ceil(length / 0.2)
    const half = r.w / 2
    const strips = [-half + 0.42, -1.4, 0, 1.4, half - 0.42]
    if (dense) for (let k = -half + 0.22; k <= half - 0.21; k += 0.2) strips.push(k)
    for (const d of strips) {
      let prev
      for (let j = 0; j <= steps; j++) {
        const t = j / steps,
          offset = fit.offset(length * t, d)
        const px = x + (a - x) * t + (offset * (b - z)) / length,
          pz = z + (b - z) * t - (offset * (a - x)) / length
        const y = city.ground(px, pz)
        const lane = Math.abs(d) <= 1.4
        if (lane) {
          if (city.blocked(px, pz, 1.12) || city.wet(px, pz)) issue('blocked', id, px, pz, 0)
          const contact = city.snag(px, pz, 1.12, y)
          if (contact > 0) issue('contact', id, px, pz, contact)
          if (prev != null) peakStep = Math.max(peakStep, Math.abs(y - prev))
          if (prev != null && Math.abs(y - prev) > 0.065) issue('step', id, px, pz, y - prev)
          prev = y
        }
        samples++
        ray.origin.set(px, 100, pz)
        const road = top(street)
        if (!Number.isFinite(road)) {
          issue('gap', id, px, pz, 0)
          continue
        }
        // The asphalt batch sits 73 mm above the ground at each vertex.
        // Compare the triangle interior with the actual collision elevation.
        peakDeviation = Math.max(peakDeviation, Math.abs(road - y - 0.073))
        if (Math.abs(road - y - 0.073) > 0.065) issue('grade', id, px, pz, road - y - 0.073)
        const near = top(fine),
          far = top(coarse),
          pavement = top(sidewalk)
        if (!Number.isFinite(y + near + far)) throw Error('Missing height at ' + [id, px, pz])
        const features = top(landscaping)
        if (features >= road) issue('landscaping', id, px, pz, features - road)
        if (near >= road) issue('fine soil', id, px, pz, near - road)
        if (far >= road) issue('coarse soil', id, px, pz, far - road)
        if (pavement > road + 0.01) issue('curb', id, px, pz, pavement - road)
      }
    }
  }
}
console.log(
  JSON.stringify({ trees, samples, peakDeviation, peakStep, report, details }, (_, v) =>
    typeof v === 'number' ? +v.toFixed(4) : v
  )
)

if (!trees || !samples || Object.keys(report).length) process.exitCode = 1
