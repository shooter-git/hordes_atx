import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { countyGarage, garagePoint, garageWalk } from '../src/garagePlan'
import { parkingSites, parkingPoint } from '../src/parkingSites'
import { parkingKey } from '../src/parkingPlan'
import { createSim, type Kind, type Pos } from '../src/sim'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
type Spot = Pos & { roof: string }
const site = parkingSites.find((p) => p.levels > 2)!
const deck = (u: number, v: number, y: number): Spot => {
  const [x, z] = parkingPoint(site, u, v)
  return { x, z, y, roof: parkingKey(site) }
}

for (const kind of ['spire', 'howler', 'gorger'] as Kind[])
  test(`a ${kind} follows a player into a garage, up it, and out again`, async () => {
    const sim = await createSim(world, ['p'])
    sim.state.infiltration = false
    const street = (x: number, z: number): Spot => ({ x, z, y: sim.ground(x, z), roof: '' })
    const [x, z] = parkingPoint(site, site.gate, -14),
      [cx, cz] = garagePoint(35, -13),
      [ux, uz] = garagePoint(29.6, -8.5)
    const floor = garageWalk(ux, uz, sim.ground(cx, cz) + 4, sim.ground)!
    const upstairs: Spot = { x: ux, z: uz, y: floor, roof: countyGarage }
    assert.ok(floor > sim.ground(cx, cz) + 1.5)
    const p = sim.state.players.p
    for (const [name, from, to] of [
      ['in', street(x, z), deck(0, 12, site.base + site.rise)],
      ['out', deck(0, 12, site.base + site.rise), street(x, z)],
      ['county in', street(cx, cz), upstairs],
      ['county out', upstairs, street(cx, cz)],
    ] as [string, Spot, Spot][]) {
      sim.state.zombies = []
      Object.assign(p, to, { hp: 100, vy: 0, fall: 0 })
      const m = Object.assign(sim.spawn(from, '', kind, true), from, { alert: 60 })
      sim.step()
      // A Howler with nothing left to sing with comes itself.
      if (kind === 'howler') m.beast!.wounds[2] = m.beast!.wounds[3] = 1
      Object.assign(m.beast!.mind, { lx: to.x, ly: to.y, lz: to.z, saw: 20, seen: sim.state.tick, will: 2 })
      let t = 0
      for (; t < 60 * 150 && p.hp === 100 && !p.held; t++) {
        m.alert = Math.max(m.alert, 5)
        sim.step()
      }
assert.ok(p.hp < 100 || p.held, `${name}: stopped at ${m.x.toFixed(1)}, ${m.y.toFixed(1)}, ${m.z.toFixed(1)}, on '${m.roof}'`)
      assert.equal(m.roof, to.roof, name)
    }
  })
