import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { cx, cz, radius, refineCourt, courtCut } from '../src/extensionPlan'
import { coarseIndices } from '../src/terrainBands'
import { lightCourts, northCourt, pavilion } from '../src/extension'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import type { World } from '../src/world'
import survey from '../docs/court-survey.json'
import garden from '../src/data/gardens.json'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
test('north Capitol walk stays level and the sunken court remains open below the rail', () => {
  assert.equal(radius * 2, 18.288)
  const mesh = northCourt(city.ground).mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (let i = 0; i < 80; i++) {
    const a = (Math.PI * i) / 40
    function sample(r: number) {
      const x = cx + r * Math.cos(a),
        z = cz + r * Math.sin(a)
      ray.ray.origin.set(x, 48, z)
      const hit = ray.intersectObject(mesh)[0]
      assert.ok(hit)
      return { y: hit.point.y, blocked: city.blocked(x, z, 0.35), ground: city.ground(x, z) }
    }
    const floor = sample(5),
      balcony = sample(8),
      path = sample(12)
    assert.ok(floor.blocked)
    assert.ok(balcony.blocked)
    assert.ok(Math.abs(floor.y - (25.518 + 0.0179 * 5)) < 0.01)
    assert.ok(Math.abs(balcony.y - 29.96) < 0.001)
    assert.ok(!path.blocked)
    assert.ok(Math.abs(path.ground - 37.2) < 0.01)
    assert.ok(Math.abs(path.ground - path.y) < 0.06)
  }
})

test('court section follows the survey and closes the gallery and upper collar', () => {
  const mesh = northCourt(city.ground).mesh()
  const ray = new Raycaster()
  for (let i = 0; i < 80; i++) {
    const a = ((i + 0.41) * Math.PI) / 40
    const at = (r: number, h: number) => new Vector3(cx + r * Math.cos(a), h, cz + r * Math.sin(a))
    const level = (r: number, up = false) => {
      ray.set(at(r, up ? 26.5 : 42), new Vector3(0, up ? 1 : -1, 0))
      return ray.intersectObject(mesh)[0].point.y
    }
    const inner = level(3.53)
    const outer = level(6.06)
    assert.ok(inner > survey.floor.p10 && inner < survey.floor.median)
    assert.ok(outer > survey.floor.median && outer < survey.floor.p90 + 0.01)
    assert.ok(Math.abs((outer - inner) / 2.53 - 0.0179) < 0.001)
    assert.ok(Math.abs(level(8, true) - 29.5) < 0.01)
    assert.ok(Math.abs(level(8) - survey.gallery.median) < 0.01)
    assert.ok(Math.abs(level(11.5) - survey.walk.median) < 0.03)
    const p = at(10.06, 0),
      q = at(10.14, 0)
    assert.ok(city.blocked(p.x, p.z))
    assert.ok(!city.blocked(q.x, q.z))
  }
})

test('both terrain resolutions leave the same six open raster cells at the Capitol', () => {
  const x = -100,
    z = -240
  for (const fine of [true, false]) {
    const ids = coarseIndices(24, 24, (i, j) => fine || refineCourt(x + 10 * i, z + 10 * j))
    const next = courtCut(ids, 25, x, z)
    assert.equal(ids.length - next.length, 36)
    for (let i = 0; i < next.length; i += 3) {
      const tri = next.slice(i, i + 3)
      const xs = tri.map((k) => x + (k % 25) * 10)
      const zs = tri.map((k) => z + Math.floor(k / 25) * 10)
      assert.ok(
        Math.max(...xs) <= 0 ||
          Math.min(...xs) >= 20 ||
          Math.max(...zs) <= -150 ||
          Math.min(...zs) >= -120
      )
    }
  }
})

test('eight raised skylights block movement and six pavilions match their surveyed crests', () => {
  const g = new Batch()
  lightCourts(g, city.ground)
  assert.equal(garden.courts.length, 8)
  const mesh = g.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (const c of garden.courts) {
    const x = c.p.reduce((s, p) => s + p[0], 0) / 4,
      z = c.p.reduce((s, p) => s + p[1], 0) / 4
    assert.ok(city.blocked(x, z, 0.01))
    ray.ray.origin.set(x, 48, z)
    const h = ray.intersectObject(mesh)[0].point.y - city.ground(x, z)
    if (c.id === 269078410) assert.ok(Math.abs(h - 1) < 0.095)
    else assert.ok(h > 1.38 && h <= 2.05)
  }
  let count = 0
  for (const b of w.buildings) {
    const g = new Batch()
    if (!pavilion(b, 37, g)) continue
    count++
    const crest = ['590681', '676189'].includes(b.id) ? 45.67 : 42.31
    const [x, z] = b.p.reduce(([x, z], [u, v]) => [x + u / 4, z + v / 4], [0, 0])
    ray.ray.origin.set(x, 48, z)
    assert.ok(Math.abs(ray.intersectObject(g.mesh())[0].point.y - crest) < 0.01)
    assert.equal(Math.max(...g.pos.filter((_, i) => i % 3 === 1)), crest)
  }
  assert.equal(count, 6)
})

test('north garden paving skirts the pavilion walls without moving the source paths', () => {
  const fitted = garden.paths.filter((p) => p.paving)
  assert.equal(fitted.length, 11)
  for (const path of fitted) {
    const p = path.paving!
    assert.equal(p.length, path.p.length)
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1],
        [c, d] = p[i]
      const length = Math.hypot(a - c, b - d)
      assert.ok(length > 0)
      const n = Math.ceil(length * 20)
      for (let j = 0; j <= n; j++) {
        const t = (((length + 0.06) * j) / n - 0.03) / length
        for (const side of [0, -1, 1]) {
          const offset = (side * path.w) / (2 * length)
          const x = a + (c - a) * t + (d - b) * offset,
            z = b + (d - b) * t - (c - a) * offset
          if (Math.hypot(x - cx, z - cz) > 68) continue
          assert.ok(!city.blocked(x, z, 0.35), JSON.stringify({ id: path.id, x, z, side }))
        }
      }
    }
  }
})
