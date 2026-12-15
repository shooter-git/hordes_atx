// A recorded approach at the corner of City footprint 464572. The 2 m
// street grid missed the passage and the follower cut the corner.
// Hold a target still to isolate navigation from roaming behavior.
import { readFileSync } from 'node:fs'
import { sweep } from './sweep-bot.mjs'
import { createSim } from '../src/sim.ts'
import { dist } from '../src/city.ts'
import assert from 'node:assert/strict'
const city = JSON.parse(readFileSync('public/data/world.json'))
async function approach(start, end, limit) {
  const sim = await createSim(city, ['scout'], 'marksman')
  const s = sim.state,
    p = s.players.scout
  const target = sim.pos(...end)
  Object.assign(p, sim.pos(...start))
  const sample = structuredClone(s.zombies.find((z) => !z.inside))
  Object.assign(sample, target, { hp: 100, kind: 'shambler' })
  s.zombies = [sample]
  s.remaining = 1
  s.infiltration = false
  const stop = Symbol('end')
  let steps = 0
  try {
    sweep(
      sim,
      true,
      (c) => {
        if (c.fire && sim.visible({ ...p, y: p.y + 1.62 }, { ...sample, y: sample.y + 1.32 })) {
          assert.ok(steps > 0)
          throw stop
        }
        sim.step({ scout: c })
        Object.assign(sample, target)
        assert.equal(sim.blocked(p.x, p.z), false)
        if (++steps > limit) throw Error('Approach failed ' + [p.x, p.z])
      },
      () => {}
    )
    assert.fail('No clear view around the corner')
  } catch (e) {
    if (e !== stop) throw e
  }
  console.log('Line of sight in', steps, 'ticks at', dist(p, target).toFixed(2), 'm')
}
await approach([325.382654, 893.524551], [319.693134, 894.074313], 650)
// Across a thin wall on 677345, the shortest approach actually leaves
// the fine search radius before returning from the other side.
await approach([-725.921216, -1098.522], [-723.2518, -1098.522], 1500)
