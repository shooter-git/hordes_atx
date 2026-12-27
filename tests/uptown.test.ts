import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { congressWalls } from '../src/congressWalls'
import { Batch } from '../src/mesh'
import { StreetVisibility } from '../src/streetVisibility'
import { parkingInterior } from '../src/parkingInterior'
import { City } from '../src/city'
import type { World } from '../src/world'
import { streetSheet } from '../src/streetSheets'
import { uptownDisplays, uptownExterior } from '../src/uptown'
import { styleOf } from '../src/uptownLooks'
import { cutOf, survey, uptownPlates, wallTop, within } from '../src/uptownPlan'
import { isNow } from '../src/nowPlan'
import {
  along, blanton, court, frame, gravel, inPlaza, mulch, museumCore, museumGround, museumPosts, museumWall, openArches, petal, petals, sideOf, slabs, stage,
} from '../src/blantonPlan'
import { plants } from '../src/blantonArt'
import { holes, panels, reach } from '../src/blantonShell'
import { uptownTrees } from '../src/uptownTrees'
import { parkingPoint, parkingSites } from '../src/parkingSites'
import { parkingKey } from '../src/parkingPlan'
import { createSim } from '../src/sim'
import { isMall, planterPosts, uptownWalks } from '../src/uptownGround'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const blocks = world.buildings.filter((b) => streetSheet(b.id) === 'uptown')
const by = (id: string) => blocks.find((b) => b.id === id)!

test('the roof survey covers known buildings north of 15th Street and nothing else', () => {
  // Those that have gone or been measured again are in buildings-now.test.ts.
  assert.equal(blocks.length, Object.keys(survey).filter((id) => !isNow(id)).length)
  assert.ok(blocks.length > 1000)
  assert.ok(!survey['597128'], 'the courts block has its own model')
  for (const b of blocks) {
    assert.ok(Math.min(...b.p.map((q) => q[1])) < -280, b.id)
    const row = survey[b.id]
    if (row.r) assert.ok(wallTop(row) > row.y + 2 && row.r.every((w) => w[6] >= w[5] - 0.05), b.id)
    for (const [p, base, top] of uptownPlates(b)) {
      // The floor of a court lies on the ground of its own spot, and a garden wall stands on it.
      const low = cutOf(p)?.floor ? Math.min(...p.map((q) => city.ground(...q))) - 1 : top < row.y + 1 ? Math.max(...p.map((q) => city.ground(...q))) + 0.2 : row.y
      assert.ok(p.length > 2 && top > (base ?? low) && top < row.y + 110, b.id)
    }
  }
})

test('every block builds near and far without broken numbers, and stays light', () => {
  let near = 0,
    far = 0
  for (const b of blocks)
    for (const close of [true, false]) {
      const g = new Batch(),
        light = new Batch()
      uptownExterior(b, g, city.ground, close, 1, light)
      if (close) uptownDisplays(b, light, city.ground)
      for (const q of [g, light]) {
        assert.ok(q.pos.every(Number.isFinite) && q.uv.every(Number.isFinite), b.id)
        assert.equal(q.uv.length / 2, q.pos.length / 3)
        assert.ok(q.idx.every((i) => i < q.pos.length / 3), b.id)
      }
      assert.ok(g.idx.length > 0, b.id)
      const n = g.idx.length / 3
      if (close) near += n
      else far += n
      assert.ok(n < (close ? 90000 : 9000), [b.id, close, n].join())
    }
  assert.ok(near < 2.7e6 && far < 3.4e5, [near, far].join())
})

test('styles are stable and named landmarks keep their kind', () => {
  assert.equal(styleOf(by('551554')).kind, 'hall')
  assert.equal(styleOf(city.world.buildings.find((b) => b.id === '463679')!).kind, 'garage')
  assert.ok(blocks.filter((b) => styleOf(b).kind === 'house').length > 200)
})

const hall = (id: string) => city.world.buildings.find((b) => b.id === id)!
test('the museum arcades and patio stay walkable around their columns', () => {
  for (const id of [blanton.smith, blanton.michener]) {
    const b = hall(id),
      wall = museumWall(b),
      i = wall.findIndex((_, k) => sideOf(b, k) === 'patio'),
      [p, q] = [wall[i], wall[(i + 1) % wall.length]],
      at = frame(p, q),
      L = Math.hypot(q[0] - p[0], q[1] - p[1])
    for (const { middle } of museumPosts(b)) assert.ok(city.blocked(...middle, 0.35), id)
    // Every arch lets a person through to the walk behind it, and the walk runs on from arch to arch.
    for (const t of openArches(b, 'patio')) for (const d of [1, -0.5, -2.6]) if (id === blanton.smith || t < stage.t - 1 || t > stage.T + 1 || d < 0) assert.ok(!city.blocked(...at(along(b, 'patio', L, t), d), 0.35), [id, t, d].join())
    const [corner] = openArches(b, 'street'),
      k = wall.findIndex((_, k) => sideOf(b, k) === 'street'),
      out = frame(wall[k], wall[(k + 1) % wall.length]),
      S = Math.hypot(wall[(k + 1) % wall.length][0] - wall[k][0], wall[(k + 1) % wall.length][1] - wall[k][1])
    for (const d of [0.9, -0.5, -2]) assert.ok(!city.blocked(...out(along(b, 'street', S, corner), d), 0.35), [id, 'corner', d].join())
  }
  assert.equal(petals.length, 12)
  for (const [x, z] of petals) {
    assert.ok(inPlaza(x, z))
    assert.ok(city.blocked(x, z, 0.35))
    // The post is no wider than the stem that is drawn, or it would hide more than one sees of it.
    assert.ok(!city.blocked(x + petal.profile[0][0] + 0.02, z, 0))
  }
  // A clear way from the boulevard to the lawn.
  let free = 0
  for (let z = -668; z > -742; z -= 2) if ([183, 186.5, 187.8, 193, 197, 199.6, 201.5, 205, 208].some((x) => !city.blocked(x, z, 0.4))) free++
  assert.ok(free >= 36, String(free))
})

test('the halls hide the city behind them up to their eaves, and a shot meets the wall it is aimed at', () => {
  const view = new StreetVisibility(),
    eye = new T.PerspectiveCamera(60, 16 / 9, 0.1, 5000)
  for (const id of [blanton.smith, blanton.michener]) {
    const g = new Batch()
    congressWalls(hall(id), g)
    const m = g.mesh(new T.MeshBasicMaterial({ side: T.DoubleSide }))
    eye.position.set(197.5, 32.2, -705.5)
    const way = new T.Vector3(id === blanton.smith ? -1 : 1, 0, id === blanton.smith ? 0.1 : -0.1).normalize()
    eye.lookAt(eye.position.clone().add(way))
    eye.updateMatrixWorld()
    view.begin(eye, [m])
    // A block as high as the hall some 120 m behind it is hidden, and a tower is not.
    const box = (top: number) => new T.Box3().setFromCenterAndSize(eye.position.clone().addScaledVector(way, 150).setY(20 + top / 2), new T.Vector3(20, top - 20, 20))
    assert.ok(!view.open(box(60)), id)
    assert.ok(view.open(box(220)), id)
    // Above the arcade the outer wall stands nearer than the core.
    const up = new T.Vector3(way.x, 0.5, way.z).normalize(),
      hit = new T.Raycaster(eye.position, up).intersectObject(m)[0]
    assert.ok(hit.point.y > blanton.head && hit.point.y < blanton.eave, id)
    const face = museumWall(hall(id)),
      off = Math.min(...face.map(([x, z], i) => { const [X, Z] = face[(i + 1) % face.length]; return Math.abs((X - x) * (hit.point.z - z) - (Z - z) * (hit.point.x - x)) / Math.hypot(X - x, Z - z) }))
    assert.ok(off < 0.05, [id, off].join())
  }
})

test('the beds and paving of the patio lie clear of the halls, and nothing older is laid there', () => {
  for (const p of [...slabs, court, gravel, ...mulch.map((m) => m.p)]) {
    const mid = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length] as const
    for (const id of [blanton.smith, blanton.michener]) assert.ok(!within(...mid, museumCore(hall(id))), mid.join())
  }
  for (const [x, z] of uptownTrees) assert.ok(!museumGround(x, z), [x, z].join())
  for (const { x, z } of plants()) assert.ok(!city.blocked(x, z, 0.05) || petals.some(([a, b]) => Math.hypot(a - x, b - z) < 1), [x, z].join())
})

test('the canopies are pierced from below the rim into the funnel, and no hole meets the next', () => {
  const all = holes(),
    rim = reach[reach.length - 1]
  assert.ok(all.length * panels > 1500 && all.length * panels < 3200, String(all.length * panels))
  assert.ok(all.some(([, s]) => s < rim * 0.25) && all.some(([, s]) => s > rim * 0.93))
  const wide = (s: number) => {
    const i = Math.max(1, reach.findIndex((v) => v >= s)),
      k = (s - reach[i - 1]) / (reach[i] - reach[i - 1])
    return petal.profile[i - 1][0] + (petal.profile[i][0] - petal.profile[i - 1][0]) * k
  }
  for (const [i, [u, s, r]] of all.entries()) {
    assert.ok(u > 0 && u < 1 && s + r < rim)
    for (const [U, S, R] of all.slice(i + 1)) {
      const across = (Math.abs(u - U) * 2 * Math.PI * wide((s + S) / 2)) / panels
      assert.ok(Math.hypot(across, s - S) > r + R + 0.01, [u, s, U, S].join())
    }
  }
})

test('campus trees and paths are clear of walls, plaza and each other', () => {
  assert.ok(uptownTrees.length > 4000)
  for (const [x, z, h, w] of uptownTrees) {
    assert.ok(!inPlaza(x, z), [x, z].join())
    assert.ok(h >= 4 && h < 30 && w > 0.5 && w < 6)
  }
  const inside = uptownTrees.filter(([x, z]) => blocks.some((b) => within(x, z, b.p))).length
  assert.equal(inside, 0)
  for (const { p, w } of uptownWalks) assert.ok(p.length > 1 && w > 1 && w < 5)
  const mall = world.roads.filter(isMall)
  assert.equal(mall.length, 3)
  for (const { x, z } of planterPosts()) assert.ok(!city.blocked(x, z, 0.3), [x, z].join())
})

test('walkable garage decks stay under the surveyed roofs and old saves come down to them', async () => {
  const mine = parkingSites.filter((p) => by(p.building ?? p.id))
  assert.ok(mine.length > 10)
  for (const p of mine) {
    const plates = uptownPlates(by(p.building ?? p.id)),
      top = p.base + p.rise * p.levels
    for (let i = 0; i <= 12; i++)
      for (let j = 0; j <= 12; j++) {
        const [x, z] = parkingPoint(p, p.width * (i / 12 - 0.5), 0.5 + ((p.length - 1) * j) / 12)
        const over = plates.filter(([q]) => within(x, z, q)).map((q) => q[2])
        if (over.length) assert.ok(Math.max(...over) > top + 0.03, [p.id, top, Math.max(...over)].join())
      }
  }
  const sim = await createSim(world, ['p'])
  const site = mine.find((p) => p.id === '503847')!
  const [x, z] = parkingPoint(site, site.width / 2 - 3, site.length * 0.5)
  const save = JSON.parse(sim.save())
  save.streetRevision = 3
  Object.assign(save.state.players.p, { x, z, y: site.base + 8 * site.rise + 0.4, roof: parkingKey(site), inside: '', vehicle: '' })
  sim.load(JSON.stringify(save))
  const p = sim.state.players.p
  assert.ok(Math.abs(p.y - (site.base + (site.levels - 1) * site.rise + 0.4)) < 0.01, String(p.y))
  assert.ok(!sim.solid(p.x, p.y + 1.6, p.z))
})

test('from above, the drawn roof hides every garage deck at both detail levels', () => {
  const down = new T.Vector3(0, -1, 0)
  for (const p of parkingSites.filter((q) => by(q.building ?? q.id)))
    for (const near of [true, false]) {
      const shell = new Batch(),
        inside = new Batch()
      uptownExterior(by(p.building ?? p.id), shell, city.ground, near, 1, new Batch())
      parkingInterior(p, inside, new Batch(), city.ground, near)
      const [a, b] = [shell, inside].map((g) => new MeshBVH(g.geo()))
      let covered = 0
      for (let i = 0; i <= 30; i++)
        for (let j = 0; j <= 30; j++) {
          const [x, z] = parkingPoint(p, (p.width - 0.6) * (i / 30 - 0.5), 0.3 + ((p.length - 0.6) * j) / 30)
          const ray = new T.Ray(new T.Vector3(x, 400, z), down)
          const roof = a.raycastFirst(ray, T.DoubleSide),
            deck = b.raycastFirst(ray, T.DoubleSide)
          if (!roof || !deck) continue
          covered++
          assert.ok(roof.point.y > deck.point.y + 0.03, [p.id, near, roof.point.y, deck.point.y].join())
        }
      assert.ok(covered > 900, [p.id, covered].join())
    }
})
