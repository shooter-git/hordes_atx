// Optional CPU probe across every interior. Check both meshes close to the
// movement limits as well as the center aisle, with no browser or graphics context.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City } from '../src/city.ts'
import { lobbyY } from '../src/sim.ts'
import { interior } from '../src/rooms.ts'
import { Raycaster, Vector3, Mesh } from 'three'
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh'
const city = new City(JSON.parse(readFileSync('public/data/world.json', 'utf8')))
city.addAccess()
const down = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
const up = new Raycaster(new Vector3(), new Vector3(0, 1, 0))
up.firstHitOnly = down.firstHitOnly = true
let samples = 0,
  vertices = 0,
  maxFloor = 0,
  minHead = Infinity
for (const a of city.access) {
  const room = interior(a)
  room.updateMatrixWorld(true)
  const deep = a.d / 2,
    wide = a.w / 2
  room.traverse((o) => {
    if (!(o instanceof Mesh)) return
    const g = o.geometry,
      pos = g.attributes.position
    for (let j = 0; j < pos.count; j++) {
      const x = pos.getX(j),
        z = pos.getZ(j),
        y = pos.getY(j),
        floor = lobbyY(a, a.z + z) - a.y
      const edge = Math.min(wide - Math.abs(x), deep - Math.abs(z))
      // Omit the first 20 cm around each tread to allow for riser corners.
      if (y > floor + 0.2 && y < floor + 2.1 && edge > 0.38)
        assert.fail(JSON.stringify({ id: a.id, x, y, z, floor, edge }))
      vertices++
    }
    g.boundsTree = new MeshBVH(g, { maxLeafSize: 20 })
    o.raycast = acceleratedRaycast
  })
  const start = -deep * 0.2,
    run = 0.8 * deep - 1
  const points = [
    -deep + 0.39,
    ...Array.from({ length: 10 }, (_, i) => start - (run * (i + 0.51)) / 10),
    ...Array.from({ length: 8 }, (_, i) => start + ((deep - 0.39 - start) * i) / 7),
  ]
  for (const z of points)
    for (const x of [0, -wide + 0.39, wide - 0.39]) {
      const y = lobbyY(a, a.z + z)
      down.ray.origin.set(a.x + x, y + 1.6, a.z + z)
      up.ray.origin.copy(down.ray.origin)
      const floor = down.intersectObject(room, true)[0]
      const ceiling = up.intersectObject(room, true)[0]
      assert.ok(floor && ceiling, a.id + ' at ' + x + ', ' + z)
      const delta = Math.abs(floor.point.y - y),
        clearance = ceiling.point.y - y
      if (delta > 0.04 || clearance < 2.1)
        assert.fail(JSON.stringify({ id: a.id, x, y, z, delta, clearance }))
      maxFloor = Math.max(maxFloor, delta)
      minHead = Math.min(minHead, clearance)
      samples++
    }
  room.traverse((o) => o.geometry?.dispose())
  room.material.dispose()
}
assert.ok(city.access.length > 0)
console.log({
  rooms: city.access.length,
  rayPairs: samples,
  vertices,
  maxFloorErrorM: maxFloor,
  minHeadroomM: minHead,
})
