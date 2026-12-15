import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { City } from '../src/city'
import { lit } from '../src/mesh'
import { RoomCache } from '../src/roomCache'
import type { World } from '../src/world'

test('revisiting a lobby reuses it and eviction frees only owned geometry and material', () => {
  const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const city = new City(world)
  city.addAccess()
  const [a, b, c] = city.access
  const scene = new T.Scene(),
    rooms = new RoomCache(scene)
  const first = rooms.show(a)!
  assert.equal(rooms.show(a), first)
  assert.equal(rooms.show(), undefined)
  assert.equal(first.visible, false)
  const second = rooms.show(b)!
  const lamps = second.children[0] as T.Mesh
  assert.equal(lamps.material, lit)
  const disposed: string[] = []
  const shared = () => disposed.push('shared')
  lit.addEventListener('dispose', shared)
  try {
    second.geometry.addEventListener('dispose', () => disposed.push('shell'))
    second.material.addEventListener('dispose', () => disposed.push('finish'))
    lamps.geometry.addEventListener('dispose', () => disposed.push('lights'))
    assert.equal(rooms.show(a), first)
    assert.equal(first.visible, true)
    assert.equal(second.visible, false)
    assert.equal(disposed.length, 0)
    const third = rooms.show(c)!
    assert.equal(second.parent, null)
    assert.equal(first.parent, scene)
    assert.equal(first.visible, false)
    assert.equal(third.visible, true)
    assert.equal(scene.children.length, 2)
    assert.deepEqual(disposed.sort(), ['finish', 'lights', 'shell'])
    const rebuilt = rooms.show(b)!
    assert.notEqual(rebuilt, second)
    assert.deepEqual(
      rebuilt.geometry.attributes.position.array,
      second.geometry.attributes.position.array
    )
    assert.equal(scene.children.length, 2)
    assert.equal(scene.children.filter((c) => c.visible).length, 1)
  } finally {
    lit.removeEventListener('dispose', shared)
  }
})
