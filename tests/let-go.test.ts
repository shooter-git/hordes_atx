import { strict as assert } from 'node:assert'
import test from 'node:test'
import { createSim, type Zombie } from '../src/sim'
import type { World } from '../src/world'

/** Four of them on their way, all but one with a house in it. */
async function scene() {
  const house: World['buildings'][number] = { id: 'house', h: 30, p: [[-40, 40], [40, 40], [40, 80], [-40, 80]] } as World['buildings'][number]
  const sim = await createSim(
    {
      buildings: [house],
      terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
      water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
      roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
    },
    ['one']
  )
  const s = sim.state,
    p = s.players.one
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false })
  Object.assign(p, { x: 0, y: 4, z: -320 })
  sim.sight = 240
  const walker = (x: number, z: number, to: number) => {
    const m = sim.spawn({ x, y: 4, z }, '', 'shambler', true) as Zombie
    m.trek = { x, z: to }
    return m
  }
  const held = walker(0, 30, 60),
    // The evening herd's way is long, and the same house stands in it.
    herd = walker(-20, 30, 400),
    free = walker(-90, 30, 60),
    // Told to go by what called it away, with that not over yet.
    sent = walker(20, 30, 60)
  return { sim, s, held, herd, free, sent }
}

test('one whose way somewhere ends at a house stops there after a while and sleeps', async () => {
  const { sim, s, held, herd, free, sent } = await scene()
  s.pace = { spared: s.tick + 60 * 60 } as typeof s.pace
  Object.assign(sim, { director: () => ({ step() {} }) })
  for (let i = 0; i < 55 * 60; i++) sim.step({})
  assert(held.trek && sent.trek, 'while they are sent away they stay sent away')
  assert(!free.trek, 'one with nothing in its way arrives')
  for (let i = 0; i < 40 * 60; i++) sim.step({})
  assert(!held.trek && !sent.trek, 'and afterwards they leave it at that')
  assert(Math.abs(held.z - 39.7) < 0.5, `beside the house, at ${held.z}`)
  assert(herd.trek, 'one with far to go keeps at it')
  delete herd.trek
  for (let i = 0; i < 31; i++) sim.step({})
  assert.equal(sim.active.length, 0, 'nobody is near, so nobody is awake')
})

test('in a run without a pace, as from an old save, they keep at it as they did there', async () => {
  const { sim, s, held, free } = await scene()
  assert.equal(s.pace, undefined)
  for (let i = 0; i < 95 * 60; i++) sim.step({})
  assert(held.trek && !free.trek)
})
