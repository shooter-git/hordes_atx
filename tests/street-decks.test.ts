import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { createSim } from '../src/sim'
import { City } from '../src/city'
import { northExterior } from '../src/northExterior'
import { northPlan } from '../src/northPlan'
import { streetDecks } from '../src/streetDecks'
import { streetSheet } from '../src/streetSheets'
import { isSoco } from '../src/socoPlan'
import { isPavilion } from '../src/shores'
import { isSouth } from '../src/southPlan'
import { streetModel } from '../src/streetModels'
import { isAdded, isNow } from '../src/nowPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
city.addAccess()

test('street exteriors, collision, window probes and the removed parcel retain their indices', () => {
  // The set south of the lake has its own checks in south.test.ts.
  const sources = world.buildings.filter((b) => streetSheet(b.id) && !isNow(b.id) && !isSouth(b.id) && !isSoco(b.id) && !isPavilion(b.id))
  assert.equal(sources.length, 1858)
  assert.deepEqual(
    city.world.buildings.filter((b) => !isAdded(b.id)).map((b) => b.id),
    world.buildings.map((b) => b.id)
  )
  for (const b of sources) {
    assert.ok(northExterior(b.id) && streetModel(b.id)?.displays)
    const plates = northPlan(b.id)!(b)
    assert.equal(plates.length === 0, ['502069', '596899', '677951'].includes(b.id), b.id)
  }
  const expected = new Map([
    ['612352', 117.7],
    ['503420', 47.53],
    ['502206', 42.8],
    ['596899', 0],
    ['502069', 0],
    ['677951', 0],
  ])
  for (const [id, h] of expected) assert.equal(city.world.buildings.find((b) => b.id === id)?.h, h)
  const b = city.world.buildings.find((b) => b.id === '596899')!
  const g = new Batch()
  northExterior(b.id)!(b, g, city.ground, true, 0.5, new Batch())
  streetModel(b.id)!.displays(b, g, city.ground)
  assert.equal(g.idx.length, 0)
  assert.ok(!city.access.some((r) => r.id === b.id))
  const x = b.p.reduce((s, p) => s + p[0], 0) / b.p.length,
    z = b.p.reduce((s, p) => s + p[1], 0) / b.p.length
  assert.ok(!city.blocked(x, z))
})

test('each street landing sits on the rendered surface at both detail levels', () => {
  for (const [id, deck] of streetDecks) {
    const room = city.access.find((a) => a.id === id)!
    assert.ok(room && city.onRoof(room.roofX, room.roofZ, id))
    assert.ok(!city.blocked(room.door.x, room.door.z, 0.35))
    assert.equal(room.roofY, deck.y)
    const b = city.world.buildings.find((b) => b.id === id)!
    for (const near of [false, true]) {
      const g = new Batch()
      northExterior(id)!(b, g, city.ground, near, 0.5, new Batch())
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      for (const dx of [-0.65, 0, 0.65])
        for (const dz of [-0.65, 0, 0.65]) {
          const x = room.roofX + dx,
            z = room.roofZ + dz
          assert.ok(city.onRoof(x, z, id), [id, dx, dz].join())
          const ray = new Raycaster(new Vector3(x, deck.y + 4, z), new Vector3(0, -1, 0))
          const h = ray.intersectObject(mesh)[0]?.point.y
          assert.ok(Math.abs(h - deck.y) < 0.06, [id, near, dx, dz, h, deck.y].join())
        }
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
})

test('saved visitors retain jump height, walk and return to each corrected roof', async () => {
  const sim = await createSim(world, ['walker', 'visitor', 'outside'])
  for (const [id, deck] of streetDecks) {
    const room = sim.access.find((a) => a.id === id)!
    sim.state.zombies = []
    sim.state.pickups = []
    const save = JSON.parse(sim.save())
    if (id === '466199') save.streetRevision = 2
    else delete save.streetRevision
    delete save.roofRevision
    Object.assign(save.state.players.walker, {
      roof: id,
      inside: '',
      x: room.x,
      z: room.z,
      y: deck.oldY,
      vy: 0,
    })
    Object.assign(save.state.players.visitor, {
      roof: id,
      inside: '',
      x: room.x + 45,
      z: room.z,
      y: deck.oldY + 0.6,
      vy: 2.5,
    })
    sim.load(JSON.stringify(save))
    const { walker, visitor, outside } = sim.state.players
    assert.deepEqual(outside, save.state.players.outside)
    assert.equal(walker.y, room.roofY)
    // Forty-five metres aside is past every edge but those of the widest roofs.
    const kept = sim.onRoof(room.x + 45, room.z, id)
    assert.equal(visitor.x, kept ? room.x + 45 : room.roofX)
    assert.equal(visitor.z, kept ? room.z : room.roofZ)
    assert.equal(visitor.vy, 2.5)
    assert.ok(Math.abs(visitor.y - room.roofY - 0.6) < 1e-6)
    const saved = sim.save()
    sim.load(saved)
    assert.equal(sim.save(), saved)
    const p = sim.state.players.walker
    const x = p.x,
      z = p.z
    // A migrated visitor may start exactly at the roof entrance. Give them a real target.
    const targetX = Math.hypot(room.roofX - x, room.roofZ - z) < 0.5 ? room.roofX + 1.2 : room.roofX
    for (let i = 0; i < 12; i++)
      sim.step({ walker: { forward: 1, yaw: Math.atan2(targetX - p.x, p.z - room.roofZ) } })
    assert.ok(Math.hypot(p.x - x, p.z - z) > 0.35, id)
    assert.ok(sim.onRoof(p.x, p.z, id))
    sim.step({ walker: { use: true } })
    assert.equal(p.inside, id)
    sim.step()
    sim.step({ walker: { use: true } })
    assert.equal(p.roof, id)
    assert.equal(p.y, room.roofY)
  }
})
