import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { pfluger } from '../src/pflugerPlan'
import { pflugerBridge } from '../src/pfluger'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)

// Carry the actual previous foot height through each bend. Resetting it from the
// profile every frame would hide changes to the wrong level at a crossing.
function walk(
  path: number[][],
  start: number,
  check: (x: number, z: number, y: number, profile: number) => void
) {
  let y = start
  for (let j = 1; j < path.length; j++) {
    const [x, z, h = 0] = path[j - 1],
      [a, b, k = 0] = path[j]
    const n = Math.ceil(Math.hypot(a - x, b - z) / 0.16)
    for (let i = j === 1 ? 0 : 1; i <= n; i++) {
      const t = i / n,
        u = x + t * (a - x),
        v = z + t * (b - z)
      const floor = city.ground(u, v, y)
      assert.ok(!city.blocked(u, v) && !city.wet(u, v), [u, v, floor].join())
      if (i) assert.ok(Math.abs(y - floor) < 0.16, [u, v, y, floor].join())
      check(u, v, floor, h + t * (k - h))
      y = floor
    }
  }
}

test('Butler Trail remains below South First and both banks of Pfluger in either direction', () => {
  for (const { path, limit } of [
    {
      path: [
        [-787.8, 1422.8],
        [-795, 1418.3],
        [-802.4, 1414.3],
        [-810, 1410.8],
        [-817.7, 1407.7],
      ],
      limit: 3,
    },
    {
      path: [
        [-1552.2, 1127.2],
        [-1559.7, 1122.7],
        [-1577.4, 1110.3],
        [-1584.1, 1106.1],
        [-1598.6, 1098.3],
        [-1603.6, 1095],
        [-1608.2, 1091],
      ],
      limit: 5.5,
    },
    {
      path: [
        [-1483.7, 931.1],
        [-1486.7, 933.3],
        [-1490.1, 934.2],
        [-1493.1, 934.2],
        [-1494.4, 934.6],
        [-1495.4, 935.5],
        [-1496.4, 937.5],
      ],
      limit: 5,
    },
    {
      path: [
        [-1499.6, 946.5],
        [-1493.2, 948],
        [-1486.8, 949],
        [-1479.8, 949.6],
        [-1474.9, 950.5],
        [-1470.2, 951.9],
        [-1465.5, 953.8],
        [-1462, 955.6],
      ],
      limit: 3.5,
    },
  ]) {
    for (const p of [path, path.slice().reverse()])
      walk(p, limit - 1.5, (x, z, y) => {
        assert.ok(y > 0 && y < limit, [x, z, y].join())
      })
  }
  assert.ok(Math.abs(city.ground(-803.14, 1413.96, 8.5) - 9.32) < 0.06)
})

test('all branches of Pfluger share a deck at the five measured junctions', () => {
  for (const [x, z, y, ...ids] of [
    [-1553.7, 1064.6, 8.89, 'main', 'south'],
    [-1507.4, 998.4, 9.49, 'main', 'east'],
    [-1493, 959.5, 9.98, 'main', 'tie'],
    [-1483.5, 963.8, 10.05, 'tie', 'stairs'],
    [-1477.4, 967.2, 10.03, 'tie', 'east', 'spiral'],
  ] as const) {
    for (const id of ids) {
      const track = pfluger.find((t) => t.id === id)
      assert.ok(
        track?.points.some(([u, v, h]) => Math.hypot(u - x, v - z, h - y) < 0.1),
        [x, z, id].join()
      )
    }
    assert.ok(Math.abs(city.ground(x, z, y) - y) < 0.1, [x, z, y].join())
  }
})

test('walk every Pfluger span, ramp and stair in both directions without switching layers', () => {
  for (const { id, points } of pfluger) {
    for (const p of [points, points.slice().reverse()])
      walk(p, p[0][2], (x, z, y, profile) => {
        assert.ok(Math.abs(y - profile) < 0.12, [id, x, z, y, profile].join())
      })
  }
})

test('Pfluger mesh supports the walking surface across the deck, including both spiral layers', () => {
  const g = new Batch()
  pflugerBridge(g, new Batch(), pfluger)
  const mesh = g.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  function probe(x: number, z: number, y: number, tolerance: number) {
    const floor = city.ground(x, z, y)
    ray.ray.origin.set(x, 20, z)
    const hits = ray.intersectObject(mesh).map((hit) => hit.point.y)
    const label = [x, z, y, floor, ...hits].join()
    assert.ok(Math.abs(floor - y) < tolerance, label)
    assert.ok(
      hits.some((h) => Math.abs(h - floor) < tolerance),
      label
    )
    assert.ok(
      hits.every((h) => h < floor + 0.2 || h > floor + 1.9),
      label
    )
  }

  // Neither terminal handrail should cut across the continuing trail.
  probe(-1481.224, 949.478, 2.7, 0.13)
  probe(-1495.611, 935.921, 3.97, 0.13)

  // Each pair of layers occupies exactly the same plan coordinates.
  for (const [x, z, lower, upper] of [
    [-1461.03, 948.36, 5.81, 9.17],
    [-1473.33, 936.06, 4.97, 8.33],
    [-1488.29, 939.47, 4.23, 10.21], // ramp under the north span
    [-1486.19, 962.11, 5.62, 10.04], // lower stair landing under the tie
    [-1482.27, 956.79, 2.79, 7.08], // stairs under the spiral
  ]) {
    probe(x, z, lower, 0.08)
    probe(x, z, upper, 0.08)
  }
  // The east end of the bank trail passes below both coils.
  assert.ok(city.ground(-1463.03, 955.07, 2.61) < 3.5)
  probe(-1463.03, 955.07, 6.12, 0.08)
  probe(-1463.03, 955.07, 9.48, 0.08)
  for (const { id, points } of pfluger) {
    const stride = Math.max(1, Math.floor((points.length - 1) / 5))
    for (let i = 1; i < points.length; i += stride) {
      const [x, z, h, w] = points[i - 1],
        [a, b, k, r] = points[i]
      const length = Math.hypot(a - x, b - z)
      for (const side of [-0.24, 0, 0.24]) {
        const d = ((w + r) * side) / 2 / length
        probe(
          (x + a) / 2 - d * (b - z),
          (z + b) / 2 + d * (a - x),
          (h + k) / 2,
          id === 'stairs' ? 0.15 : 0.09
        )
      }
    }
  }
})
