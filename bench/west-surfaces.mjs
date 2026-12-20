// Run node bench/west-surfaces.mjs [--rio|--eleventh|--earle|--nueces] [--dense] [--details] from a game checkout.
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
const eleventh = process.argv.includes('--eleventh')
const nueces = process.argv.includes('--nueces')
const earle = process.argv.includes('--earle')
const rio = process.argv.includes('--rio')
const { towerWells } = rio ? await load('rioWalk') : { towerWells: [] }
const { Downtown } = await load('downtown')
const { Simulation } = await load('sim')
const { bremondGrounds } = await load('bremondGrounds')
const { isBremond } = await load('bremondPlan')
const { Batch } = await load('mesh')
const { avenue, inAvenue } = await load('avenuePlan')
const { inLane } = await load('clearance')
const { paving } = await load('pavedEdges')
const { middlePaving } = await load('middlePaving')
const { pavingSheets } = await load('sidePaving')
const { curbLine } = await load('curbs')
await server.close()
globalThis.document = { baseURI: 'http://localhost/' }
const raw = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new Simulation(raw, ['west'], 'runner')
const dt = new Downtown(city)
const ids = eleventh
  ? [213, 931, 992, 1053, 1054]
  : nueces
    ? [49, 55, 56, 67, 1054]
    : earle
      ? [55, 57, 58, 933, 946]
      : rio
        ? [962, 273, 51, 52, 243, 147, 419, 474, 482, 483, 353, 330, 871, 1213, 1214, 390, 802]
        : [734, 109, 238, 647, 353, 1213, 1214, 51, 147, 41, 352, 242, 473]
const spans = []
const roads = new Batch(),
  curbs = new Batch(),
  extra = new Batch()
const inside = (x, z, pad = 0) => {
  const [u, v] = inAvenue(x, z)
  if (eleventh) return u >= -722 - pad && u <= -595 + pad && v >= 87 - pad && v <= 245 + pad
  if (nueces) return u >= -611 - pad && u <= -485 + pad && v >= 88 - pad && v <= 245 + pad
  if (earle) return u >= -502 - pad && u <= -379 + pad && v >= 91 - pad && v <= 247 + pad
  if (rio)
    return (
      u >= -716 - pad &&
      u <= -385 + pad &&
      v >= 452 - pad &&
      v <= 783 + pad &&
      (u <= -602 + pad || v >= 660 - pad)
    )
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
// The concrete refuges at Eighth and Rio Grande are raised by design.
// Compare against only their triangulated tops, keeping the surrounding
// road and even the slivers between islands subject to the curb test.
const islands = []
if (rio) {
  const sheets = JSON.parse(readFileSync('src/data/rioPaving.json', 'utf8'))
  for (const [id, patches] of Object.entries(sheets)) sheets[id] = patches.filter((p) => p.kind === 3)
  const refuge = new Batch()
  pavingSheets(raw.buildings, refuge, new Batch(), dt.ground, sheets, 443)
  if (!refuge.idx.length) throw Error('Missing Rio Grande traffic islands')
  islands.push(new MeshBVH(refuge.geo()))
}
const fine = [],
  coarse = []
for (const mesh of dt.land.children) {
  const g = mesh.geometry
  g.computeBoundingBox()
  if (
    !g.boundingBox.intersectsBox(
      new T.Box3(
        eleventh
          ? new T.Vector3(-790, -100, -163)
          : nueces
            ? new T.Vector3(-690, -100, -130)
            : earle
              ? new T.Vector3(-590, -100, -110)
              : new T.Vector3(rio ? -930 : -805, -100, rio ? 190 : 220),
        eleventh
          ? new T.Vector3(-562, 100, 96)
          : nueces
            ? new T.Vector3(-470, 100, 170)
            : earle
              ? new T.Vector3(-316, 100, 160)
              : new T.Vector3(-470, 100, rio ? 650 : 550)
      )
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
// A large contiguous patch can overflow an entire distance band even
// when the source tiles have valid indices individually.
for (const mesh of dt.bands.children) {
  const { position } = mesh.geometry.attributes
  if (mesh.geometry.index.array instanceof Uint16Array && position.count > 65535) {
    throw Error('Terrain band exceeds 16-bit indices: ' + position.count)
  }
}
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
const placements = []
for (const cell of dt.cells.values())
  for (const [x, z] of cell.trees) {
    if (!inside(x, z)) continue
    placements.push([x, z])
    trees++
    if (city.blocked(x, z, 0.24)) issue('tree wall', 'site', x, z, 0)
    if (inLane(dt.world, x, z)) issue('tree road', 'site', x, z, 0)
  }
for (const [u, v] of towerWells) {
  const [x, z] = avenue(u, v)
  const distance = Math.min(...placements.map(([a, b]) => Math.hypot(a - x, b - z)))
  if (distance > 0.015) issue('tree well', 'tower', x, z, distance)
}
for (const id of ids) {
  // River display prep removes a distant road and changes array indices.
  const src = raw.roads[id]
  const r = dt.world.roads.find(
      (road) =>
        road.name === src.name &&
        (!eleventh || (id !== 213 && id !== 931) || road.p[1][1] > -88 === (id === 931)) &&
        (!nueces || (id !== 56 && id !== 67) || road.p[1][1] > -53 === (id === 56)) &&
        (!earle || (id !== 58 && id !== 933) || road.p[1][1] > -20 === (id === 58)) &&
        road.p[0].every((x, i) => x === src.p[0][i]) &&
        road.p.at(-1).every((x, i) => x === src.p.at(-1)[i])
    ),
    fit = paving(r)
  // Both carriageways have common junction keys and distinct polylines.
  if (
    !fit &&
    !(eleventh && (id === 213 || id === 931)) &&
    !(nueces && (id === 56 || id === 67)) &&
    !(earle && (id === 58 || id === 933))
  )
    throw Error('Missing fitted road ' + id)
  for (let i = 1; i < r.p.length; i++) {
    const [[x, z], [a, b]] = r.p.slice(i - 1),
      length = Math.hypot(a - x, b - z),
      // Downtown.road stops 330 on the lower Seventh arm (1213).
      // The last 4.8 m of the graph climb onto the bank, off the road.
      run = id === 330 ? length - 4.8 : length,
      steps = Math.ceil(run / 0.2)
    const half = r.w / 2
    const strips = [-half + 0.42, -1.4, 0, 1.4, half - 0.42]
    if (dense) for (let k = -half + 0.22; k <= half - 0.21; k += 0.2) strips.push(k)
    for (const d of strips) {
      let prev
      for (let j = 0; j <= steps; j++) {
        const t = (j / steps) * (run / length),
          offset = fit ? fit.offset(length * t, d) : d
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
        if (!Number.isFinite(y)) throw Error('Invalid ground at ' + [id, px, pz])
        if (!Number.isFinite(near)) issue('missing fine', id, px, pz, 0)
        if (!Number.isFinite(far)) issue('missing coarse', id, px, pz, 0)
        const features = top(landscaping)
        if (features >= road) issue('landscaping', id, px, pz, features - road)
        if (near >= road) issue('fine soil', id, px, pz, near - road)
        if (far >= road) issue('coarse soil', id, px, pz, far - road)
        const island = top(islands)
        if (Number.isFinite(island)) {
          if (Math.abs(pavement - island) > 0.001 || Math.abs(island - y - 0.226) > 0.065)
            issue('island', id, px, pz, pavement - y)
        } else if (pavement > road + 0.01) issue('curb', id, px, pz, pavement - road)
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
