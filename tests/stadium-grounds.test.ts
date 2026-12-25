import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { inLane } from '../src/clearance'
import { areas, booths, bronzes, globes, islands, masts, onBuses, onGrounds, plantBeds } from '../src/groundsPlan'
import { createSim } from '../src/sim'
import { inside } from '../src/siteFrame'
import { onPlay } from '../src/sportsPlan'
import { standing } from '../src/woods'
import { uptownTrees } from '../src/uptownTrees'
import type { World } from '../src/world'
import { measureStreets, measuredStreets } from '../src/streetWidths'

const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8')) as World,
  sim = await createSim(world, ['p'], 'runner')
measureStreets(world)
const drawn = measuredStreets(world, world)
const middle = (p: readonly (readonly number[])[], k: number) => p.reduce((s, q) => s + q[k], 0) / p.length

test('no lamp, flagpole, bronze or booth stands in a street or a wall', () => {
  for (const [x, z] of [...globes, ...masts.map((m) => m.p), ...bronzes.map((b) => b.p)]) {
    assert.ok(!inLane(drawn, x, z), `lane ${x},${z}`)
    assert.ok(!sim.blocked(x, z, 0.1), `wall ${x},${z}`)
  }
  for (const [x, z] of booths) {
    assert.ok(!inLane(drawn, x, z), `booth ${x},${z}`)
    assert.ok(sim.blocked(x, z, 0.3), `an open booth ${x},${z}`)
  }
})

test('the plazas keep off the stadium floors and the streets, and older walks stop at them', () => {
  assert.ok(areas.length >= 20 && plantBeds.length >= 8 && islands.length >= 4)
  for (const { p } of areas)
    for (const [x, z] of p) assert.ok(!(onPlay as (x: number, z: number) => boolean)(x, z), `${x},${z}`)
  assert.ok(onGrounds(626, -1140) && !onGrounds(718, -1000) && !onGrounds(583, -1000))
  for (const p of islands) assert.ok(!sim.blocked(middle(p, 0), middle(p, 1), 0.2), 'an island one cannot cross')
})

test('no tree stands in the stadium stairs, its walls or the lane of the buses', () => {
  for (const [x, z] of [...uptownTrees, ...standing])
    if (x > 560 && x < 900 && z > -1185 && z < -815) {
      assert.ok(!sim.blocked(x, z, 0.15), `${x},${z}`)
      assert.ok(!onBuses(x, z) || islands.some((p) => inside(x, z, p)), `among the buses ${x},${z}`)
    }
})
