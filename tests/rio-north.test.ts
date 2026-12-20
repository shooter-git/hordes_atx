import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, MeshBasicMaterial, Raycaster, DoubleSide } from 'three'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { within } from '../src/city'
import { rioNorth } from '../src/rioNorth'
import {
  isRioNorth,
  rioNorthPlates,
  rioNorthWalk,
  rioNorthPosts,
  porches,
  shed,
  duplex,
  office,
  craftsman,
  quarters,
} from '../src/rioNorthPlan'
import { city, pos, down, checkBlocks } from './lavacaChecks'
checkBlocks(
  {
    [shed]: [],
    [office]: [
      [-690, 127, 35.61],
      [-679, 132, 35.91],
      [-686, 123, 36.9],
      [-684, 129, 36.84],
      [-694.6, 132, 36.94],
      [-686.1, 136.5, 36.65],
    ],
    [quarters]: [
      [-616.4, 147.35, 38.63],
      [-621.7, 149, 43.69],
      [-639, 166, 43.69],
      [-616, 158, 43.69],
    ],
    [duplex]: [],
    [craftsman]: [],
  },
  {
    [shed]: [22, 125, 0],
    [office]: [690, 2350, 0],
    [quarters]: [1250, 2800, 0],
    [duplex]: [570, 1800, 0, 13.1319383087],
    [craftsman]: [525, 1010, 0, 23.62015],
  },
  isRioNorth,
  rioNorthPlates,
  rioNorth,
  () => {},
  (id, hit) => {
    if (id === quarters) {
      // The north light well must stay open down to the alley-facing return.
      assert.equal(hit(-633.71, 150.12), undefined)
      assert.ok(Math.abs(hit(-633.71, 155.04) - 43.69) < 0.002)
    }
    if (id === shed) assert.ok(hit(-678.2, 157.42) > 28.79)
    if (id === craftsman) {
      assert.ok(hit(-636.65, 131.6) > 31.56)
      assert.ok(hit(-641.3, 128.05) > 31.4)
    }
    if (id === duplex) assert.ok(hit(-651.26, 128.65) > 33.42)
  }
)
for (const plan of porches)
  test(plan.id + ' surveyed front walk reaches the door via treads with protected returns', () => {
    const { id, front, back, door, w, y, n, run, rise, left, right } = plan
    const b = city.world.buildings.find((b) => b.id === id)!
    const g = new Batch()
    rioNorth(b, g, city.ground, true)
    const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
      ray = new Raycaster()
    const blocks = rioNorthPosts(b),
      body = rioNorthPlates(b).filter(([, h]) => h === null)
    const blocked = (u: number, v: number) => {
      const [x, z] = avenue(u, v)
      return (
        body.some(([p]) => within(x, z, p, 0.35)) ||
        blocks.some((o) => Math.hypot(x - o.x, z - o.z) < 0.35 + o.r)
      )
    }
    for (let i = 0; i <= n; i++) {
      const v = i ? front - (run * (i - 0.5)) / n : front + 0.56
      const top = rioNorthWalk(...avenue(door, v), 21)
      assert.ok(Math.abs(top - y + i * rise) < 0.002)
      ray.set(pos(door, v, top + 1.39), down)
      const h = ray.intersectObject(mesh)[0].point.y
      assert.ok(Math.abs(h - top) < 0.005, [v, h, top].join())
    }
    for (let i = 0; i <= 50; i++) {
      const t = i / 50,
        v = front - run + t * (back - 0.44 - front + run)
      assert.ok(!blocked(door, v))
      assert.equal(rioNorthWalk(...avenue(door, v), 100), 100)
      for (const s of [-1, 1]) {
        const u = s < 0 ? left : right,
          x = door + (s * w) / 2
        assert.ok(blocked(x, front - run * t))
        assert.ok(blocked(u + (x - u) * t, front))
        assert.ok(blocked(u, front + (back - front) * t))
      }
    }
    mesh.material.dispose()
    mesh.geometry.dispose()
  })
