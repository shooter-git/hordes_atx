import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { streetModel } from '../src/streetModels'
import { streetPlan } from '../src/streetSheets'
import { isSecondTower } from '../src/secondTowersPlan'
import { isSeaholmWest } from '../src/seaholmWestPlan'
import { isWestSixth } from '../src/westSixthPlan'
import { parkingSites } from '../src/parkingSites'
import { inAvenue, avenue } from '../src/avenuePlan'
import { pavingSheets } from '../src/sidePaving'
import { decks } from '../src/shoalSpans'
import { westBlocks as sheets } from '../src/westBlocksPaving'
import type { Point, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const group = (id: string) => isSecondTower(id) || isSeaholmWest(id) || isWestSixth(id)
const blocks = world.buildings.filter((b) => group(b.id))
const area = (p: Point[]) =>
  p.reduce((s, [x, z], i) => {
    const [u, v] = p[(i + 1) % p.length]
    return s + (x * v - z * u) / 2
  }, 0)

test('The western blocks replace 39 City shells, each with its surveyed outline on the ground', () => {
  assert.equal(blocks.length, 39)
  for (const b of blocks) {
    const plates = streetPlan(b.id)!(b)
    const low = plates.filter(([, base]) => base === null)
    assert.ok(low.length, b.id)
    const covered = low.reduce((n, [p]) => n + Math.abs(area(p)), 0)
    assert.ok(Math.abs(covered / Math.abs(area(b.p)) - 1) < 0.02, b.id + ' covers ' + covered)
    for (const [p, base, top] of plates) {
      assert.ok(Math.abs(area(p)) > 1, b.id)
      if (base !== null) assert.ok(top > base, b.id)
      for (const [x, z] of p) assert.ok(Number.isFinite(x + z))
    }
  }
})

for (const b of blocks)
  test('Walls, glass and displays are sound at both distances: ' + b.id, () => {
    const model = streetModel(b.id)!
    const near = new Batch(),
      far = new Batch(),
      light = new Batch(),
      shop = new Batch()
    model.exterior(b, near, city.ground, true, 0.577, light)
    model.exterior(b, far, city.ground, false, 0.577)
    model.displays(b, shop, city.ground)
    const limits = [64000, 26000, 3000, 32000]
    for (const [k, g] of [near, far, light, shop].entries()) {
      assert.ok(
        g.idx.length / 3 <= limits[k],
        ['near', 'far', 'light', 'shop'][k] + ' ' + g.idx.length / 3
      )
      assert.equal(g.pos.length, g.rgb.length)
      assert.equal(g.uv.length * 3, g.pos.length * 2)
      assert.ok(g.pos.every((n) => Number.isFinite(n) && Math.abs(n) < 1700))
    }
    assert.ok(far.idx.length <= near.idx.length, 'far detail')
    // A pane phase that is too large falls out of the shader's range.
    for (const g of [near, far])
      for (let i = 0; i < g.uv.length; i += 2) assert.ok(g.uv[i] < -5000 || g.uv[i] > -1000)
    let panes = 0
    for (const g of [near, far])
      for (let i = 0; i < g.uv.length; i += 2)
        if (g.uv[i] < -5000) {
          assert.equal(Math.floor(g.uv[i + 1] / 128), 1 + Math.floor(0.577 * 65536))
          panes++
        }
    // The open state garage and the old cooling plant have no windows.
    assert.ok(panes > 0 || b.id === '505683' || b.id === '217159', 'no panes')
  })

test('Playable parking decks stay under the roofs that now cover them', () => {
  let count = 0
  for (const site of parkingSites) {
    const b = blocks.find((q) => q.id === site.id)
    if (!b) continue
    count++
    const top = site.base + site.rise * site.levels
    const roof = Math.max(...streetPlan(b.id)!(b).map(([, , h]) => h))
    assert.ok(top < roof + 1.2, [site.id, top, roof].join())
  }
  assert.ok(count >= 8)
})

test('Surveyed walks face up, keep to their panels and stay off the creek decks', () => {
  for (const [id, groups] of Object.entries(sheets)) {
    assert.equal(world.buildings.filter((b) => b.id === id).length, 1)
    for (const { p, i } of groups) {
      assert.ok([...p, ...i].every(Number.isSafeInteger))
      for (let j = 0; j < i.length; j += 3) {
        const [a, b, c] = [i[j] * 2, i[j + 1] * 2, i[j + 2] * 2]
        assert.ok((p[b] - p[a]) * (p[c + 1] - p[a + 1]) < (p[b + 1] - p[a + 1]) * (p[c] - p[a]))
        const [x, z] = avenue((p[a] + p[b] + p[c]) / 300, (p[a + 1] + p[b + 1] + p[c + 1]) / 300)
        for (const deck of decks) {
          const [s, d] = deck.local(x, z)
          const [from, to] = deck.span.open
          assert.ok(!(s > from + 0.1 && s < to - 0.1 && Math.abs(d) < deck.walkway(s)[1] - 0.1), id)
        }
      }
    }
  }
})

test('Second and Third Street walks are paved from the kerb to the shopfronts', () => {
  const walk = new Batch(),
    lots = new Batch()
  pavingSheets(world.buildings, walk, lots, city.ground, sheets, 692, 0.1)
  const mesh = new MeshBVH(walk.geo())
  for (const [u, v] of [
    [-460, 1208.2],
    [-545, 1208.4],
    [-560, 1100.4],
    [-460, 1100.4],
  ]) {
    const [x, z] = avenue(u, v),
      y = city.ground(x, z)
    const hit = mesh.raycastFirst(new Ray(new Vector3(x, y + 2, z), new Vector3(0, -1, 0)), DoubleSide)
    assert.ok(hit && Math.abs(hit.point.y - y - 0.1) < 0.12, [u, v, hit?.point.y, y].join())
    assert.ok(!city.blocked(x, z, 0.3), inAvenue(x, z).join())
  }
})
