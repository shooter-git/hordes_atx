import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parkingPoint, parkingSites } from '../src/parkingSites'
import { createSim } from '../src/sim'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const site = (id: string) => parkingSites.find((s) => s.id === id)!

test('both garages at Fifth and West open at street level, one down and one up', async () => {
  const sim = await createSim(world, ['visitor'])
  for (const [id, entry] of [['1329364w', 5], ['1329364', 0]] as const) {
    const s = site(id),
      p = sim.state.players.visitor,
      floor = s.base + s.rise * entry,
      [x, z] = parkingPoint(s, s.gate, -5),
      out = { x, z }
    assert.ok(Math.abs(sim.ground(out.x, out.z) - floor) < 0.45, [id, sim.ground(out.x, out.z), floor].join())
    sim.state.zombies = []
    Object.assign(p, out, { y: sim.ground(out.x, out.z), yaw: Math.atan2(s.dx, -s.dz), inside: '', roof: '', vehicle: '', hp: 100 })
    for (let i = 0; i < 150; i++) {
      sim.state.zombies = []
      sim.step({ visitor: { forward: 1 } })
    }
    const deep = (p.x - s.x) * s.dx + (p.z - s.z) * s.dz
    assert.ok(deep > 4, [id, deep].join())
    assert.ok(Math.abs(p.y - floor) < 0.4, [id, p.y, floor].join())
  }
})

test('a game saved before the finer ground sets everyone and everything on it, once', async () => {
  const sim = await createSim(world, ['visitor']),
    s = sim.state,
    car = s.vehicles.find((v) => v.name === 'Sedan')!,
    find = s.pickups[0]
  s.zombies = s.zombies.filter((q) => !q.wall).slice(0, 1)
  const low = -0.4,
    put = (q: object, x: number, z: number, by: number) => Object.assign(q, { x, z, y: sim.ground(x, z) + by, roof: '', inside: '' })
  put(s.players.visitor, -976, 550, low)
  put(s.zombies[0], -968, 540, low)
  put(car, -1090, 484, 0.3)
  put(find, -964, 532, low)
  const old = JSON.parse(sim.save())
  assert.equal(old.roofRevision, 9)
  old.roofRevision = 8
  const later = await createSim(world, ['visitor'])
  later.load(JSON.stringify(old))
  const t = later.state
  for (const q of [t.players.visitor, t.zombies[0], t.vehicles.find((v) => v.id === car.id)!, t.pickups[0]])
    assert.ok(Math.abs(q.y - later.ground(q.x, q.z)) < 0.01, JSON.stringify([q.x, q.z, q.y, later.ground(q.x, q.z)]))
  const again = later.save()
  later.load(again)
  assert.equal(JSON.stringify(JSON.parse(later.save()).state), JSON.stringify(JSON.parse(again).state))
})
