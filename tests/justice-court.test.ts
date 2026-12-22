import assert from 'node:assert/strict'
import test from 'node:test'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { countyPoint as p, inCounty } from '../src/civicGrade'
import { CourtPursuit } from '../src/courtPursuit'
import { justiceCourt } from '../src/justiceCourt'
import { bay, bays, courtFixtures, courtSoil, pylon, turned } from '../src/justiceCourtPlan'
import { Batch } from '../src/mesh'
import type { Point } from '../src/world'
import { createSim } from '../src/sim'
import { city, down } from './lavacaChecks'

const level = (u: number, v: number) => city.ground(...p(u, v))
/** Walk a line of points as a player does, sliding along nothing. */
function walk(route: Point[], r = 0.36) {
  let last = level(...route[0]),
    climb = 0
  for (let i = 1; i < route.length; i++) {
    const [a, b] = [route[i - 1], route[i]]
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.1)
    for (let j = 1; j <= n; j++) {
      const u = a[0] + ((b[0] - a[0]) * j) / n,
        v = a[1] + ((b[1] - a[1]) * j) / n
      assert.equal(city.blocked(...p(u, v), r), false, 'blocked at ' + [u.toFixed(2), v.toFixed(2)])
      const y = level(u, v)
      assert.ok(Math.abs(y - last) < 0.2, 'a jump of ' + (y - last).toFixed(2) + ' at ' + [u, v])
      climb += Math.max(0, y - last)
      last = y
    }
  }
  return climb
}

test('Courtyard levels follow the 2017 flight', () => {
  for (const [u, v, h, slack] of [
    [6, 5, 29.24, 0.06],
    [7.2, -8.2, 29.16, 0.08],
    [6, -13, 29.31, 0.08],
    [14.6, 8.4, 31.95, 0.05],
    [22, 3, 33.23, 0.001],
    [16, 2, 33.23, 0.001],
    [23.5, -8, 32.75, 0.12],
    [26, 14, 32.7, 0.5],
    [18, -8, 32.2, 0.25],
  ])
    assert.ok(Math.abs(level(u, v) - h) <= slack, [u, v, level(u, v)].join())
  // Eighteen risers of 14.9 cm on 30.3 cm treads, read at the tread middles.
  for (let k = 0; k < 17; k++)
    assert.ok(
      Math.abs(level(9.05 + 0.303 * (k + 0.5), 10.4) - (29.24 + 0.149 * (k + 1))) < 0.01,
      'tread ' + k
    )
  for (let k = 0; k < 7; k++)
    assert.ok(
      Math.abs(level(...turned(6.05 + 0.305 * (k + 0.5), 19.9)) - (32.02 + 0.1475 * (k + 1))) < 0.02
    )
})
test('A full-size player can use every way through the courtyard', () => {
  const up: Point[] = [[6, 13], [8.6, 13.4], [14.4, 10.6], turned(4.6, 19.9), turned(9.4, 19.9), [21, 2]]
  assert.ok(walk(up) > 3.9)
  walk([...up].reverse())
  walk([[7, 4.6], [8.7, 4.4], [14.6, 7.3], turned(4.6, 19.9)])
  // North over the upper walk and down under the bridge to Eleventh.
  walk([
    [21, 2],
    [22.7, -2.5],
    [24, -8],
    [24, -13.5],
  ])
  walk([
    [21, 2],
    [27, 6],
    [31, 6.2],
    [34, 6.2],
  ])
  walk([
    [21, 2],
    [25.8, 7],
    [25.8, 24],
  ])
  for (const u of [4.6, 5.6])
    walk([
      [u, -28],
      [u, 48],
    ])
  for (const u of [6.6, 8.4])
    walk([
      [u, -36],
      [u, u < 7 ? 48 : -11],
    ])
  walk([
    [6, 7.1],
    [-15.8, 7.1],
  ])
  walk([
    [-4.3, 5.6],
    [6, 5.6],
  ])
  // The bank can be walked onto from its open north end.
  walk([
    [8, -13],
    [14, -12.9],
    [14, -3],
    [11.6, -0.5],
  ])
})
test('Nobody can be shut in: all open floor connects', () => {
  const pursuit = new CourtPursuit((x, z, r) => city.blocked(x, z, r))
  const [x, z] = p(6, 5)
  const shut = pursuit.pockets({ x, z }).filter(([u, v]) => u < 35 && v > -16.9 && v < 22)
  assert.deepEqual(shut, [])
})
test('Infected find the steps from both sides of the terrace wall', () => {
  const pursuit = new CourtPursuit((x, z, r) => city.blocked(x, z, r))
  const run = (from: Point, to: Point) => {
    let [x, z] = p(...from)
    const [X, Z] = p(...to)
    for (let i = 0; i < 3400; i++) {
      if (Math.hypot(X - x, Z - z) < 1.4 && Math.abs(city.ground(x, z) - city.ground(X, Z)) < 0.7)
        return i
      const way = pursuit.next({ x, z }, { x: X, z: Z }) ?? { x: X, z: Z }
      const d = Math.hypot(way.x - x, way.z - z) || 1
      const a = x + ((way.x - x) / d) * 0.05,
        b = z + ((way.z - z) / d) * 0.05
      if (!city.blocked(a, b, 0.35)) [x, z] = [a, b]
      else if (!city.blocked(a, z, 0.35)) x = a
      else if (!city.blocked(x, b, 0.35)) z = b
    }
    return assert.fail('stuck at ' + inCounty(x, z).map((q) => q.toFixed(2)))
  }
  const places: Point[] = [
    [6, 3],
    [14, 3.8],
    [22, 2],
    [12, -4],
    [24, -10],
    [5, -20],
    [-10, 7],
    [26, 16],
    [16, 15.5],
    [32, 6],
    [16, 24],
    [7, 60],
    [7, -45],
  ]
  for (const a of places) for (const b of places) if (a !== b) run(a, b)
})
for (const near of [true, false])
  test('What is drawn stands where bodies meet it, near=' + near, () => {
    const g = new Batch(),
      light = new Batch()
    justiceCourt(g, light, city.ground, near)
    assert.ok([g.pos, g.uv, g.rgb, light.pos].every((a) => a.every(Number.isFinite)))
    assert.equal(g.uv.length * 3, g.pos.length * 2)
    assert.ok(
      (g.idx.length + light.idx.length) / 3 < (near ? 30000 : 9000),
      'triangles ' + g.idx.length / 3
    )
    const geo = g.geo(),
      tree = new MeshBVH(geo)
    const top = (u: number, v: number, h: number) => {
      const [x, z] = p(u, v)
      return tree.raycastFirst(new Ray(new Vector3(x, h, z), down), DoubleSide)?.point.y ?? -Infinity
    }
    // Feet on the terrace, both flights, the landing, bank and upper walk.
    for (const [u, v] of [
      [10, 12],
      [12.1, 5.7],
      [13.4, 12],
      [15, 8.4],
      turned(7, 19.9),
      turned(5.7, 19.4),
      [21, 2],
      [26, 7],
      [23.4, -9],
      [31, 7],
      [25.7, 17],
      [13, -9],
      [18, -11],
    ] as Point[]) {
      const y = level(u, v),
        rise = top(u, v, y + 1.6) - y
      assert.ok(rise > -0.1 && rise < 0.16, [u, v, rise].join())
      assert.ok(courtSoil(u, v, y - 0.092) < y - 0.02, 'grass through the floor at ' + [u, v])
    }
    // Everything that stops a body can be seen.
    for (const { id, p: ring, h } of courtFixtures) {
      if (id.includes('ledge')) continue
      // Look a little off the middle: block joints and open beds lie there.
      const rises = [0.03, 0.3, 0.47, 0.62, 0.95].map((t) => {
        const at = (k: number) =>
          (ring[0][k] + ring[3][k]) / 2 + ((ring[1][k] + ring[2][k] - ring[0][k] - ring[3][k]) / 2) * t
        const y = city.ground(at(0), at(1))
        return top(...inCounty(at(0), at(1)), y + h + 0.7) - y
      })
      assert.ok(Math.max(...rises) > 0.1, id + ' is not drawn')
    }
    const [m, n] = [(pylon.u0 + pylon.u1) / 2, (pylon.v0 + pylon.v1) / 2]
    assert.ok(Math.abs(top(m, n, 45) - pylon.top) < 0.12)
    geo.dispose()
  })
test('The jail overhangs its planted strip and is open below', () => {
  for (const { v0, v1 } of bays) {
    const v = (v0 + v1) / 2
    const [x, z] = p(0.4, v)
    assert.ok(!city.solid(x, bay.soffit - 0.4, z) && city.solid(x, bay.soffit + 2, z))
    assert.ok(city.blocked(...p(2.3, v), 0.3) && !city.blocked(...p(4.3, v), 0.36))
  }
})
test('Older saves come back on their feet; ids and order do not change', async () => {
  const names = ['pylon', 'under', 'steps', 'bed', 'block', 'canopy', 'away']
  const sim = await createSim(city.world, names)
  const ids = sim.state.zombies.map((m) => m.id),
    { seed, serial } = sim.state
  const old = JSON.parse(sim.save())
  delete old.courtRevision
  const spots: Record<string, [Point, number]> = {
    pylon: [[12.5, 8.7], 30.6],
    under: [[14, 1.5], 31.2],
    steps: [[12, 12], 30.1],
    bed: [[3, 18], 29.3],
    block: [[30, -10], 32.8],
    canopy: [[3.05, 3.8], 29.3],
  }
  for (const [name, [[u, v], y]] of Object.entries(spots)) {
    const [x, z] = p(u, v)
    Object.assign(old.state.players[name], { x, y, z, vy: 0, inside: '', roof: '', vehicle: '' })
  }
  const [zx, zz] = p(16, 1)
  Object.assign(old.state.zombies[0], { x: zx, y: 31.7, z: zz, inside: '', roof: '' })
  const car = old.state.vehicles.findIndex((v: { air?: object }) => !v.air)
  const [cx, cz] = p(22, 4)
  Object.assign(old.state.vehicles[car], { x: cx, y: 32.4, z: cz, driver: '' })
  const away = JSON.stringify(old.state.players.away)
  sim.load(JSON.stringify(old))
  for (const name of Object.keys(spots)) {
    const a = sim.state.players[name]
    assert.ok(!sim.blocked(a.x, a.z, 0.35), name + ' is in a wall')
    assert.ok(Math.abs(a.y - sim.ground(a.x, a.z)) < 0.01, name + ' is off the ground')
  }
  for (const a of [sim.state.zombies[0], sim.state.vehicles[car]])
    assert.ok(Math.abs(a.y - sim.ground(a.x, a.z)) < 0.01)
  assert.equal(JSON.stringify(sim.state.players.away), away)
  assert.deepEqual(
    sim.state.zombies.map((m) => m.id),
    ids
  )
  assert.deepEqual([sim.state.seed, sim.state.serial], [seed, serial])
  const saved = sim.save()
  sim.load(saved)
  assert.equal(sim.save(), saved)
})
test('Nobody on the terrace, bank or landing is out of the infected’s reach', async () => {
  for (const [stand, from] of [
    [
      [21, 2],
      [6, 3],
    ],
    [
      [14.2, 2.4],
      [6, 0],
    ],
    [
      [13, -3],
      [5, 3],
    ],
    [
      [6, 3],
      [17.5, 1],
    ],
    [
      [18, 9.7],
      [24, -9],
    ],
    [
      [-4.3, 5.6],
      [14.5, 3.6],
    ],
  ] as [Point, Point][]) {
    const sim = await createSim(city.world, ['p'], 'runner')
    const a = sim.state.players.p,
      m = sim.state.zombies.find((b) => b.kind === 'runner')!
    const put = (b: typeof a | typeof m, q: Point) => {
      const [x, z] = p(...q)
      Object.assign(b, { x, z, y: sim.ground(x, z), inside: '', roof: '' })
    }
    put(a, stand)
    put(m, from)
    m.alert = 30
    sim.state.zombies = [m]
    let t = 0
    while (a.hp === 100 && t < 2400) {
      m.alert = 30
      sim.step()
      t++
    }
    assert.ok(a.hp < 100, 'never reached ' + stand + ' from ' + from + ', last at ' + inCounty(m.x, m.z))
  }
})
