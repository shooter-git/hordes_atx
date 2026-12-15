import { coarseIndices } from '../src/terrainBands'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { City, within } from '../src/city'
import { academicHall } from '../src/academicHall'
import {
  refineCampus,
  equipment,
  campusPaving,
  aprons,
  westMall,
  halls,
  courtPaths,
  campusTrees,
  isHall,
  openWalk,
} from '../src/hallsPlan'
import { universityPoint } from '../src/universityPlan'
import { shops } from '../src/storefront'
import { createSim } from '../src/sim'
import type { World, Building, Point } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const sites = world.buildings.filter((b) => isHall(b.id))
function datum(b: Building) {
  const mid = (k: number) => (Math.min(...b.p.map((p) => p[k])) + Math.max(...b.p.map((p) => p[k]))) / 2
  return city.ground(mid(0), mid(1))
}
function area(p: number[][]) {
  return (
    Math.abs(
      p.reduce((sum, [x, z], i) => {
        const [a, b] = p[(i + 1) % p.length]
        return sum + x * b - z * a
      }, 0)
    ) / 2
  )
}
function build(b: Building, near = true) {
  const g = new Batch()
  assert.ok(academicHall(b, g, datum(b), city.ground, near))
  return g
}
const lot = (id: string) => sites.find((b) => b.id === id)!
test('24 roof sections cover ten City lots except the surveyed Welch court', () => {
  assert.equal(sites.length, 10)
  assert.equal(halls.length, 24)
  let total = 0
  for (const b of sites) {
    const parts = halls.filter((p) => p.key === b.id)
    const projected = parts.reduce((sum, p) => sum + area(p.ring), 0)
    assert.ok(Math.abs(area(b.p) - projected - (b.id === '507353' ? 1379.1 : 0)) < 0.06, b.id)
    for (const p of parts)
      if (p.sheets.length)
        assert.ok(Math.abs(area(p.ring) - p.sheets.reduce((a, s) => a + area(s.p), 0)) < 0.05)
    const peak =
      ({ 466687: 26, 699570: 22.5, 487501: 21.25 } as Record<string, number>)[b.id] ??
      Math.max(...parts.map((p) => p.h))
    for (const near of [false, true]) {
      const g = build(b, near)
      if (near) total += g.idx.length / 3
      let high = -Infinity
      for (let i = 1; i < g.pos.length; i += 3) high = Math.max(high, g.pos[i])
      assert.ok(Math.abs(high - datum(b) - peak) < 0.02, b.id)
    }
  }
  assert.ok(total < 80000)
  const extra = new Batch()
  shops(sites, city.ground, extra, world)
  assert.equal(extra.idx.length, 0)
  const [x, z] = universityPoint(52.293, -131.242)
  const ray = new Raycaster(new Vector3(x, 100, z), new Vector3(0, -1, 0))
  const painter = lot('466687')
  assert.ok(Math.abs(ray.intersectObject(build(painter).mesh())[0].point.y - datum(painter) - 26) < 0.03)
})
test('the six campus thresholds meet the grade of their own facade', () => {
  for (const [style, edge] of [
    ['library', 1],
    ['painter', 4],
    ['garrison', 5],
    ['hogg', 1],
    ['welch', 12],
    ['gebauer', 14],
  ] as const) {
    const part = halls.find(
      (h) =>
        h.style === style &&
        h.outside.includes(edge) &&
        (style !== 'painter' ||
          Math.hypot(h.p[edge][0] - h.p[edge + 1][0], h.p[edge][1] - h.p[edge + 1][1]) > 45)
    )!
    const [x, z] = part.ring[edge],
      [X, Z] = part.ring[(edge + 1) % part.ring.length],
      L = Math.hypot(X - x, Z - z)
    const a = (x + X) / 2,
      b = (z + Z) / 2
    const pos = build(lot(part.key)).pos
    for (const s of [-1, 1]) {
      const u = a + (s * 1.9 * (X - x) - 0.084 * (Z - z)) / L,
        v = b + (s * 1.9 * (Z - z) + 0.084 * (X - x)) / L
      let gap = Infinity
      for (let i = 0; i < pos.length; i += 3)
        if (Math.hypot(pos[i] - u, pos[i + 2] - v) < 0.001)
          gap = Math.min(gap, Math.abs(pos[i + 1] - city.ground(a, b)))
      assert.ok(gap < 0.13, style + ' ' + gap)
    }
  }
})
test('mapped campus tree trunks and walks clear the walls at player radius', () => {
  assert.equal(campusTrees.length, 123)
  for (const p of campusTrees) assert.ok(!city.blocked(...p, 0.5))
  assert.equal(courtPaths.length, 164)
  for (const path of courtPaths) {
    for (let i = 1; i < path.p.length; i++) {
      const [x, z] = path.p[i - 1],
        [X, Z] = path.p[i],
        n = Math.ceil(Math.hypot(X - x, Z - z) * 10)
      for (let j = 0; j <= n; j++)
        assert.ok(!city.blocked(x + ((X - x) * j) / n, z + ((Z - z) * j) / n, 0.35), String(path.id))
    }
  }
})
const walk = (id: number) => courtPaths.find((c) => c.id === id)!.p
test('the covered Welch walk opens below the cross wing and the court opens to the sky', () => {
  const mesh = build(lot('507353')).mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, 1, 0))
  const [, a, b] = walk(865876282)
  const at = (p: Point, h: number) => ({ ...city.pos(...p), y: city.ground(...p) + h })
  assert.ok(city.visible(at(a, 1.7), at(b, 1.7)))
  assert.ok(!city.visible(at(a, 7), at(b, 7)))
  assert.ok(city.blocked(...universityPoint(111, -78)))
  for (let i = 2; i <= 16; i++) {
    const u = a[0] + ((b[0] - a[0]) * i) / 18,
      v = a[1] + ((b[1] - a[1]) * i) / 18
    assert.ok(within(u, v, openWalk))
    ray.ray.origin.set(u, city.ground(u, v), v)
    const height = ray.intersectObject(mesh)[0]?.distance
    assert.ok(height > 2.9 && height < 5.5)
  }
  const [x, z] = universityPoint(150, -101)
  ray.ray.origin.set(x, city.ground(x, z), z)
  assert.ok(!city.blocked(x, z))
  assert.equal(ray.intersectObject(mesh).length, 0)
})
test('a visitor walks through Welch and returns along the same steps using movement commands', async () => {
  const sim = await createSim(world, ['visitor'])
  const { state } = sim
  state.zombies = []
  const p = state.players.visitor
  const route = [
    ...walk(147365564),
    ...walk(865876282),
    ...walk(573368337),
    ...walk(147365547),
    ...walk(147365576),
    ...walk(147365578).slice().reverse(),
  ]
  Object.assign(p, sim.pos(...route[0]))
  const start = p.y
  for (const path of [route, route.slice().reverse()]) {
    for (const [x, z] of path) {
      let limit = 450
      while (Math.hypot(p.x - x, p.z - z) > 0.04 && limit-- > 0) {
        sim.step({ visitor: { yaw: Math.atan2(x - p.x, p.z - z), forward: 1 } })
      }
      assert.ok(limit > 0, 'stuck approaching ' + x + ',' + z)
    }
    if (path === route) assert.ok(start - p.y > 2.5)
  }
  assert.ok(Math.abs(start - p.y) < 0.06)
  assert.ok(state.tick > 1700 && state.tick < 2300)
})

test('distant terrain preserves the 10 m DEM under the campus paving and Welch stairs', () => {
  const { x, z, cols, rows, step } = world.terrain
  assert.equal(step, 10)
  const fine = new Set<number>()
  for (let r = 0; r < rows - 1; r += 24)
    for (let c = 0; c < cols - 1; c += 24) {
      const at = (i: number, j: number) => refineCampus(x + (c + i) * step, z + (r + j) * step)
      const dx = Math.min(24, cols - c - 1),
        dz = Math.min(24, rows - r - 1)
      const ids = coarseIndices(dx, dz, at)
      for (let k = 0; k < ids.length; k += 3) {
        const tri = ids.slice(k, k + 3)
        const a = tri.map((t) => t % (dx + 1)),
          b = tri.map((t) => Math.floor(t / (dx + 1)))
        if (Math.max(...a) - Math.min(...a) !== 1 || Math.max(...b) - Math.min(...b) !== 1) continue
        const i = Math.min(...a),
          j = Math.min(...b)
        if (at(i - (i % 3), j - (j % 3))) fine.add((r + j) * cols + c + i)
      }
    }
  assert.ok(fine.size < 2100)
  for (const p of [westMall, ...aprons, ...campusPaving.map((p) => p.p), ...courtPaths.map((r) => r.p)])
    for (const [a, b] of p) {
      const cell = Math.floor((b - z) / step) * cols + Math.floor((a - x) / step)
      assert.ok(fine.has(cell))
    }
})

test('Flawn roof and four enclosures meet their separate surveyed levels in both meshes', () => {
  const b = lot('699570'),
    height = datum(b)
  const plane = halls.find((h) => h.key === b.id)!
  assert.equal(plane.h, 18.5)
  const boxes = equipment.filter((r) => r.way >= 1549749279)
  assert.deepEqual(
    boxes.map((b) => b.h),
    [22.5, 21.5, 22.5, 21.5]
  )
  for (const near of [false, true]) {
    const mesh = build(b, near).mesh()
    const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
    for (const box of boxes) {
      const p = box.p.reduce(([x, z], [a, d]) => [x + a / box.p.length, z + d / box.p.length], [0, 0])
      const [x, z] = universityPoint(p[0], p[1])
      ray.ray.origin.set(x, height + 50, z)
      assert.ok(Math.abs(ray.intersectObject(mesh)[0]?.point.y - height - box.h) < 0.001)
    }
    let clear = 0
    for (let x = -180; x < 10; x += 4)
      for (let z = -100; z < 50; z += 4) {
        const [u, v] = universityPoint(x, z)
        if (!within(u, v, plane.ring)) continue
        ray.ray.origin.set(u, height + 50, v)
        const hit = ray.intersectObject(mesh)[0]
        if (Math.abs(hit?.point.y - height - 18.5) < 0.001) clear++
      }
    assert.ok(clear > 80)
  }
})
