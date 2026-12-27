import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import type { World } from '../src/world'
import { streetSheet } from '../src/streetSheets'
import { uptownDisplays, uptownExterior } from '../src/uptown'
import { styleOf } from '../src/uptownLooks'
import { cutOf, uptownPlates, within } from '../src/uptownPlan'
import { beyond, boothId, canopies, pumpColumns, strip } from '../src/eastAvenuePlan'
import { isGone, isNow } from '../src/nowPlan'
import { avenueLevel, levels, refinedCells, avenueTerrain, isRefined } from '../src/eastAvenueLevel'
import { avenuePosts, graveRows, lotCells, lotSheets, roadsideWorks, site, wallRows } from '../src/eastAvenueGround'
import { parkingPoint, parkingSites } from '../src/parkingSites'
import { freewayCell, freewayKind, groundKinds } from '../src/freeway'
import planted from '../src/data/eastAvenueTrees.json'
import { crowns, lines, raster } from '../src/eastAvenuePack'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const blocks = world.buildings.filter((b) => streetSheet(b.id) === 'eastAvenue')
const known = new Set(world.buildings.map((b) => b.id))

const trees = crowns(planted)
test('the freeway strip covers its own buildings once', () => {
  assert.equal(blocks.length + beyond.length, Object.keys(strip).filter((id) => !isNow(id)).length)
  assert.ok(blocks.length > 400, String(blocks.length))
  for (const b of beyond) assert.ok(!known.has(b.id), b.id)
  for (const b of [...blocks, ...beyond]) {
    const row = strip[b.id]
    for (const [p, base, top] of uptownPlates(b)) assert.ok(p.length > 2 && top > (base ?? row.y - 1) && top < row.y + 90, b.id)
  }
})

test('every building draws near and far without broken numbers', () => {
  let near = 0,
    far = 0
  for (const b of [...blocks, ...beyond])
    for (const close of [true, false]) {
      const g = new Batch(),
        light = new Batch()
      uptownExterior(b, g, city.ground, close, 1, light)
      if (close) uptownDisplays(b, light, city.ground)
      for (const q of [g, light]) {
        assert.ok(q.pos.every(Number.isFinite) && q.uv.every(Number.isFinite), b.id)
        assert.ok(q.idx.every((i) => i < q.pos.length / 3), b.id)
      }
      const n = g.idx.length / 3
      assert.ok(n > 0 && n < (close ? 90000 : 9000), [b.id, close, n].join())
      if (close) near += n
      else far += n
    }
  assert.ok(near < 1.6e6 && far < 2.2e5, [near, far].join())
})

test('doors and walls meet the ground: every footing lies at or below the walk', () => {
  for (const b of blocks) {
    const g = new Batch()
    if (canopies.includes(b.id) || styleOf(b).kind === 'shed') continue
    uptownExterior(b, g, city.ground, false, 1, new Batch())
    const low = g.pos.filter((_, i) => i % 3 === 1).reduce((a, y) => Math.min(a, y), Infinity)
    const grade = Math.min(...b.p.map(([x, z]) => city.ground(x, z)))
    assert.ok(low < grade + 0.05, [b.id, low, grade].join())
  }
})

test('cars drive under the pump canopies and stop at their columns', () => {
  for (const id of canopies.filter((id) => !isGone(id))) {
    const b = blocks.find((q) => q.id === id)!
    const [deck, ...columns] = uptownPlates(b)
    assert.ok(deck[1]! - strip[id].y > 3.4, id)
    assert.equal(columns.length, pumpColumns(b).length + +(id === boothId))
  }
})

test('the ground layer fades out at its edges and matches the refined terrain', () => {
  assert.ok(refinedCells > 500)
  let edge = 0
  for (let r = 0; r < levels.rows; r++)
    for (let c = 0; c < levels.cols; c++) {
      const x = levels.x + c * 10,
        z = levels.z + r * 10
      if (isRefined(x + 5, z + 5) === isRefined(x + 15, z + 5)) continue
      edge++
      for (let k = 0; k <= 10; k += 2.5) {
        assert.ok(Math.abs(avenueLevel(x + 9.999, z + k)) < 0.02, [x, z].join())
        assert.ok(Math.abs(avenueLevel(x + 10.001, z + k)) < 0.02, [x, z].join())
      }
    }
  assert.ok(edge > 100)
  const x = Math.floor((levels.x + 700) / 240) * 240 + 20,
    n = 24
  const position: number[] = []
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) position.push(x + i * 10, 0, 500 + j * 10)
  const index: number[] = []
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i; index.push(p, p + n + 1, p + 1, p + n + 1, p + n + 2, p + 1) }
  const cut = avenueTerrain({ x, z: 500, dx: n, dz: n, position, fine: index, coarse: index })!
  const all = [...position, ...cut.xyz]
  let size = 0
  for (let i = 0; i < cut.fine.length; i += 3) {
    const [a, b, c] = cut.fine.slice(i, i + 3).map((k) => [all[k * 3], all[k * 3 + 2]])
    size += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2
  }
  assert.ok(Math.abs(size - (n * 10) ** 2) < 1)
})

test('lots, fences, signs and stones draw on the measured ground', () => {
  let triangles = 0
  for (const key of lotCells) {
    const [a, b] = key.split(',').map((v) => (Number(v) + 0.5) * 240)
    const parts = [new Batch(), new Batch(), new Batch(), new Batch()]
    lotSheets(a, b, parts[0], parts[1], parts[2], city.ground)
    roadsideWorks(a, b, parts[2], parts[3], city.ground, true)
    for (const g of parts) {
      assert.ok(g.pos.every(Number.isFinite), key)
      assert.ok(g.idx.every((i) => i < g.pos.length / 3), key)
      triangles += g.idx.length / 3
    }
  }
  assert.ok(triangles < 900000, String(triangles))
  assert.equal(site.board.length, 5)
  assert.ok(graveRows().length > 500)
})

test('posts and trees stand clear of walls and roads', () => {
  const boxes = [...world.buildings, ...beyond].map((b) => {
    const [xs, zs] = [0, 1].map((k) => b.p.map((q) => q[k]))
    return { b, x: Math.min(...xs), X: Math.max(...xs), z: Math.min(...zs), Z: Math.max(...zs) }
  })
  const under = (x: number, z: number) => boxes.find((q) => x > q.x && x < q.X && z > q.z && z < q.Z && within(x, z, q.b.p))?.b.id
  for (const { x, z } of avenuePosts()) assert.equal(under(x, z), undefined, [x, z].join())
  for (const [x, z] of trees) assert.equal(under(x, z), undefined, [x, z].join())
})

test('walkable garage decks stay under the roofs above them', () => {
  const mine = parkingSites.filter((p) => strip[p.building ?? p.id])
  assert.equal(mine.length, 3)
  for (const p of mine) {
    const plates = uptownPlates(blocks.find((b) => b.id === (p.building ?? p.id))!),
      top = p.base + p.rise * p.levels
    for (let i = 0; i <= 12; i++)
      for (let j = 0; j <= 12; j++) {
        const [x, z] = parkingPoint(p, p.width * (i / 12 - 0.5), 0.5 + ((p.length - 1) * j) / 12)
        const over = plates.filter(([q]) => within(x, z, q)).map((q) => q[2])
        if (over.length) assert.ok(Math.max(...over) > top + 0.03, [p.id, top, Math.max(...over)].join())
      }
  }
})

test('retaining walls stand where the ground really steps, low side to the right', () => {
  assert.ok(site.wall.length > 40)
  let right = 0,
    all = 0
  for (const q of site.wall) {
    const rows = wallRows(q)
    for (const [, , foot, crown] of rows) assert.ok(crown - foot > 0.8 && crown - foot < 6.5, q.slice(0, 2).join())
    const [a, b] = [rows[0], rows[rows.length - 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      m = rows[rows.length >> 1],
      nx = (-(b[1] - a[1]) / l) * 3,
      nz = ((b[0] - a[0]) / l) * 3
    all++
    if (city.ground(m[0] + nx, m[1] + nz) < city.ground(m[0] - nx, m[1] - nz)) right++
  }
  assert.ok(right > all * 0.9, [right, all].join())
})

test('the strip leaves the freeway sheet alone', () => {
  for (let r = 0; r < levels.rows; r++)
    for (let c = 0; c < levels.cols; c++) {
      const x = levels.x + c * 10,
        z = levels.z + r * 10
      if (!freewayCell((x + 2500) / 10, (z + 2400) / 10)) continue
      for (const [u, v] of [[0, 0], [5, 5], [9.9, 2.6], [2.6, 9.9]]) assert.ok(Math.abs(avenueLevel(x + u, z + v)) < 0.02, [x, z].join())
    }
  const paved = (x: number, z: number) => [groundKinds.main, groundKinds.road].includes(freewayKind(x, z) as 1)
  for (const { x, z } of avenuePosts()) assert.ok(!paved(x, z), [x, z].join())
  for (const [x, z] of trees) assert.ok(!paved(x, z), [x, z].join())
})

test('no wing starts above its own roof', () => {
  for (const b of [...blocks, ...beyond]) {
    if (strip[b.id].r || canopies.includes(b.id)) continue
    const plates = uptownPlates(b)
    plates.forEach(([q, , top], i) => {
      // The floor of a court shares its edge with the roofs round it.
      if (cutOf(q)?.floor) return
      for (const at of [q[0], q[Math.floor(q.length / 2)]])
        for (const [p, , under] of plates.slice(1, i)) if (within(at[0], at[1], p)) assert.ok(under < top, [b.id, i, under, top].join())
    })
  }
})

test('packed lines and rasters read back', () => {
  const v = new DataView(new ArrayBuffer(6 + 2 + 5))
  v.setUint16(0, 3, true)
  v.setInt16(2, -20, true)
  v.setInt16(4, 30, true)
  v.setInt8(6, -127)
  v.setInt8(7, 5)
  v.setInt8(8, -128)
  v.setInt16(9, 1500, true)
  v.setInt16(11, -400, true)
  assert.deepEqual(lines(btoa(String.fromCharCode(...new Uint8Array(v.buffer))), 100, 0), [[[98, 3], [85.3, 3.5], [235.3, -36.5]]])
  // The writer's own steps, over rough and flat cells with a gap between.
  const cols = 3, n = 2, cells = [0, 1, 3, 5, 6, 7],
    at = (c: number, j: number, i: number) => ((c * 7 + j * 5 + i * 3) % 11) * (c % 2 ? 11 : 1) - 5,
    known = new Map<string, number>(),
    letter = (c: number) => String.fromCharCode(c + 35 > 91 ? c + 36 : c + 35)
  const miss = cells.flatMap((c) => [0, 1].flatMap((j) => [0, 1].map((i) => {
    const y = Math.floor(c / cols) * n + j, x = (c % cols) * n + i,
      [l, u, d] = [known.get([y, x - 1].join()) ?? 0, known.get([y - 1, x].join()) ?? 0, known.get([y - 1, x - 1].join()) ?? 0]
    known.set([y, x].join(), at(c, j, i))
    return at(c, j, i) - Math.max(Math.min(l, u), Math.min(Math.max(l, u), l + u - d))
  })))
  let text = ''
  for (let i = 0; i < miss.length; ) {
    if (Math.abs(miss[i]) < 5 && Math.abs(miss[i + 1] ?? 9) < 5) text += letter((miss[i++] + 4) * 9 + miss[i++] + 4)
    else text += letter(81) + letter(Math.floor((miss[i] + 4096) / 91)) + letter((miss[i++] + 4096) % 91)
  }
  assert.ok(text.includes(letter(81)))
  for (const [c, own] of raster(cells, cols, n, text)) assert.deepEqual([...own], [at(c, 0, 0), at(c, 0, 1), at(c, 1, 0), at(c, 1, 1)])
})
