import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import type { World } from '../src/world'
import { streetSheet } from '../src/streetSheets'
import { uptownDisplays, uptownExterior } from '../src/uptown'
import { styleOf } from '../src/uptownLooks'
import { survey, uptownPlates, wallTop, within } from '../src/uptownPlan'
import { arcades, blanton, bowl, inPlaza, museumColumns, outline, petals, ribs, section } from '../src/uptownSites'
import { uptownTrees } from '../src/uptownTrees'
import { isMall, planterPosts, uptownWalks } from '../src/uptownGround'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const blocks = world.buildings.filter((b) => streetSheet(b.id) === 'uptown')
const by = (id: string) => blocks.find((b) => b.id === id)!

test('the roof survey covers known buildings north of 15th Street and nothing else', () => {
  assert.equal(blocks.length, Object.keys(survey).length)
  assert.ok(blocks.length > 1000)
  assert.ok(!survey['597128'], 'the courts block has its own model')
  for (const b of blocks) {
    assert.ok(Math.min(...b.p.map((q) => q[1])) < -280, b.id)
    const row = survey[b.id]
    if (row.r) assert.ok(wallTop(row) > row.y + 2 && row.r.every((w) => w[6] >= w[5] - 0.05), b.id)
    for (const [p, base, top] of uptownPlates(b)) assert.ok(p.length > 2 && top > (base ?? row.y) && top < row.y + 110, b.id)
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
  assert.equal(styleOf(by('526723')).kind, 'hall')
  assert.equal(styleOf(by('463679')).kind, 'garage')
  assert.ok(blocks.filter((b) => styleOf(b).kind === 'house').length > 200)
})

test('the museum arcades and plaza stay walkable around their columns', () => {
  const smith = by(blanton.smith),
    michener = by(blanton.michener)
  assert.equal(arcades(smith).filter(Boolean).length, 2)
  assert.equal(arcades(michener).filter(Boolean).length, 2)
  for (const b of [smith, michener]) for (const [x, z] of museumColumns(b)) assert.ok(city.blocked(x, z, 0.35), b.id)
  for (const [x, z] of petals) {
    assert.ok(inPlaza(x, z))
    assert.ok(city.blocked(x, z, 0.35))
  }
  // A clear way from the boulevard to the lawn.
  let free = 0
  for (let z = -676; z > -742; z -= 2) if ([197, 199.6, 201.5, 205, 208].some((x) => !city.blocked(x, z, 0.4))) free++
  assert.ok(free >= 32)
})

test('stadium terraces follow the measured section around the field', () => {
  const all = ribs()
  assert.equal(all.length, 11 + 6 + 7 + 6 + 11)
  for (const r of all) {
    const s = section(r)
    assert.ok(s.foot < s.low && s.low < s.front && s.front <= s.top && s.step < s.rim)
  }
  assert.ok(Math.abs(section(all[4]).top - 80) < 0.1)
  assert.ok(outline(by(bowl.id)).length > 100)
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
