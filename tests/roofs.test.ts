import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City, within } from '../src/city'
import courts from '../src/data/courts.json'
import colours from '../src/data/roofColours.json'
import { Batch } from '../src/mesh'
import { northExterior } from '../src/northExterior'
import { isAdded, isGone, isNow } from '../src/nowPlan'
import { parkingSites } from '../src/parkingSites'
import { inCourt, openings } from '../src/courtyards'
import { patchesOf, roofTone } from '../src/roofTones'
import { createSim, sky } from '../src/sim'
import { slopedRows } from '../src/slopedRows'
import { streetPlan } from '../src/streetSheets'
import { cutOf } from '../src/uptownPlan'
import { park } from '../src/westSixthPlan'
import type { Building, Point, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const find = (id: string) => city.world.buildings.find((b) => b.id === id)!
/** The place in a ring that lies farthest from its edges, on a coarse grid. */
function heart(p: Point[]): Point {
  const [xs, zs] = [p.map((a) => a[0]), p.map((a) => a[1])],
    [x, X, z, Z] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  let best: Point = p[0],
    most = -1
  for (let i = 1; i < 16; i++)
    for (let j = 1; j < 16; j++) {
      const q: Point = [x + ((X - x) * i) / 16, z + ((Z - z) * j) / 16]
      if (!within(...q, p)) continue
      const clear = Math.min(...p.map(([a, b], k) => {
        const [c, d] = p[(k + 1) % p.length],
          [u, v] = [c - a, d - b],
          t = Math.max(0, Math.min(1, ((q[0] - a) * u + (q[1] - b) * v) / (u * u + v * v || 1)))
        return Math.hypot(q[0] - a - u * t, q[1] - b - v * t)
      }))
      if (clear > most) [best, most] = [q, clear]
    }
  return best
}
function drawing(b: Building) {
  const g = new Batch()
  northExterior(b.id)!(b, g, city.ground, false, 0.5, g)
  const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
  return ([x, z]: Point) => new Raycaster(new Vector3(x, 400, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0]?.point.y
}
const floors = Object.keys(courts).flatMap((id) => {
  const b = find(id)
  return streetPlan(id)!(b).filter(([p]) => cutOf(p)?.floor).map(([p, , y]) => ({ b, p, y }))
})

test('a court lies open to its floor, for the eye and for the foot', () => {
  assert.ok(floors.length > 20, String(floors.length))
  for (const { b, p, y } of floors) {
    const [x, z] = heart(p),
      // On a slope the street's own ground may lie over a corner of the floor.
      ground = city.ground(x, z),
      solid = city.roofTop(x, z, 600)?.y ?? ground
    // Another level may cover part of a floor, never the middle of it.
    assert.ok((solid === ground || Math.abs(solid - y) < 0.4) && ground < y + 2, [b.id, x, z, solid, y, ground].join())
    const drawn = drawing(b)([x, z])
    assert.ok(Math.abs(drawn - y) < 1.3, [b.id, x, z, drawn, y].join())
    assert.ok(b.h + city.ground(x, z) - y > 2.5, [b.id, 'shallow'].join())
  }
})

test('no court cuts into a garage that can be driven', () => {
  for (const { b, p, y } of floors)
    for (const q of parkingSites.filter((s) => (s.building ?? s.id) === b.id)) {
      const [x, z] = heart(p),
        [u, v] = [q.dz * (x - q.x) - q.dx * (z - q.z), q.dx * (x - q.x) + q.dz * (z - q.z)]
      if (Math.abs(u) < q.width / 2 && v > 0 && v < q.length) assert.ok(y > q.base + q.rise * q.levels, b.id)
    }
})

test('slopes and open decks hold a person where they are drawn', () => {
  for (const id of [...Object.keys(slopedRows), '568540', '592266', '274061', '253195']) {
    const b = find(id),
      see = drawing(b),
      [xs, zs] = [b.p.map((a) => a[0]), b.p.map((a) => a[1])]
    let apart = 0,
      all = 0
    for (let i = 1; i < 14; i++)
      for (let j = 1; j < 14; j++) {
        const q: Point = [Math.min(...xs) + ((Math.max(...xs) - Math.min(...xs)) * i) / 14, Math.min(...zs) + ((Math.max(...zs) - Math.min(...zs)) * j) / 14]
        if (!within(...q, b.p)) continue
        all++
        const [drawn, solid] = [see(q), city.roofTop(...q, 600)?.y]
        if (drawn === undefined || solid === undefined || Math.abs(drawn - solid) > 1.4) apart++
      }
    assert.ok(all > 40 && apart <= all * 0.07, [id, apart, all].join())
  }
  const [x, z] = heart(park.deck)
  assert.ok(Math.abs(city.roofTop(x, z, 600)!.y - park.deckTop) < 0.01)
})

test('every roof has a letter the palette knows, and most have a colour', () => {
  const old = city.world.buildings.filter((b) => !isAdded(b.id))
  assert.equal(colours.roofs.length, old.length)
  const known = old.filter((b) => roofTone(b.id) !== undefined).length,
    blank = [...colours.roofs].filter((c) => c === '.').length
  assert.equal(known, old.length - blank)
  assert.ok(known > old.length * 0.85, [known, old.length].join())
  for (const id of Object.keys(colours.patches)) {
    const b = find(id)
    assert.ok(b && !isGone(id), id)
    for (const [letter, , ...at] of patchesOf(id)) {
      assert.ok(letter.length === 1 && at.length >= 6 && at.length % 2 === 0 && at.every(Number.isFinite), id)
    }
  }
})

test('a game saved on a roof that is a court today wakes up on its floor', async () => {
  const sim = await createSim(world, ['guest', 'mate']),
    old = JSON.parse(sim.save()),
    { b, p, y } = floors.find(({ b }) => !isNow(b.id))!,
    [x, z] = heart(p),
    [dx, dz] = heart(park.deck)
  old.roofRevision = 6
  Object.assign(old.state.players.guest, { x, z, y: sim.ground(x, z) + b.h, roof: sky, inside: '' })
  Object.assign(old.state.players.mate, { x: dx, z: dz, y: park.top, roof: sky, inside: '' })
  sim.load(JSON.stringify(old))
  const { guest, mate } = sim.state.players
  assert.ok(Math.abs(guest.y - y) < 0.1, [b.id, guest.y, y].join())
  assert.ok(Math.abs(mate.y - park.deckTop) < 0.1, String(mate.y))
  const saved = sim.save()
  sim.load(saved)
  assert.equal(sim.save(), saved)
})

test('whoever comes down in a closed court can walk there and leave through the building', async () => {
  const sim = await createSim(world, ['guest']),
    p = sim.state.players.guest
  sim.state.vehicles.length = 0
  let tried = 0
  for (const ring of openings) {
    const [x, z] = heart(ring)
    if (!within(x, z, sim.boundary) || !inCourt(x, z)) continue
    const floor = sim.support(x, z, 600).y,
      rig = { phase: 'canopy' as const, t: 1, vx: 0, vz: 0, heading: 0, speed: 0, left: 1, right: 1, bank: 0, stall: 0 }
    Object.assign(p, { x, z, y: floor + 0.5, hp: 100, roof: '', inside: '', vy: -1, yaw: 0, rig })
    for (let i = 0; i < 900 && p.rig?.phase === 'canopy'; i++) sim.step({ guest: { brake: true } })
    const at = [x.toFixed(), z.toFixed()].join()
    assert.equal(p.roof, sky, at + ' stands on nothing')
    delete p.rig
    let far = 0
    for (const yaw of [0, 1.57, 3.14, 4.71]) {
      const [a, b] = [p.x, p.z]
      for (let i = 0; i < 30; i++) sim.step({ guest: { yaw, forward: 1 } })
      far = Math.max(far, Math.hypot(p.x - a, p.z - b))
    }
    assert.ok(far > 0.8 && inCourt(p.x, p.z), at + ' walks ' + far.toFixed(1))
    // Beside a deeper part of the court Use offers the jump down first: turn away from it.
    const turned = [0, 1.57, 3.14, 4.71].some((yaw) => {
      sim.step({ guest: { yaw } })
      return sim.prompt('guest') === 'Leave through the building'
    })
    assert.ok(turned, at + ' offers ' + sim.prompt('guest'))
    sim.step({ guest: { use: true } })
    sim.step({ guest: {} })
    assert.ok(!p.roof && !inCourt(p.x, p.z) && !sim.blocked(p.x, p.z, 0.35) && within(p.x, p.z, sim.boundary), at + ' left to ' + [p.x, p.z])
    assert.ok(Math.hypot(p.x - x, p.z - z) < 90, at + ' came out far away')
    tried++
  }
  assert.ok(tried > 20, String(tried))
})
