import { within } from '../src/city'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Raycaster, MeshBasicMaterial, Mesh } from 'three'
import { Batch } from '../src/mesh'
import { inAvenue } from '../src/avenuePlan'
import { antonioWest, allanCanopy } from '../src/antonioWest'
import {
  allan,
  kleberg,
  bungalow,
  carriage,
  office505,
  laneRoof,
  antonioSign,
  antonioGround,
  antonioPosts,
  allanPorch,
  bungalowPorch,
  klebergPorch,
  courtTrees,
  isAntonioWest,
  antonioWestPlates,
} from '../src/antonioWestPlan'
import { city, checkBlocks, pos, down } from './lavacaChecks'

checkBlocks(
  {
    [office505]: [
      [-562, 141, 37.697],
      [-544.9, 141, 36.92],
      [-556, 149, 40.31],
      [-560, 143, 39.16],
    ],
    [kleberg]: [
      [-522, 130, 33.11],
      [-507, 129, 36.33],
    ],
    [bungalow]: [],
    [laneRoof]: [[-511, 175, 36.54]],
    [carriage]: [],
    [allan]: [
      [-531, 195, 33.49],
      [-532, 219, 33.28],
      [-520, 201, 45.23],
    ],
  },
  {
    [office505]: [1130, 2280, 0],
    [kleberg]: [820, 2380, 0],
    [bungalow]: [345, 1050, 0],
    [laneRoof]: [80, 173, 0],
    [carriage]: [255, 635, 0],
    [allan]: [1520, 3500, 0, 352.204508407],
  },
  isAntonioWest,
  antonioWestPlates,
  antonioWest,
  () => {},
  (id, hit) => {
    if (id === allan) {
      assert.ok(hit(-515.4, 190.86) > 42.6)
      for (const tree of courtTrees) assert.equal(hit(...inAvenue(...tree)), undefined)
      assert.equal(hit(-519.5, 210.4, 33.9), undefined)
    }
    if (id === bungalow) assert.ok(hit(-512.2, 164) > 40)
    if (id === carriage) assert.ok(hit(-533, 178) > 34.3)
    if (id === kleberg) assert.ok(hit(-513.18, 131) > 42.81)
  }
)
test('Winter tent spans the open courtyard, except for the two surveyed tree openings', () => {
  const b = city.world.buildings.find((b) => b.id === allan)!
  const g = new Batch()
  allanCanopy(b, g)
  const fabric = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
    ray = new Raycaster()
  const hit = (u: number, v: number) => {
    ray.set(pos(u, v, 66), down)
    return ray.intersectObject(fabric)[0]?.point.y
  }
  for (const p of courtTrees) {
    const [u, v] = inAvenue(...p)
    for (let j = 0; j < 12; j++) {
      const a = (Math.PI * j) / 6
      assert.equal(hit(u + 1.08 * Math.cos(a), v + 1.08 * Math.sin(a)), undefined)
      assert.ok(hit(u + 1.35 * Math.cos(a), v + 1.35 * Math.sin(a)) > 34.96)
    }
  }
  assert.ok(Math.abs(hit(-519.29, 210.78) - 36.79) < 0.005)
  const [, min, max] = antonioWestPlates(b)[1]
  assert.equal(min, 34.96)
  assert.equal(max, 36.79)
  const blank = new Batch()
  allanCanopy(
    city.world.buildings.find((b) => b.id === kleberg)!,
    blank
  )
  assert.equal(blank.idx.length, 0)
  fabric.geometry.dispose()
  fabric.material.dispose()
})
test('Office numbers follow the strip outside the eastern walk', () => {
  assert.equal(antonioSign.length, 5)
  for (const [j, p] of antonioSign.entries()) {
    const [u, v] = inAvenue(...p)
    assert.ok(Math.abs(u + 546.02) < 0.005 && Math.abs(v - (121.3 + j * 0.5)) < 0.005)
    assert.equal(within(...p, city.world.buildings.find((b) => b.id === office505)!.p, 0.27), false)
  }
})
test('Walkable thresholds match every stair tread, including the downhill Kleberg flight', () => {
  for (const [id, porch, count] of [
    [allan, allanPorch, 24],
    [kleberg, klebergPorch, 2],
    [bungalow, bungalowPorch, 2],
  ] as const) {
    const b = city.world.buildings.find((b) => b.id === id)!
    const { p, u, v, door, depth, n, run, y, rise } = porch
    const batch = new Batch()
    antonioWest(b, batch, city.ground, true)
    const mesh = new Mesh(batch.geo(), new MeshBasicMaterial({ side: DoubleSide })),
      ray = new Raycaster()
    for (let k = 0; k <= n; k++) {
      const d = k ? depth + ((k - 0.5) * run) / n : 0.4
      const x = p[0] + u * door - v * d,
        z = p[1] + v * door + u * d
      ray.ray.origin.set(x, y + 0.5, z)
      ray.ray.direction.copy(down)
      const top = ray.intersectObject(mesh)[0].point.y
      assert.ok(Math.abs(top - y + rise * k) < 0.001)
      assert.ok(Math.abs(top - antonioGround(x, z, 0)) < 0.001)
    }
    const posts = antonioPosts(b)
    assert.ok(posts.length > count)
    for (const [x, z, r] of posts.slice(0, count)) {
      assert.ok(r > 0.1 && r < 0.2)
      ray.ray.origin.set(x - v * 0.52, y + 0.534, z + u * 0.52)
      ray.ray.direction.set(v, 0, -u)
      assert.ok(ray.intersectObject(mesh)[0]?.distance < 0.82, [x, z].join())
    }
    const { centre, stair, width } = porch
    const blocked = (t: number, d: number) =>
      posts.some(([X, Z, r]) => Math.hypot(X - p[0] - u * t + v * d, Z - p[1] - v * t - u * d) < r + 0.35)
    for (let i = 0; i <= 30; i++) {
      const k = i / 30
      assert.equal(blocked(door, k * (depth + run)), false)
      for (const s of [-1, 1]) {
        assert.ok(blocked(centre + (s * width) / 2, k * depth))
        assert.ok(blocked(door + (s * stair) / 2, depth + k * run))
        assert.ok(blocked((centre + (s * width) / 2) * k + (door + (s * stair) / 2) * (1 - k), depth))
      }
    }
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})
