import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { City } from '../src/city'
import site from '../src/data/longCenter.json'
import { columns, longCenterId, palmerGarageId, palmerId, ring, ringBase, terraceY } from '../src/longCenterPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)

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
  // The open terrace inside the ring is walkable at the surveyed level.
  const t = (45 * Math.PI) / 180
  const x = ring.cx + 20 * Math.sin(t),
    z = ring.cz - 20 * Math.cos(t)
  assert.ok(!city.blocked(x, z) && Math.abs(city.ground(x, z) - terraceY) < 0.2)
})

test('roof levels follow the lidar: hall, fly tower, Palmer flat and garage deck', () => {
  const center = (p: number[][]) => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]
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
  assert.ok(eave.y < site.palmer.eave + 1.5 && eave.y > site.palmer.eave - 0.5, String(eave.y))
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
  assert.ok(Math.abs(g(x + 1.5, z) - g(x - 1.5, z)) < 0.12 && Math.abs(g(x, z + 1.5) - g(x, z - 1.5)) < 0.12)
  assert.ok(site.paths.length > 50 && site.ponds.length === 1)
})
