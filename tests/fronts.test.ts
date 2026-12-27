import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { City } from '../src/city'
import { cityFronts } from '../src/cityFronts'
import { beside, byFront, flights, frontWalk, frontWalls } from '../src/frontSteps'
import { Batch } from '../src/mesh'
import { createSim } from '../src/sim'
import { uptownExterior } from '../src/uptown'
import { facing } from '../src/uptownKit'
import { fits, uptownPlates, within } from '../src/uptownPlan'
import type { Point, World } from '../src/world'
import { put, visit, walk } from './guardedWalk'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const fronts = Object.keys(cityFronts).map((id) => city.world.buildings.find((b) => b.id === id)!)
const draw = (b: (typeof fronts)[number], near: boolean) => {
  const g = new Batch(),
    light = new Batch()
  uptownExterior(b, g, city.ground, near, 1, light)
  return [g, light]
}

test('every front is drawn whole, near and far, within its budget', () => {
  let close = 0,
    far = 0
  for (const b of fronts) {
    assert.ok(fits[b.id], b.id)
    const xs = b.p.map((q) => q[0]),
      zs = b.p.map((q) => q[1])
    for (const near of [true, false]) {
      const [g, light] = draw(b, near)
      for (const q of [g, light]) {
        assert.ok(q.pos.every(Number.isFinite) && q.uv.every(Number.isFinite), b.id)
        assert.ok(q.idx.every((i) => i < q.pos.length / 3), b.id)
        // A pane numbered too high falls out of the shader's range.
        for (let i = 0; i < q.uv.length; i += 2) assert.ok(q.uv[i] < -5000 || q.uv[i] > -1000, b.id)
      }
      const n = g.idx.length / 3
      if (near) close += n
      else far += n
      assert.ok(n > 60 && n < (near ? 14000 : 2600), [b.id, near, n].join())
      // Nothing strays from the building: steps, porches and planters stay by their wall.
      for (let i = 0; i < g.pos.length; i += 3) {
        const [x, y, z] = g.pos.slice(i, i + 3)
        assert.ok(x > Math.min(...xs) - 7 && x < Math.max(...xs) + 7 && z > Math.min(...zs) - 7 && z < Math.max(...zs) + 7, [b.id, x, z].join())
        assert.ok(y > fits[b.id].y - 9 && y < fits[b.id].y + b.h + 6, [b.id, y].join())
      }
    }
  }
  assert.ok(close < 90000 && far < 12000, [close, far].join())
})

test('from the street every wall shows its face, with no gap to look through', () => {
  for (const b of fronts)
    for (const near of [true, false]) {
      const tree = new MeshBVH(draw(b, near)[0].geo()),
        ring = facing(b.p),
        top = uptownPlates(b)[0][2],
        bad: string[] = []
      let asked = 0
      ring.forEach(([x, z], i) => {
        const [X, Z] = ring[(i + 1) % ring.length],
          l = Math.hypot(X - x, Z - z)
        if (l < 1.2) return
        // Outwards is to the right of the way round.
        const n = [-(Z - z) / l, (X - x) / l]
        for (const k of [0.2, 0.41, 0.63, 0.83])
          for (const h of [0.25, 0.55, 0.85]) {
            const a = x + (X - x) * k,
              c = z + (Z - z) * k,
              low = city.ground(a + n[0], c + n[1]),
              y = low + (top - low) * h
            // In a corner of the building the look starts closer to the wall.
            const out = [2.6, 1.3, 0.6].find((d) => !within(a + n[0] * d, c + n[1] * d, b.p)) ?? 0.3
            const ray = new T.Ray(new T.Vector3(a + n[0] * out, y, c + n[1] * out), new T.Vector3(-n[0], 0, -n[1]))
            asked++
            // One can look between the two shafts of the church's bell tower.
            if (b.id === '463029' && h > 0.1 && Math.abs((a - 183.75) * 0.4635 + (c - 521.3) * 0.886 - 0.5) < 1.2) continue
            const [front, any] = [tree.raycastFirst(ray, T.FrontSide), tree.raycastFirst(ray, T.DoubleSide)]
            if (!front || front.distance > out + 3.2 || front.distance > any!.distance + 1.7) bad.push([b.id, near, i, k, h, front?.distance.toFixed(1), any?.distance.toFixed(1)].join())
          }
      })
      assert.ok(bad.length <= asked * 0.02, `${bad.length} of ${asked}: ${bad.slice(0, 6).join(' | ')}`)
    }
})

test('the steps lead from the street to each door, and the walls beside them are solid', () => {
  for (const [id, f] of Object.entries(flights)) {
    const at = (t: number, d: number) => [f.x + d * Math.cos(f.a) + t * Math.sin(f.a), f.z + d * Math.sin(f.a) - t * Math.cos(f.a)] as const,
      long = f.land + f.count * f.run
    for (const t of [-0.8, 0, 0.8].map((k) => k * f.half)) {
      let last = city.ground(...at(t, long + 1.5))
      for (let d = long + 1.4; d > 0.25; d -= 0.1) {
        const [x, z] = at(t, d),
          y = city.ground(x, z)
        assert.ok(y > last - 0.06 && y - last < 0.45, [id, t, d.toFixed(1), last, y].join())
        if (d > 0.5 && Math.abs(t) < f.half - 0.4) assert.ok(!city.blocked(x, z, 0.35), [id, t, d].join())
        last = y
      }
      assert.ok(Math.abs(last - f.top) < 0.02, id)
    }
    // The top is the sill of the drawn door, against the building's own wall.
    const b = fronts.find((b) => b.id === id)!
    assert.ok(within(...(at(0, -0.4) as [number, number]), b.p) && !within(...(at(0, 0.3) as [number, number]), b.p), id)
    for (const { t, T, d } of beside[id as keyof typeof flights] ?? []) assert.ok(city.blocked(...at((t + T) / 2, d / 2), 0.35), id)
  }
  assert.equal(frontWalls.length, 4)
  assert.equal(frontWalk(0, 0, 5), 5)
})

/** Along and out from the middle of a flight, for the walks below. */
const frameOf = (f: (typeof flights)[keyof typeof flights]) => ({
  point: (t: number, d: number): Point => [f.x + d * Math.cos(f.a) + t * Math.sin(f.a), f.z + d * Math.sin(f.a) - t * Math.cos(f.a)],
  local: (x: number, z: number): Point => [(x - f.x) * Math.sin(f.a) - (z - f.z) * Math.cos(f.a), (x - f.x) * Math.cos(f.a) + (z - f.z) * Math.sin(f.a)],
})

test('feet rest on the drawn steps', () => {
  for (const [id, f] of Object.entries(flights))
    for (const near of [true, false]) {
      const tree = new MeshBVH(draw(fronts.find((b) => b.id === id)!, near)[0].geo())
      for (const t of [-0.7, 0, 0.7].map((k) => k * f.half))
        for (let j = 0; j < f.count; j++) {
          const [x, z] = frameOf(f).point(t, f.land + (j + 0.5) * f.run),
            y = city.ground(x, z),
            top = tree.raycastFirst(new T.Ray(new T.Vector3(x, y + 0.5, z), new T.Vector3(0, -1, 0)), T.DoubleSide)?.point.y
          // Where the street is higher than a step, that step lies under it.
          assert.ok(top !== undefined && y - top < 0.17 && top - y < 0.03, [id, near, t, j, y, top].join())
        }
    }
})

test('a player walks up and down every flight, and the infected follow', async () => {
  for (const [id, f] of Object.entries(flights)) {
    const sim = await visit([]),
      frame = frameOf(f),
      long = f.land + f.count * f.run
    put(sim, frame, [0, long + 2])
    assert.equal(walk(sim, frame, [[0, long], [0, 0.6]]), undefined, id)
    assert.ok(f.top - sim.state.players.visitor.y < f.rise + 0.03, id)
    assert.equal(walk(sim, frame, [[f.half * 0.5, 0.6], [f.half * 0.5, long + 2]]), undefined, id)
    // Someone at the door is not out of reach.
    put(sim, frame, [0, 0.6])
    const [x, z] = frame.point(0, long + 6),
      full = await createSim(world, ['visitor']),
      one = full.state.zombies.find((q) => !q.wall)!
    sim.state.zombies = [Object.assign(one, { x, z, y: sim.ground(x, z), roof: '', inside: '' })]
    sim.state.players.visitor.hp = 100
    let near = Infinity
    for (let i = 0; i < 60 * 25 && near > 1.6; i++) {
      sim.step({})
      const p = sim.state.players.visitor
      for (const q of sim.state.zombies) if (Math.abs(q.y - p.y) < 0.4) near = Math.min(near, Math.hypot(q.x - p.x, q.z - p.z))
    }
    assert.ok(near < 1.7, [id, near].join())
  }
})

test('a game saved before the steps and roofs were there puts everyone where they can stand', async () => {
  const sim = await createSim(world, ['stairs', 'planter', 'roof'])
  const old = JSON.parse(sim.save())
  assert.equal(old.roofRevision, 8)
  old.roofRevision = 7
  const { players } = old.state,
    f = flights['487353'],
    l = flights['502006']
  const spot = (o: typeof f, t: number, d: number) => ({ x: o.x + d * Math.cos(o.a) + t * Math.sin(o.a), z: o.z + d * Math.sin(o.a) - t * Math.cos(o.a) })
  Object.assign(players.stairs, { ...spot(f, 0, 2), y: 22.4, roof: '', inside: '' })
  Object.assign(players.planter, { ...spot(l, 12, 1), y: 35.5, roof: '', inside: '' })
  // On the church's old flat top, where a pitched roof lies now.
  Object.assign(players.roof, { x: 320.4, z: 321.4, y: 35.9, roof: 'sky', inside: '' })
  sim.load(JSON.stringify(old))
  const now = sim.state.players
  assert.ok(byFront(now.stairs.x, now.stairs.z))
  for (const p of Object.values(now)) {
    assert.ok(Math.abs(sim.support(p.x, p.z, p.y + 0.3).y - p.y) < 0.05, JSON.stringify([p.x, p.y, p.z]))
    if (!p.roof) assert.ok(!sim.blocked(p.x, p.z, 0.35))
  }
})
