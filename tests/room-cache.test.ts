import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { City } from '../src/city'
import { RoomCache } from '../src/roomCache'
import { bulbs, letters } from '../src/roomLight'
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
  // The lamps, and the letters over the doors, which outlast them.
  const [signs, lamps] = second.children as T.Mesh[]
  assert.equal(second.children.length, 2)
  assert.equal(lamps.name, 'lamps')
  assert.equal(lamps.material, bulbs)
  assert.equal(signs.material, letters)
  const disposed: string[] = []
  const shared = () => disposed.push('shared')
  for (const m of [bulbs, letters]) m.addEventListener('dispose', shared)
  try {
    second.geometry.addEventListener('dispose', () => disposed.push('shell'))
    second.material.addEventListener('dispose', () => disposed.push('finish'))
    lamps.geometry.addEventListener('dispose', () => disposed.push('lights'))
    signs.geometry.addEventListener('dispose', () => disposed.push('signs'))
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
    assert.deepEqual(disposed.sort(), ['finish', 'lights', 'shell', 'signs'])
    const rebuilt = rooms.show(b)!
    assert.notEqual(rebuilt, second)
    assert.deepEqual(
      rebuilt.geometry.attributes.position.array,
      second.geometry.attributes.position.array
    )
    assert.equal(scene.children.length, 2)
    assert.equal(scene.children.filter((c) => c.visible).length, 1)
  } finally {
    for (const m of [bulbs, letters]) m.removeEventListener('dispose', shared)
  }
})
