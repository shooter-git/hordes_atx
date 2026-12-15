import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import type { World } from '../src/world'
import { colorado, shoal, monarch, marketTower } from '../src/marketTowers'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
city.addAccess()

for (const [id, ft, floors] of [
  [colorado, 446, 32],
  [shoal, 387, 29],
  [monarch, 323, 29],
] as const) {
  test(
    'exterior ' + id + ' keeps its mapped base, roof height and window rows at both detail settings',
    () => {
      const b = world.buildings.find((o) => o.id === id)!
      assert.equal(
        city.access.some((a) => a.id === id),
        false
      )
      let far: number[] = []
      for (const near of [false, true]) {
        const walls = new Batch(),
          trim = new Batch(),
          attrs: number[] = []
        marketTower(b, 12, () => 12, near, walls, trim, attrs, 0.5)
        for (const [i, [x, z]] of b.p.entries())
          assert.deepEqual(walls.pos.slice(i * 12, i * 12 + 3), [x, 12, z])
        const stride = b.p.length * 8
        let levels = 0
        for (let i = 0; i < walls.uv.length; i += stride) levels += walls.uv[i + 5] - walls.uv[i + 1]
        assert.equal(levels, floors)
        assert.equal(attrs.length, (2 * walls.pos.length) / 3)
        assert.ok(attrs.every((n, i) => (i % 2 === 0 ? Number.isFinite(n) : n === 0.5)))
        assert.ok(walls.idx.length + trim.idx.length < 3 * 8500)
        for (const g of [walls, trim]) {
          assert.ok(g.pos.every(Number.isFinite))
          assert.ok(g.idx.every((i) => i >= 0 && i < g.pos.length / 3))
          const peak = Math.max(...g.pos.filter((_, i) => i % 3 === 1)) - 12
          assert.ok(Math.abs(peak - ft * 0.3048) < 0.01)
        }
        if (near) assert.deepEqual(walls.pos, far)
        else far = walls.pos
      }
    }
  )
}
