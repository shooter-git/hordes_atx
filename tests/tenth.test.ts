import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { inLane } from '../src/clearance'
import { congressWalk } from '../src/congressWalk'
import { congressWalls } from '../src/congressWalls'
import { Batch } from '../src/mesh'
import { ninthWest } from '../src/ninthPlan'
import { tenthExterior } from '../src/tenth'
import { bakery, offices, porchPosts } from '../src/tenthPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const site = (id: string) => world.buildings.find((b) => b.id === id)!
const corridor = [ninthWest, '505265', bakery, offices]

test('The office, low corner and bakery retain their different roofs at both detail levels', () => {
  for (const id of [offices, bakery]) {
    for (const near of [true, false]) {
      const g = new Batch()
      tenthExterior(site(id), g, city.ground, near)
      assert.ok(g.idx.length / 3 < (id === offices ? (near ? 8400 : 1500) : near ? 2400 : 460))
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const samples =
        id === offices
          ? [
              [-11, 316, 63.49],
              [16, 330, 41.55],
              [16, 322, 38.33],
              [0, 310, 68.48],
            ]
          : [
              [-55, 314, 35.9],
              [-92, 314, 34.98],
              [-49.58, 314, 30.806],
            ]
      for (const [u, v, y] of samples) {
        const [x, z] = avenue(u, v)
        const hit = new Raycaster(new Vector3(x, 90, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0]
        assert.ok(hit && Math.abs(hit.point.y - y) < 0.02)
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
})

test('The bakery porch is walkable behind the posts and sight lines follow the stepped roofs', () => {
  for (const v of porchPosts) {
    assert.ok(city.blocked(...avenue(-48.38, v)))
    assert.ok(!city.blocked(...avenue(-49.58, v)))
    assert.ok(city.blocked(...avenue(-52, v)))
  }
  function across(u: number, v: number, y: number) {
    const at = (offset: number) => {
      const [x, z] = avenue(u + offset, v)
      return { x, y, z }
    }
    return city.visible(at(-6), at(6))
  }
  assert.ok(across(15, 330, 52))
  assert.ok(!across(15, 310, 52))
  assert.ok(across(-64, 410, 41))
  assert.ok(!across(-64, 433, 41))
})

test('Aprons follow grade, stay outside traffic and select jointed pavement throughout', () => {
  for (const id of corridor) {
    const g = new Batch()
    congressWalk(id, g, city.ground, world)
    assert.ok(g.idx.length > 0)
    for (let i = 0; i < g.pos.length; i += 3) {
      const [x, y, z] = g.pos.slice(i, i + 3)
      assert.ok(!inLane(world, x, z))
      assert.ok(Math.abs(y - city.ground(x, z) - 0.107) < 0.033)
      assert.ok(g.uv[(2 * i) / 3 + 1] <= 20, 'curbs shader reserves higher V values for grass')
    }
  }
})

test('Building occluders are vertical quads excluding the projecting porch and canopy', () => {
  for (const id of corridor) {
    const g = new Batch()
    congressWalls(site(id), g)
    assert.ok(g.pos.length > 0)
    if (id === bakery) assert.equal(g.pos.length / 12, 16)
    if (id === offices) assert.equal(g.pos.length / 12, 18)
    for (let i = 0; i < g.pos.length; i += 12) {
      const [x, y, z, a, b, c, d, e, f, h, j, k] = g.pos.slice(i, i + 12)
      assert.deepEqual([x, z, a, c, y, e], [h, k, d, f, b, j])
      assert.ok(e > y)
    }
  }
})
