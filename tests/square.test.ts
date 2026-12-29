import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import { greatWalk, half, mouths, seatLine, walkOffset } from '../src/greatWalk'
import furniture from '../src/data/furniture.json'
import { crowns, keepCityTree, crownMask } from '../src/canopy'
import garden from '../src/data/gardens.json'
import square from '../src/data/square.json'
import type { World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
test('Capitol crowns keep mapped paths and the open court clear', () => {
  const ids = crowns.map((p) => p[4]).filter(Boolean)
  assert.equal(new Set(ids).size, 173)
  assert.equal(crowns.length - ids.length, 80)
  assert.equal(square.remove.length, 3)
  for (const [x, z] of square.remove) assert.ok(!keepCityTree([x, z]))
  for (const [k, [x, z, h, width]] of crowns.entries()) {
    assert.ok(h > 4 && h < 32 && width >= 1.6 && width <= 7)
    assert.ok(Math.hypot(x - 10.06, z + 132.18) >= 23)
    for (const [u, v] of crowns.slice(0, k)) assert.ok(Math.hypot(x - u, z - v) >= 4)
    for (const { p, paving, w } of garden.paths) {
      const line = paving ?? p
      for (let j = 1; j < line.length; j++) {
        const [a, b] = line[j - 1],
          [c, d] = line[j]
        if (
          x < Math.min(a, c) - 5 ||
          x > Math.max(a, c) + 5 ||
          z < Math.min(b, d) - 5 ||
          z > Math.max(b, d) + 5
        )
          continue
        const dx = c - a,
          dz = d - b
        const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
        assert.ok(Math.hypot(x - a - dx * t, z - b - dz * t) > w / 2 + 0.7)
      }
    }
  }
})
test('the Great Walk follows all nine stations and crosses the grade without gaps', () => {
  const g = new Batch()
  greatWalk(g, city.ground)
  const mesh = g.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const c = Math.cos(0.32),
    s = Math.sin(0.32)
  assert.equal(square.walk.length, 9)
  for (const [x, z] of square.walk) {
    const depth = -(x + 33) * s + (z - 2) * c
    assert.ok(Math.abs(walkOffset(depth) - ((x + 33) * c + (z - 2) * s)) < 0.001)
  }
  for (let i = 0; i < 325; i++) {
    const d = 50.9 + i * 0.5
    for (const side of [-half + 0.05, 0, 2.1, half - 0.05]) {
      const u = walkOffset(d) + side
      const x = -33 + c * u - s * d,
        z = 2 + s * u + c * d
      ray.ray.origin.set(x, 58, z)
      const y = ray.intersectObject(mesh)[0]?.point.y
      assert.ok(
        y > city.ground(x, z) + 0.04 && y < city.ground(x, z) + 0.19,
        JSON.stringify({ x, z, d, y })
      )
    }
  }
})
/** Metres down the Great Walk and across it, for a point of the map. */
function onWalk(x: number, z: number) {
  let best = { d: Infinity, along: 0, across: 0 },
    before = 0
  for (let j = 1; j < square.walk.length; j++) {
    const [a, b] = square.walk[j - 1],
      l = Math.hypot(square.walk[j][0] - a, square.walk[j][1] - b),
      u = (square.walk[j][0] - a) / l,
      v = (square.walk[j][1] - b) / l,
      f = Math.max(0, Math.min(l, (x - a) * u + (z - b) * v)),
      d = Math.hypot(x - a - f * u, z - b - f * v)
    if (d < best.d) best = { d, along: before + f, across: (x - a) * v - (z - b) * u }
    before += l
  }
  return best
}
test('the kerbs of the Great Walk stand up but where a path comes in', () => {
  const g = new Batch()
  greatWalk(g, city.ground)
  const mesh = g.mesh(),
    ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  const c = Math.cos(0.32),
    s = Math.sin(0.32)
  for (let d = 51.5; d < 212; d += 0.4)
    for (const side of [-1, 1]) {
      const u = walkOffset(d) + side * (half + 0.1),
        x = -33 + c * u - s * d,
        z = 2 + s * u + c * d
      ray.ray.origin.set(x, 58, z)
      const up = ray.intersectObject(mesh)[0].point.y - city.ground(x, z),
        { along } = onWalk(x, z)
      const edges = [2.3, 156.6, ...mouths.flatMap((m) => [m - 1.3, m + 1.3])]
      if (edges.some((e) => Math.abs(e - along) < 0.1)) continue
      const level = along < 2.3 || along > 156.6 || mouths.some((m) => Math.abs(m - along) < 1.3)
      assert.ok(level ? up < 0.16 : up > 0.2 && up < 0.27, `${along} ${up}`)
    }
  // Every path the maps bring to the walk finds the kerb lowered.
  let seen = 0
  for (const { id, p, paving } of garden.paths) {
    if (id === 25795452) continue
    const line = paving ?? p
    for (let j = 1; j < line.length; j++) {
      const n = Math.ceil(Math.hypot(line[j][0] - line[j - 1][0], line[j][1] - line[j - 1][1]) / 0.1)
      for (let k = 0; k <= n; k++) {
        const at = onWalk(
          line[j - 1][0] + ((line[j][0] - line[j - 1][0]) * k) / n,
          line[j - 1][1] + ((line[j][1] - line[j - 1][1]) * k) / n
        )
        if (Math.abs(at.d - half - 0.1) > 0.06) continue
        seen++
        assert.ok(at.along < 2.3 || at.along > 156.6 || mouths.some((m) => Math.abs(m - at.along) < 0.4), `${id} ${at.along}`)
      }
    }
  }
  assert.ok(seen >= 8, String(seen))
})
test('the seats of the Great Walk stand in facing pairs with their backs to the kerbs', () => {
  const seats = furniture.bench.map(([x, z]) => onWalk(x, z)).filter(({ d }) => d < 5 && d > 1)
  assert.equal(seats.length, 12)
  for (const { along, across } of seats) {
    assert.ok(Math.abs(Math.abs(across) - seatLine) < 0.03, `${along} ${across}`)
    const other = seats.filter((s) => s.across * across < 0 && Math.abs(s.along - along) < 0.05)
    assert.equal(other.length, 1, String(along))
    // The back rest reaches 0.3 m behind the middle and stays clear of the kerb.
    assert.ok(Math.abs(across) + 0.3 < half)
    for (const m of mouths) assert.ok(Math.abs(m - along) > 2.2, `a seat before a path at ${m}`)
  }
  for (const [x, z] of furniture.bin) {
    const { d, across } = onWalk(x, z)
    if (d < 5) assert.ok(Math.abs(Math.abs(across) - seatLine) < 0.03)
  }
})
test('tree shade has three height bands, root occlusion and clear margins', () => {
  const map = crownMask()
  const { data, width, height } = map.image
  assert.ok(data)
  const hits = [0, 0, 0, 0]
  for (let k = 0; k < data.length; k++)
    if (data[k]) {
      const x = (k >> 2) % width,
        y = Math.floor((k >> 2) / width)
      assert.ok(x > 0 && x < width - 1 && y > 0 && y < height - 1)
      hits[k % 4]++
    }
  assert.ok(hits.every((h) => h > 1000))
  map.dispose()
})
