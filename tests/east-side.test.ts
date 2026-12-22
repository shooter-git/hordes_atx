import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { isRaineyRow, raineyRowPlates, raineyRowPosts, rowCleared } from '../src/raineyRowPlan'
import { raineyRowDisplays, raineyRowExterior } from '../src/raineyRow'
import { isRaineyTower, raineyTowerHeight, raineyTowerPlates } from '../src/raineyTowersPlan'
import { raineyTowerDisplays, raineyTowerExterior } from '../src/raineyTowers'
import { isVenue, venuePlates } from '../src/redRiverPlan'
import { redRiverDisplays, redRiverExterior } from '../src/redRiver'
import { barriers, eastSixthPlates, eastSixthPosts, isEastSixth, rows } from '../src/eastSixthPlan'
import { eastSixthDisplays, eastSixthExterior } from '../src/eastSixth'
import { City } from '../src/city'
import { creekBridge, inPond, isWaterloo, pond, pondLevel, skywalk, waterlooCleared, waterlooDeck, waterlooPlates, waterlooPosts } from '../src/waterlooPlan'
import { waterlooExterior } from '../src/waterloo'
import { arenaId, isWaterlooBlock, waterlooBlockHeight, waterlooBlockPlates } from '../src/waterlooBlocksPlan'
import { waterlooBlockDisplays, waterlooBlockExterior } from '../src/waterlooBlocks'
import { conventionHotelPlates, isConventionHotel } from '../src/conventionHotelsPlan'
import { conventionHotelDisplays, conventionHotelExterior } from '../src/conventionHotels'
import { streetSheet } from '../src/streetSheets'
import type { Building, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
type Ground = (x: number, z: number) => number
type Set = {
  count: number
  matches: (id: string) => boolean
  plates: (b: Building) => ReturnType<typeof raineyTowerPlates>
  exterior: (b: Building, g: Batch, ground: Ground, near: boolean, probe?: number, l?: Batch) => void
  displays?: (b: Building, g: Batch, ground: Ground) => void
  // Level ground for the test, and triangle limits near and far.
  y: number
  near: number
  far: number
}
const sets: Record<string, Set> = {
  'Rainey towers': { count: 18, matches: isRaineyTower, plates: raineyTowerPlates, exterior: raineyTowerExterior, displays: raineyTowerDisplays, y: 9, near: 100000, far: 46000 },
  'Rainey bars': { count: 40, matches: isRaineyRow, plates: raineyRowPlates, exterior: raineyRowExterior, displays: raineyRowDisplays, y: 9, near: 31000, far: 6500 },
  'Waterloo Park': { count: 1, matches: isWaterloo, plates: waterlooPlates, exterior: waterlooExterior, y: 15, near: 28000, far: 3400 },
  'Park blocks': { count: 9, matches: isWaterlooBlock, plates: waterlooBlockPlates, exterior: waterlooBlockExterior, displays: waterlooBlockDisplays, y: 22, near: 60000, far: 20000 },
  'Convention hotels': { count: 2, matches: isConventionHotel, plates: conventionHotelPlates, exterior: conventionHotelExterior, displays: conventionHotelDisplays, y: 10, near: 24000, far: 7500 },
  'East Sixth rows': { count: 7, matches: isEastSixth, plates: eastSixthPlates, exterior: eastSixthExterior, displays: eastSixthDisplays, y: 14.2, near: 60000, far: 5000 },
  'Red River rooms': { count: 10, matches: isVenue, plates: venuePlates, exterior: redRiverExterior, displays: redRiverDisplays, y: 14.5, near: 28000, far: 4600 },
}
const finite = (g: Batch) => {
  assert.ok(g.pos.every(Number.isFinite) && g.uv.every(Number.isFinite))
  assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
}
for (const [name, s] of Object.entries(sets)) {
  const buildings = world.buildings.filter((b) => s.matches(b.id)),
    ground = () => s.y
  test(name + ': records are listed once and their plates face outwards', () => {
    assert.equal(buildings.length, s.count)
    for (const b of buildings) {
      assert.ok(streetSheet(b.id), b.id)
      for (const [ring, base, top] of s.plates(b)) {
        let area = 0
        ring.forEach(([x, z], i) => {
          const [X, Z] = ring[(i + 1) % ring.length]
          area += x * Z - X * z
        })
        assert.ok(area < 0, b.id + ' winds the wrong way')
        assert.ok(top > (base ?? 5), b.id)
      }
    }
    const other = world.buildings.find((b) => !s.matches(b.id))!,
      g = new Batch()
    s.exterior(other, g, ground, true)
    s.displays?.(other, g, ground)
    assert.equal(g.idx.length, 0)
    assert.deepEqual(s.plates(other), [])
  })
  test(name + ': near and distant versions stay inside their budgets', () => {
    const total = { near: 0, far: 0 }
    for (const near of [true, false])
      for (const b of buildings) {
        const g = new Batch(),
          l = new Batch(),
          d = new Batch()
        s.exterior(b, g, ground, near, 0.37, l)
        finite(g)
        finite(l)
        assert.ok(g.idx.length, b.id + ' draws nothing')
        if (!near) assert.equal(l.idx.length, 0)
        else {
          s.displays?.(b, d, ground)
          finite(d)
          total.near += (l.idx.length + d.idx.length) / 3
        }
        // Painted glass carries the light probe of its own building.
        for (let i = 0; i < g.uv.length; i += 2)
          if (g.uv[i] < -5000) assert.equal(Math.floor(g.uv[i + 1] / 128), 1 + Math.floor(0.37 * 65536), b.id)
        total[near ? 'near' : 'far'] += g.idx.length / 3
      }
    console.log(name, total)
    assert.ok(total.near < s.near, `near ${total.near}`)
    assert.ok(total.far < s.far, `far ${total.far}`)
  })
}
test('Every solid roof of the new blocks is drawn at its collision height', () => {
  for (const [name, s] of Object.entries(sets)) {
    if (name === 'Rainey bars' || name === 'Waterloo Park') continue
    for (const b of world.buildings.filter((b) => s.matches(b.id))) {
      const g = new Batch()
      s.exterior(b, g, () => s.y, false)
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
        ray = new Raycaster()
      for (const [ring, , top] of s.plates(b)) {
        const x = ring.reduce((n, p) => n + p[0], 0) / ring.length,
          z = ring.reduce((n, p) => n + p[1], 0) / ring.length
        ray.set(new Vector3(x, 260, z), new Vector3(0, -1, 0))
        const hit = ray.intersectObject(mesh)[0]
        assert.ok(hit && hit.point.y > top - 0.06, `${b.id} at ${top}: ${hit?.point.y}`)
      }
      mesh.geometry.dispose()
    }
  }
})
test('The arena is gone and the later towers have their real heights', () => {
  assert.equal(waterlooBlockHeight(arenaId), 0)
  assert.deepEqual(waterlooBlockPlates(world.buildings.find((b) => b.id === arenaId)!), [])
  assert.equal(raineyTowerHeight('654779'), 113)
  assert.equal(raineyTowerHeight('716378'), 174.65)
  assert.equal(raineyTowerHeight('702890'), 172.8)
  assert.equal(raineyTowerHeight('nothing'), undefined)
})
test('The raised walk and creek bridge are continuous decks that can be passed beneath', () => {
  for (const line of [skywalk, creekBridge])
    for (let i = 1; i < line.length; i++)
      for (let t = 0; t <= 1; t += 0.1) {
        const x = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t,
          z = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t,
          y = waterlooDeck(x, z, 25)
        assert.ok(y !== undefined && Math.abs(y - line[i][2]) < 0.4, [x, z, y].join())
        assert.equal(waterlooDeck(x, z, y - 3), undefined)
        assert.ok(waterlooCleared([x, z]))
      }
  assert.equal(waterlooDeck(300, 300, 25), undefined)
  for (const { x, z } of waterlooPosts()) assert.equal(waterlooDeck(x, z, 25), undefined)
})
test('Posts of the bars stand clear of their own walls and trees keep off the yards', () => {
  const ids = world.buildings.filter((b) => isRaineyRow(b.id)).map((b) => b.id)
  const posts = ids.flatMap(raineyRowPosts)
  assert.ok(posts.length > 20)
  for (const { r } of posts) assert.ok(r > 0 && r < 1.5)
  assert.ok(rowCleared(avenue(675, 1628)))
  assert.ok(!rowCleared(avenue(500, 1618)))
})

test('Sixth Street barriers leave ways through and stand clear of the roadway and wrecks', () => {
  const list = Object.keys(rows).flatMap(barriers)
  assert.ok(list.length > 80)
  for (const b of list) {
    for (const q of list) if (q.u === b.u && q !== b) assert.ok(Math.abs(q.v - b.v) > 8, 'two lanes stay open')
    assert.ok(Math.hypot(b.u - 431.4, b.v - 790.7) >= 5 && Math.hypot(b.u - 471.5, b.v - 783.6) >= 5)
  }
  // No unbroken run is longer than three blocks.
  for (const s of [-1, 1]) {
    const us = list.filter((b) => Math.sign(b.v - 786.5) === s).map((b) => b.u).sort((a, b) => a - b)
    for (let i = 3; i < us.length; i++) assert.ok(us[i] - us[i - 3] > 9.4)
  }
  // Every post stands on open pavement, outside the solid parts of the rows.
  for (const id of Object.keys(rows))
    for (const { x, z, r } of eastSixthPosts(id)) {
      const [u, v] = inAvenue(x, z)
      assert.ok(r < 0.4)
      for (const [ring, base] of rows[id].plates) {
        if (base !== null) continue
        const p = ring.map(([a, b]) => inAvenue(a, b)),
          U = p.map((q) => q[0]),
          V = p.map((q) => q[1])
        assert.ok(u < Math.min(...U) || u > Math.max(...U) || v < Math.min(...V) || v > Math.max(...V), [id, u, v].join())
      }
    }
})

test('the pond in Waterloo Park can be waded, and its water meets the bank or a sill', () => {
  const city = new City(world)
  let wet = 0
  for (let x = 394; x < 448; x++)
    for (let z = 90; z < 161; z++) {
      if (!inPond(x, z)) continue
      const under = pondLevel - city.ground(x, z, 17)
      if (under > 0) wet++
      assert.ok(under <= 0.51, `${x},${z} is ${under.toFixed(2)} m deep`)
    }
  assert.ok(wet > 900, `${wet} square metres of water`)
  // Along the open east bank the ground comes up to the water.
  for (let z = 92; z < 146; z += 2) assert.ok(city.ground(pond[4][0] + 0.4, z, 17) > pondLevel - 0.35, `bank at ${z}`)
})
