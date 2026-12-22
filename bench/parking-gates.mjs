// Run node bench/parking-gates.mjs [building IDs ...] from the project root.
// Walk three tracks through each opening, including all four county cuts.
// Intersect the movement with the rendered cells. Stub only texture loading
// and lettering, which do not affect the geometry of those cells.
import assert from 'node:assert/strict'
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
const { createSim } = await load('sim')
const { parkingSites, parkingPoint } = await load('parkingSites')
const { parkingKey, returnGate } = await load('parkingPlan')
const { countyGarage, garagePoint, driveCuts, halfWidth, halfLength } = await load('garagePlan')
await server.close()
const stub = new Proxy({ measureText: () => ({ width: 1 }) }, { get: (o, k) => o[k] ?? (() => stub) })
globalThis.document = {
  fonts: { load: async () => [] },
  baseURI: 'http://localhost/',
  createElement: () => ({ getContext: () => stub }),
}

const raw = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const sim = await createSim(raw, ['visitor'])
const dt = new Downtown(sim)
const planned = readFileSync('docs/parking-audit.csv', 'utf8')
  .trim()
  .split('\n')
  .slice(1)
  .map((s) => s.split(',')[0])
assert.deepEqual([...parkingSites.map((p) => p.id), countyGarage].sort(), planned.sort())
const filter = process.argv.slice(2)
for (const id of filter) assert.ok(planned.includes(id), 'Unknown building ' + id)
const gates = [
  ...parkingSites.map((p) => ({
    id: p.id,
    name: p.id,
    span: p.span,
    key: parkingKey(p),
    target: p.levels > 1 ? 4.6 : Math.max(5, (p.apron ?? 3) + 0.75),
    at: (u, v) => parkingPoint(p, p.gate + u, v),
  })),
  ...parkingSites.flatMap((p) => {
    const gate = returnGate(p)
    if (!gate) return []
    return [
      {
        id: p.id,
        name: p.id + '/return',
        span: gate.half * 2,
        key: parkingKey(p),
        target: 4.6,
        at: (u, v) =>
          gate.side
            ? parkingPoint(p, p.width / 2 - v, gate.center + u)
            : parkingPoint(p, gate.center + u, p.length - v),
      },
    ]
  }),
  ...driveCuts.map((c) => ({
    id: countyGarage,
    name: countyGarage + '/' + c.id,
    key: countyGarage,
    span: c.b - c.a,
    target: 5,
    at: (u, v) => {
      const t = (c.a + c.b) * 0.5 + u
      return c.north ? garagePoint(t, v - halfLength) : garagePoint(halfWidth - v, t)
    },
  })),
].filter((g) => !filter.length || filter.includes(g.id))

const problems = new Map(),
  notices = new Map()
function report(map, gate, kind, u, v, d) {
  const key = gate.name + ' ' + kind
  if (map.has(key) && Math.abs(d) <= Math.abs(map.get(key).d)) return
  map.set(key, { u, v, d })
}
const points = []
const down = new T.Vector3(0, -1, 0)
sim.state.zombies = []
sim.state.infiltration = false
const p = sim.state.players.visitor
for (const gate of gates) {
  const [x0, z0] = gate.at(0, 0)
  const [a, b] = gate.at(0, 1),
    dx = a - x0,
    dz = b - z0
  const yaw = Math.atan2(dx, -dz)
  const edge = gate.span / 2 - 0.66
  const tracks = [0, -0.63, 0.63]
  if (process.env.ATX_WIDE_GATES === '1') {
    if (edge > 1.26) tracks.push(-1.26, 1.26)
    tracks.push(-edge, edge)
  }
  for (const u of tracks) {
    const [x, z] = gate.at(u, -2.9)
    Object.assign(p, { x, z, y: sim.ground(x, z), vy: 0, roof: '', inside: '', yaw, pitch: 0 })
    const depth = () => (p.x - x0) * dx + (p.z - z0) * dz
    for (const forward of [1, -1]) {
      const limit = forward > 0 ? gate.target : -2.83
      let steps = 0
      while ((limit - depth()) * forward > 0 && steps++ < 200) {
        const eye = new T.Vector3(p.x, p.y + 1.61, p.z)
        sim.step({ visitor: { forward, yaw, sprint: true } })
        const v = depth()
        const current = new T.Vector3(p.x, p.y + 1.61, p.z)
        const travel = current.clone().sub(eye)
        if (Math.abs(travel.y) > 0.16) report(problems, gate, 'step', u, v, travel.y)
        if (p.inside || sim.solid(current.x, current.y, current.z))
          report(problems, gate, 'blocked', u, v, p.y)
        if (forward > 0)
          points.push({
            gate,
            u,
            v,
            x: p.x,
            z: p.z,
            y: p.y,
            ground: -Infinity,
            near: -Infinity,
            far: -Infinity,
            foot: new T.Ray(current, down),
            length: travel.length(),
            path: new T.Ray(eye, travel.normalize()),
          })
      }
      if (steps >= 200 || p.roof !== (forward > 0 ? gate.key : ''))
        report(problems, gate, forward > 0 ? 'entrance' : 'exit', u, depth(), p.y)
    }
  }
}
let cells = 0,
  meshes = 0
function inspect(obj, tag, sub, layer = 'ground') {
  if (
    !obj.visible ||
    !obj.isMesh ||
    !obj.geometry.attributes.position ||
    obj.geometry.isInstancedBufferGeometry
  )
    return
  const geo = obj.geometry
  geo.computeBoundingBox()
  const box = geo.boundingBox
  const picked = sub.filter(
    (q) =>
      q.x > box.min.x - 0.3 &&
      q.x < box.max.x + 0.3 &&
      q.z > box.min.z - 0.3 &&
      q.z < box.max.z + 0.3 &&
      q.y > box.min.y - 3 &&
      q.y < box.max.y + 0.5
  )
  if (!picked.length) return
  const tree = new MeshBVH(geo, { indirect: true })
  meshes++
  for (const q of picked) {
    const hit = tree.raycastFirst(q.foot, T.DoubleSide, 0, 3.5)
    if (hit && hit.point.y > q[layer]) {
      q[layer] = hit.point.y
      if (layer === 'ground') q.source = tag
    }
    const wall = tree.raycastFirst(q.path, T.DoubleSide, 0, q.length)
    if (wall)
      report(layer === 'far' ? notices : problems, q.gate, 'eye contact ' + tag, q.u, q.v, wall.point.y)
  }
}
for (const mesh of dt.land.children) {
  inspect(mesh, 'land', points, 'near')
  inspect(
    new T.Mesh(mesh.geometry.clone().setIndex(mesh.userData.coarse.clone())),
    'coarse land',
    points,
    'far'
  )
}
// The city is built a slice at a time. Take every slice of a cell at once.
function whole(slices) {
  for (;;) {
    const step = slices.next()
    if (step.done) return step.value
  }
}
for (const cell of dt.cells.values()) {
  const sub = points.filter((q) => cell.extent.distance(q.x, q.z) < 175)
  if (!sub.length) continue
  // Trees use shader instancing. Test the actual street positions directly.
  for (const [x, z] of cell.trees)
    for (const gate of gates) {
      const [a, b] = gate.at(0, 0),
        [X, Z] = gate.at(0, 1)
      const u = (x - a) * (Z - b) - (z - b) * (X - a),
        v = (x - a) * (X - a) + (z - b) * (Z - b)
      if (Math.abs(u) < 1.1 && v > -7 && v < 0.5)
        report(v >= -3 ? problems : notices, gate, 'tree', u, v, x)
    }
  for (const [tag, group] of [
    ['build', whole(dt.build(cell, true))],
    ['detail', whole(dt.detail(cell))],
  ]) {
    let i = 0
    group.traverseVisible((obj) => inspect(obj, tag + '-' + (obj.name || i++), sub))
    group.traverse((obj) => {
      if (obj.isMesh) obj.geometry.dispose()
    })
  }
  cells++
}
for (const q of points) {
  for (const layer of ['near', 'far']) {
    const err = Math.max(q.ground, q[layer]) - q.y
    const inside = q.v > 0.04
    // The terrain cut and the independent sill meet at v=0. The street
    // samples can land on curbs, and the garage can have painted symbols.
    if (Math.abs(q.v) > 0.01 && Math.abs(err) > (inside ? 0.16 : 0.225))
      report(
        layer === 'near' ? problems : notices,
        q.gate,
        (inside ? 'deck ' : 'approach ') + layer + (q.ground >= q[layer] ? ' ' + q.source : ' terrain'),
        q.u,
        q.v,
        err
      )
  }
}
for (const [type, map] of [
  ['note', notices],
  ['failure', problems],
])
  for (const [label, { u, v, d }] of map)
    console.log(type, label, 'offset', u.toFixed(2), 'depth', v.toFixed(2), 'value', d.toFixed(3))
console.log({
  gates: gates.length,
  cells,
  meshes,
  samples: points.length,
  notes: notices.size,
  failures: problems.size,
})
if (!cells || !meshes || !points.length || problems.size) process.exitCode = 1
