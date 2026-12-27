import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import { greatWalk, walkOffset } from '../src/greatWalk'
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
    for (const side of [-3.26, 0, 2.1, 3.26]) {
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
