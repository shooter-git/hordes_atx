import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createSim, type Zombie } from '../src/sim'
import { campus, deputy, grounds, officer, posts, trooper, uniformAt } from '../src/posts'
import { within } from '../src/city'
import { looks } from '../src/horde'
import { hash } from '../src/mesh'
import { packZombies, unpackZombies } from '../src/ats/wire'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
type Sim = Awaited<ReturnType<typeof createSim>>
const placeOf = (sim: Sim, m: Zombie) => (m.inside ? sim.access.find((a) => a.id === m.inside)!.door : m)
// The rare ones have bodies of their own and wear nothing.
const dressed = (m: Zombie) => m.kind !== 'brood' && m.kind !== 'gorger' && m.kind !== 'drowned'

test('deputies keep the county courthouses, troopers the Capitol, campus police the university, and city police are spread evenly over the rest', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  const [justice, civil, capitol, stadium, station] = posts
  assert.ok(posts.every((p) => p.look !== officer))
  // Each post is on the building it names.
  const at = (x: number, z: number) =>
    world.buildings.filter((b) => b.p.some(([u, v]) => Math.hypot(u - x, v - z) < 70)).map((b) => b.id)
  assert.ok(at(justice.x, justice.z).includes('677681') && at(civil.x, civil.z).includes('597128'))
  assert.ok(at(capitol.x, capitol.z).includes('533822'))
  assert.ok(world.buildings.find((b) => b.id === '655373')!.p.every(([u, v]) => Math.hypot(u - stadium.x, v - stadium.z) < stadium.reach))
  assert.ok(at(station.x, station.z).includes('526415'))
  const place = (m: Zombie) => placeOf(sim, m)
  const near = (m: Zombie, p: (typeof posts)[number]) => Math.hypot(place(m).x - p.x, place(m).z - p.z) < p.reach
  const onCampus = (m: Zombie) => within(place(m).x, place(m).z, grounds)
  for (const m of sim.state.zombies) {
    if (m.look === deputy) assert.ok(near(m, justice) || near(m, civil))
    else if (m.look === trooper) assert.ok(near(m, capitol))
    else if (m.look === campus) assert.ok(onCampus(m))
    else {
      // City police by post or patrol, or by the look anyone may draw.
      const police = (m.look ?? hash(m.id) % looks) === officer
      if (police && dressed(m)) assert.ok(!near(m, justice) && !near(m, civil) && !near(m, capitol) && !onCampus(m))
    }
  }
  const patrol = sim.state.zombies.filter((m) => m.look === officer).length
  assert.ok(patrol > sim.state.zombies.length * 0.015 && patrol < sim.state.zombies.length * 0.08, 'patrol ' + patrol)
  // About one in twelve is city police wherever no other force stands guard: at
  // headquarters as on Sixth, in South Congress and on West Lamar.
  for (const [x, z] of [[502, 801], [120, 880], [-600, 1700], [-1100, 300], [250, 1500]]) {
    const met = Array.from({ length: 4000 }, (_, i) => 'e' + i).filter((id) => (uniformAt(id, x, z) ?? hash(id) % looks) === officer).length
    assert.ok(met > 4000 * 0.065 && met < 4000 * 0.1, [x, z, met].join(' '))
  }
  // Some of those on the campus, and not most of them.
  const there = sim.state.zombies.filter((m) => dressed(m) && onCampus(m)),
    theirs = there.filter((m) => m.look === campus).length
  assert.ok(theirs > there.length * 0.15 && theirs < there.length * 0.5, theirs + ' of ' + there.length)
  // Something of each to meet, even in a thin crowd, and by the Tower.
  for (const p of [...posts, { x: 60, z: -1180, look: campus }]) {
    const spots = Array.from({ length: 40 }, (_, i) => sim.spawn({ x: p.x + (i % 7) - 3, y: 0, z: p.z + (i % 5) - 2 }))
    const worn = spots.filter((m) => m.look === p.look).length
    assert.ok(worn > 5 && worn < 30, p.look + ' ' + worn)
  }
})

test('the campus is the land between Guadalupe, Martin Luther King, the I-35 frontage road and the end of the map', () => {
  const on = (x: number, z: number) => within(x, z, grounds)
  const middle = (id: string) => {
    const { p } = world.buildings.find((b) => b.id === id)!
    return [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length] as const
  }
  // The Tower, the stadium, its police, Moody Center, the LBJ Library and the Blanton.
  for (const id of ['720180', '655373', '526415', '726134', '590259', '592266', '568540']) assert.ok(on(...middle(id)), id)
  // Nothing that is another force's, and no street that is the city's.
  for (const p of posts) assert.equal(on(p.x, p.z), p.look === campus)
  for (const p of posts.filter((p) => p.look !== campus))
    for (let a = 0; a < 6.28; a += 0.1) assert.ok(!on(p.x + p.reach * Math.cos(a), p.z + p.reach * Math.sin(a)))
  const streets = world.roads.filter((r) => /^GUADALUPE|LUTHER KING|^N IH 35 SVRD SB/.test(r.name ?? ''))
  assert.ok(streets.length > 20)
  for (const r of streets) for (const [x, z] of r.p) assert.ok(!on(x, z), r.name + ' ' + x + ' ' + z)
  // Whoever would be city police there by patrol or by chance is the campus's own.
  for (let i = 0; i < 4000; i++) {
    const id = 'e' + i,
      city = uniformAt(id, -500, 900) === officer || hash(id) % looks === officer
    if (city) assert.equal(uniformAt(id, 60, -1180), campus)
  }
})

test('a uniform survives a save, reaches older saves and travels to other players', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  const m = Array.from({ length: 30 }, () => sim.spawn({ x: posts[1].x, y: 0, z: posts[1].z })).find((a) => a.look)!
  const own = Array.from({ length: 30 }, () => sim.spawn({ x: posts[3].x, y: 0, z: posts[3].z })).find((a) => a.look)!
  const sent = unpackZombies(packZombies([m, own]))
  assert.deepEqual(sent.map((a) => a.look), [deputy, campus])
  const plain = sim.state.zombies.find((a) => a.look === undefined)!
  assert.ok(!('look' in unpackZombies(packZombies([plain]))[0]))
  const old = JSON.parse(sim.save())
  delete old.postRevision
  for (const z of old.state.zombies) delete z.look
  sim.load(JSON.stringify(old))
  assert.equal(sim.state.zombies.find((a) => a.id === m.id)!.look, deputy)
  assert.equal(sim.state.zombies.find((a) => a.id === own.id)!.look, campus)
})

test('a save from before the campus had police gains them, and keeps every other uniform', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  const fresh = new Map(sim.state.zombies.map((m) => [m.id, m.look]))
  const old = JSON.parse(sim.save())
  old.postRevision = 1
  // As it was dealt then: the patrol walked the campus too.
  const list: Zombie[] = old.state.zombies
  for (const z of list) if (z.look === campus) {
    if (((hash(z.id + 'post') >>> 7) % 1000) / 1000 < 0.04) z.look = officer
    else delete z.look
  }
  assert.ok(list.some((z) => z.look === officer && within(z.x, z.z, grounds)))
  // Two who have walked since: a trooper onto the campus, an officer to the Capitol.
  const outside = list.filter((z) => dressed(z) && !z.inside && !z.roof)
  // Few troopers are dealt a place outdoors, some days none: then one comes out.
  const strayed = outside.find((z) => z.look === trooper) ?? list.find((z) => z.look === trooper)!,
    away = outside.find((z) => z.look === officer && !within(z.x, z.z, grounds))!
  Object.assign(strayed, { x: 60, z: -1180, y: sim.ground(60, -1180), inside: '', roof: '' })
  Object.assign(away, { x: posts[2].x, z: posts[2].z })
  sim.load(JSON.stringify(old))
  for (const m of sim.state.zombies) if (fresh.has(m.id)) assert.equal(m.look, fresh.get(m.id), m.id)
  assert.equal(JSON.parse(sim.save()).postRevision, 2)
  // Loaded again, nobody is dealt anything new.
  const kept = sim.save()
  sim.load(kept)
  assert.deepEqual(sim.state.zombies.map((m) => m.look), JSON.parse(kept).state.zombies.map((m: Zombie) => m.look))
})
