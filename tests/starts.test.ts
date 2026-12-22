import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSim, outbreaks, starts } from '../src/sim'
import { dist } from '../src/city'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))

test('every start places the players with its own advantage', async () => {
  const runs = Object.fromEntries(await Promise.all(starts.map(async (a) => [a.id, await createSim(world, ['p'], 'runner', { start: a.id })] as const)))
  const player = (id: string) => runs[id].state.players.p
  assert.deepEqual(runs.congress.state.setup, { start: 'congress', horde: 'heavy' })
  // The Roost: beside the aircraft, on the tower's roof.
  const jet = runs.longcenter.state.vehicles.find((v) => v.air)!
  assert.ok(dist(player('longcenter'), jet) < 4 && Math.abs(player('longcenter').y - jet.y) < 0.1)
  assert.equal(player('longcenter').roof, runs.longcenter.access.find((a) => a.name === 'sixth')!.id)
  assert.equal(runs.longcenter.prompt('p'), 'Fly Grackle')
  // UT Tower: on the observation deck with extra rifle rounds.
  const deck = runs.tower.access.find((a) => a.name === 'ut')!
  assert.equal(player('tower').roof, deck.id)
  assert.ok(player('tower').y > 60)
  const rifle = player('tower').gear.find((w) => w.name === 'Scoped rifle')!
  assert.ok(rifle.reserve >= 48)
  // Fire Station 1: an engine at the curb and the crew's tools.
  const engine = runs.firehouse.state.vehicles.find((v) => v.name === 'Fire truck' && dist(v, player('firehouse')) < 15)
  assert.ok(engine)
  assert.ok(['Fire axe', 'Molotov'].every((n) => player('firehouse').gear.some((w) => w.name === n)))
  // Dell Seton: a medic heals three times as fast.
  const medic = runs.hospital,
    m = player('hospital')
  assert.equal(m.perk, 'medic')
  medic.state.zombies = []
  medic.state.infiltration = false
  m.hp = 50
  for (let i = 0; i < 120; i++) medic.step({})
  const classic = runs.congress
  classic.state.zombies = []
  classic.state.infiltration = false
  player('congress').hp = 50
  for (let i = 0; i < 120; i++) classic.step({})
  assert.equal(m.hp - 50, 3 * (player('congress').hp - 50))
  // New starts open with room to use their advantage.
  for (const id of ['longcenter', 'firehouse', 'hospital']) {
    const p = player(id)
    assert.ok(runs[id].state.zombies.every((z) => z.inside || dist(z, p) > 30 || Math.abs(z.y - p.y) > 100), id)
  }
})

test('outbreak sizes scale the standing population into the thousands', async () => {
  const counts: Record<string, number> = {}
  for (const horde of Object.keys(outbreaks)) {
    const sim = await createSim(world, ['p'], 'runner', { horde })
    counts[horde] = sim.state.zombies.length
    assert.equal(sim.state.setup!.horde, horde)
  }
  assert.ok(counts.heavy > 1300 && counts.heavy < 1700, String(counts.heavy))
  assert.ok(counts.outbreak > 5000, String(counts.outbreak))
  assert.ok(counts.apocalypse > 7500, String(counts.apocalypse))
})
