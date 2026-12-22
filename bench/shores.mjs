// node bench/shores.mjs
// The launch view faces the seam between the Long Center survey and the
// original 10 m terrain. Check both rendered index buffers and fly through
// the tree grid populated by Downtown, including any relocated street trees.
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
const { Downtown } = await server.ssrLoadModule('/src/downtown.ts')
const { createSim } = await server.ssrLoadModule('/src/sim.ts')
await server.close()
globalThis.document = { baseURI: 'http://localhost/' }
const raw = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const sim = await createSim(raw, ['pilot'], 'runner', { start: 'shores' })
const dt = new Downtown(sim)
const box = new T.Box3(new T.Vector3(-1183, -30, 1442), new T.Vector3(-983, 100, 1673))
const near = [],
  far = []
for (const mesh of dt.land.children) {
  const geo = mesh.geometry
  geo.computeBoundingBox()
  if (!geo.boundingBox.intersectsBox(box)) continue
  near.push(new MeshBVH(geo, { indirect: true }))
  far.push(new MeshBVH(geo.clone().setIndex(mesh.userData.coarse.clone()), { indirect: true }))
}
const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0))
for (const [name, views] of [
  ['near', near],
  ['far', far],
]) {
  let count = 0
  // Offset the probes from grid edges and triangle diagonals. Only the
  // intentional garage cut under the Palmer deck may lack a grass surface.
  for (let x = -1182.817; x < -985; x += 0.5)
    for (let z = 1442.199; z < 1672; z += 0.5) {
      if (sim.parking.at(x, z)) continue
      ray.origin.set(x, 100, z)
      assert.ok(
        views.some((t) => t.raycastFirst(ray, T.DoubleSide)),
        name + ' ground gap at ' + [x, z]
      )
      count++
    }
  assert.ok(count > 175000)
  console.log(name, 'ground contacts', count)
}
sim.state.infiltration = false
sim.state.zombies = []
sim.step({ pilot: { use: true } })
const initial = sim.save()
for (const seconds of [5, 18]) {
  sim.load(initial)
  const motor = sim.state.vehicles.find((v) => v.wing)
  assert.equal(sim.state.players.pilot.vehicle, motor.id)
  for (let tick = 0; tick < 1080 && !motor.wing.strike; tick++)
    sim.step({ pilot: { power: tick < seconds * 60 } })
  if (seconds === 5) {
    assert.ok(motor.wing.strike > 0 && motor.hp < 100)
    assert.ok(Math.hypot(motor.x + 979.3, motor.z - 1321.6) < 6)
  } else {
    assert.equal(motor.hp, 100)
    assert.ok(motor.z < 1310 && !motor.wing.landed)
  }
  console.log('power seconds', seconds, 'hull', Math.round(motor.hp), 'height', motor.y.toFixed(2))
}
