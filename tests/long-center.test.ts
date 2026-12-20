import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { longCenterExterior } from '../src/longCenter'
import { City } from '../src/city'
import site from '../src/data/longCenter.json'
import {
  columns,
  longCenterId,
  palmerGarageId,
  palmerId,
  ring,
  ringBase,
  terraceY,
  terrainBox,
} from '../src/longCenterPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)

test('Auditorium Shores survey joins the terrain at whole raster cells', () => {
  // gradePatch replaces triangles by centroid. A partial cell can leave
  // a triangle uncovered between the 1 m survey and the original lawn.
  const { x, z, step } = world.terrain
  for (const [i, edge] of terrainBox.entries()) {
    assert.ok(Number.isInteger((edge - (i % 2 ? z : x)) / step), 'unaligned edge ' + edge)
  }
})

test('the ring beam is an open canopy over the terrace on round columns', () => {
  // 2017 lidar: terrace 9.87 m, ring top 19.9 m, inner and outer radii near the OSM 39.7 and 44 m.
  assert.ok(Math.abs(terraceY - 9.87) < 0.1)
  assert.ok(ring.inner > 38.5 && ring.inner < 40 && ring.outer > 43.5 && ring.outer < 45)
  assert.equal(columns.length, 9)
  for (const bearing of [0, 45, 90]) {
    const t = (bearing * Math.PI) / 180,
      r = (ring.inner + ring.outer) / 2
    const x = ring.cx + r * Math.sin(t) + 9 * Math.cos(t),
      z = ring.cz - r * Math.cos(t) + 9 * Math.sin(t)
    const under = city.roofTop(x, z, terraceY + 5)
    // Walkers and a low-flying aircraft pass beneath; the slab is solid.
    assert.ok(!under || !under.inside, 'clear under the ring at ' + bearing)
    const slab = city.roofTop(x, z, ring.top - 0.4)
    assert.ok(slab?.inside && slab.id === longCenterId)
    assert.ok(Math.abs(city.roofTop(x, z, ring.top + 2)!.y - ring.top) < 0.05)
    assert.ok(ringBase > terraceY + 8 && ringBase < terraceY + 9.5)
  }
  // A thin band of canopy returns used to create a solid circular
  // wall just inside the beam. Check the approach as well as the slab.
  for (let degrees = 0; degrees <= 100; degrees += 5) {
    const t = (degrees * Math.PI) / 180
    for (let r = 32; r < 41; r += 0.25) {
      const x = ring.cx + r * Math.sin(t),
        z = ring.cz - r * Math.cos(t)
      assert.ok(!city.roofTop(x, z, terraceY + 3)?.inside, [degrees, r].join(' '))
    }
  }
  // The open terrace inside the ring is walkable at the surveyed level.
  const t = (45 * Math.PI) / 180
  const x = ring.cx + 20 * Math.sin(t),
    z = ring.cz - 20 * Math.cos(t)
  assert.ok(!city.blocked(x, z) && Math.abs(city.ground(x, z) - terraceY) < 0.2)
})

test('roof levels follow the lidar: hall, fly tower, Palmer flat and garage deck', () => {
  const center = (p: number[][]) => [
    p.reduce((s, q) => s + q[0], 0) / p.length,
    p.reduce((s, q) => s + q[1], 0) / p.length,
  ]
  const [hx, hz] = center(site.longCenter.hall.p[0])
  assert.ok(Math.abs(city.roofTop(hx, hz, 80)!.y - site.longCenter.hall.top) < 0.3)
  const [fx, fz] = center(site.longCenter.fly.p[0])
  assert.ok(Math.abs(city.roofTop(fx, fz, 80)!.y - site.longCenter.fly.top) < 0.3)
  const [px, pz] = center(site.palmer.center)
  const flat = city.roofTop(px, pz, 80)!
  assert.equal(flat.id, palmerId)
  assert.ok(Math.abs(flat.y - site.palmer.flat) < 0.3)
  const palmer = world.buildings.find((b) => b.id === palmerId)!
  // Eaves are low and the roof rises inward to the rim.
  const [ex, ez] = palmer.p[0]
  const eave = city.roofTop(ex + (px - ex) * 0.03, ez + (pz - ez) * 0.03, 80)!
  // The low north point returns 13.29–13.34 m, substantially below
  // the 17.57 m median of the entire perimeter.
  assert.ok(Math.abs(eave.y - 13.31) < 0.35, String(eave.y))
  const garage = world.buildings.find((b) => b.id === palmerGarageId)!
  const [gx, gz] = center(garage.p)
  const deck = city.roofTop(gx, gz, 80)
  assert.ok(deck && Math.abs(deck.y - site.garage.deck) < 0.5 && deck.y < 21)
})

test('the terrace edge drops to the east drive and the upper lawn meets the terrace', () => {
  // East, beyond the ring: a 4 m retaining wall down to the drive.
  const t = (95 * Math.PI) / 180
  const at = (r: number) => city.ground(ring.cx + r * Math.sin(t), ring.cz - r * Math.cos(t))
  assert.ok(at(44) - at(60) > 3, String([at(44), at(60)]))
  // The Grackle's lawn spot is flat grass at terrace height.
  const g = (x: number, z: number) => city.ground(x, z)
  const [x, z] = [-1083.4, 1547.1]
  assert.ok(Math.abs(g(x, z) - 9.78) < 0.15)
  assert.ok(
    Math.abs(g(x + 1.5, z) - g(x - 1.5, z)) < 0.12 && Math.abs(g(x, z + 1.5) - g(x, z - 1.5)) < 0.12
  )
  assert.ok(site.paths.length > 50 && site.ponds.length === 1)
})

test('service roofs and the recessed Palmer perimeter remain closed in both detail levels', () => {
  for (const near of [true, false])
    for (const id of [longCenterId, palmerId]) {
      const b = world.buildings.find((o) => o.id === id)!
      const g = new Batch()
      longCenterExterior(b, g, city.ground.bind(city), near)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const samples =
        id === longCenterId
          ? [
              [-1105, 1601, 20.11],
              [-1109, 1632, 22.11],
              [-1078, 1643, 20.1],
            ]
          : [
              // Former gaps at the re-entrant corners, then a rising west section.
              [-1212.75, 1527.25],
              [-1236.75, 1536.25],
              [-1205.75, 1538.75],
              [-1241.25, 1542.75],
              [-1233.75, 1595.75],
              [-1300, 1563, 21.6],
              [-1285, 1563, 25.7],
            ]
      for (const [x, z, observed] of samples) {
        const hits = new Raycaster(new Vector3(x, 60, z), new Vector3(0, -1, 0)).intersectObject(mesh)
        const key = [near, id, x, z].join(' ')
        assert.ok(hits.length, key)
        const y = hits[0].point.y
        const solid = city.roofTop(x, z, 60)
        assert.ok(solid && solid.id === id, key)
        assert.ok(Math.abs(solid.y - y) < (near ? 0.9 : 1.5), key + ' ' + solid.y + ' vs ' + y)
        if (observed !== undefined) assert.ok(Math.abs(y - observed) < 0.5, key + ' ' + y)
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
})
