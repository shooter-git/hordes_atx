import { stackExterior } from '../src/guadStack'
import { secondWestExterior } from '../src/secondWest'
import { fourthEastExterior } from '../src/fourthEast'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { icon } from '../src/landmarks'
import { Batch } from '../src/mesh'
import { seaholm } from '../src/seaholm'
import { riverTower } from '../src/river'
import type { World } from '../src/world'

test('only upright glazing carries the night lighting grid on all eight tower crowns', () => {
  const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const checked: string[] = []
  for (const b of w.buildings) {
    const g = new Batch()
    if (b.id === '125542') seaholm(b, 0, g)
    else if (b.id === '681625') riverTower(b, 0, g)
    else if (b.landmark === 'austonian') secondWestExterior(b, g, () => 13.04, true)
    else if (b.landmark === 'frost') fourthEastExterior(b, g, () => 16.86, true)
    else if (b.landmark === 'sixth') stackExterior(b, g, () => 18.58525, true)
    else if (b.landmark) icon(b, 0, 0, 0, g, new Batch())
    else continue
    assert.equal(g.uv.length * 3, g.pos.length * 2)
    let tagged = 0
    for (let k = 0; k < g.idx.length; k += 3) {
      const ids = g.idx.slice(k, k + 3)
      const lit = ids.filter((j) => g.uv[2 * j] < -5000)
      if (!lit.length) continue
      assert.equal(lit.length, 3)
      const y = ids.map((j) => g.pos[j * 3 + 1])
      const v = ids.map((j) => g.uv[j * 2 + 1])
      const u = ids.map((j) => g.uv[j * 2])
      assert.ok(Math.max(...y) - Math.min(...y) > 1)
      assert.ok(Math.max(...v) > Math.min(...v) && Math.max(...u) > Math.min(...u))
      tagged++
    }
    if (tagged) checked.push(b.landmark ?? b.id)
  }
  assert.deepEqual(checked.sort(), [
    '125542',
    '681625',
    'austonian',
    'block185',
    'frost',
    'independent',
    'sixth',
    'waterline',
  ])
})
