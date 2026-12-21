import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createSim, type Zombie } from '../src/sim'
import { deputy, officer, posts, trooper } from '../src/posts'
import { looks } from '../src/horde'
import { hash } from '../src/mesh'
import { packZombies, unpackZombies } from '../src/ats/wire'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))

test('deputies keep the county courthouses, troopers the Capitol, and Austin police the rest and headquarters', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  const [justice, civil, capitol, headquarters] = posts
  // Each post is on the building it names.
  const at = (x: number, z: number) =>
    world.buildings.filter((b) => b.p.some(([u, v]) => Math.hypot(u - x, v - z) < 70)).map((b) => b.id)
  assert.ok(at(justice.x, justice.z).includes('677681') && at(civil.x, civil.z).includes('597128'))
  assert.ok(at(capitol.x, capitol.z).includes('533822'))
  assert.ok(world.buildings.some((b) => b.p.some(([u, v]) => Math.hypot(u - headquarters.x, v - headquarters.z) < 50)))
  const place = (m: Zombie) => (m.inside ? sim.access.find((a) => a.id === m.inside)!.door : m)
  const near = (m: Zombie, p: (typeof posts)[number]) => Math.hypot(place(m).x - p.x, place(m).z - p.z) < p.reach
  for (const m of sim.state.zombies) {
    if (m.look === deputy) assert.ok(near(m, justice) || near(m, civil))
    else if (m.look === trooper) assert.ok(near(m, capitol))
    else {
      // City police by post or patrol, or by the look anyone may draw.
      const police = (m.look ?? hash(m.id) % looks) === officer
      if (police && m.kind !== 'brood' && m.kind !== 'gorger' && m.kind !== 'drowned')
        assert.ok(!near(m, justice) && !near(m, civil) && !near(m, capitol))
    }
  }
  const patrol = sim.state.zombies.filter((m) => m.look === officer && !near(m, headquarters)).length
  assert.ok(patrol > sim.state.zombies.length * 0.015 && patrol < sim.state.zombies.length * 0.08, 'patrol ' + patrol)
  // Something of each to meet, even in a thin crowd.
  for (const p of posts) {
    const spots = Array.from({ length: 40 }, (_, i) => sim.spawn({ x: p.x + (i % 7) - 3, y: 0, z: p.z + (i % 5) - 2 }))
    const worn = spots.filter((m) => m.look === p.look).length
    assert.ok(worn > 5 && worn < 30, p.look + ' ' + worn)
  }
})

test('a uniform survives a save, reaches older saves and travels to other players', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  const m = Array.from({ length: 30 }, () => sim.spawn({ x: posts[1].x, y: 0, z: posts[1].z })).find((a) => a.look)!
  const [sent] = unpackZombies(packZombies([m]))
  assert.equal(sent.look, deputy)
  const plain = sim.state.zombies.find((a) => a.look === undefined)!
  assert.ok(!('look' in unpackZombies(packZombies([plain]))[0]))
  const old = JSON.parse(sim.save())
  delete old.postRevision
  for (const z of old.state.zombies) delete z.look
  sim.load(JSON.stringify(old))
  assert.equal(sim.state.zombies.find((a) => a.id === m.id)!.look, deputy)
})
