import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { needsReflection } from '../src/lake'
import type { World } from '../src/world'

test('shoreline queries retain planar images for the bridge, lake and roof but skip inland cameras', () => {
  const { water, roads }: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const deck = roads.find((r) => r.bridge != null && r.name === 'CONGRESS AVE')!
  const [x, z] = deck.p[Math.floor(deck.p.length / 2)]
  for (const q of [1, 2, 3]) {
    assert.equal(needsReflection(water, new Vector3(x, 15, z), q), true)
    assert.equal(needsReflection(water, new Vector3(178, 19, 882), q), false)
    assert.equal(needsReflection(water, new Vector3(178, 65, 882), q), true)
    for (const [x, z] of water[0]) assert.equal(needsReflection(water, new Vector3(x, 1, z), q), true)
  }
  assert.equal(needsReflection(water, new Vector3(x, 100, z), 0), false)
  assert.equal(needsReflection(water, new Vector3(x, 0, z), 2), false)
})
