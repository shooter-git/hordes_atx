import test from 'node:test'
import assert from 'node:assert/strict'
import { DirectionalLight, Group, Mesh } from 'three'
import { nextScale, pixelRatio, phoneScale } from '../src/resolution'
import { StreetShadow } from '../src/streetShadow'

test('phone resolution preserves the short axis in both orientations within a fixed pixel budget', () => {
  const portrait = pixelRatio(393, 852, 3, 0, true, 1)
  assert.equal(pixelRatio(852, 393, 3, 0, true, 1), portrait)
  assert.equal(Math.floor(393 * portrait), 743)
  assert.ok(393 * 852 * portrait ** 2 <= 1200001)
  assert.equal(pixelRatio(393, 852, 1, 0, true, 1), 1)
  assert.equal(pixelRatio(960, 540, 1, 0, false, 1), 0.76)
  let scale = 1
  for (let i = 0; i < 50; i++) scale = phoneScale(scale, 1 / 30, 0)
  assert.equal(scale, 1)
  for (let i = 0; i < 50; i++) scale = phoneScale(scale, 1 / 21, 0)
  assert.ok(portrait * 393 * scale >= 535)
  assert.ok(scale < 1)
  for (let i = 0; i < 10; i++) scale = phoneScale(scale, 1 / 15, 0)
  assert.equal(scale, 0.56)
  assert.equal(phoneScale(scale, 1 / 30, 0), scale)
  assert.ok(portrait * 393 * scale > 415)
  assert.equal(pixelRatio(393, 852, 1, 0, true, scale), 1)
  for (let i = 0; i < 50; i++) scale = phoneScale(scale, 1 / 60, 0)
  assert.equal(scale, 1)
})

test('neither the goggles nor a thermal camera make the street coarser or finer by their own pace', () => {
  const after = (view: 'plain' | 'goggles' | 'thermal', seconds: number, phone: boolean, from: number, quality = phone ? 0 : 2) => {
    let scale = from
    for (let i = 0; i < 50; i++) scale = nextScale(scale, seconds, quality, phone, view)
    return scale
  }
  for (const phone of [false, true]) {
    // A thermal camera has no average of its own, only the street's from before it.
    for (const seconds of [0, 1 / 120, 1 / 12]) assert.equal(after('thermal', seconds, phone, 0.9), 0.9)
    // Quick in the goggles says nothing about the street, and slow is slow.
    assert.equal(after('goggles', 0, phone, 0.9), 0.9)
    assert.equal(after('goggles', 1 / 120, phone, 0.9), 0.9)
    assert.ok(after('goggles', 1 / 12, phone, 0.9) < 0.9)
    assert.equal(after('plain', 1 / 120, phone, 0.9), 1)
    assert.equal(after('plain', 1 / 12, phone, 0.9), after('goggles', 1 / 12, phone, 0.9))
  }
  assert.deepEqual([0, 1, 2, 3].map((q) => after('plain', 1 / 12, false, 1, q)), [0.64, 0.64, 0.84, 0.92])
})

test('phone sun map excludes moving actors and refreshes on motion, streamed scenery and time', () => {
  const light = new DirectionalLight()
  const city = new Group()
  const wall = new Mesh()
  const actor = new Mesh()
  wall.castShadow = actor.castShadow = true
  city.add(wall)
  const cache = new StreetShadow()
  cache.configure(light, true)
  const shadow = light.shadow
  const mobileBias = shadow.bias,
    mobileRadius = shadow.radius
  const frame = (revision = 1) => {
    const bounds = cache.prepare(light, city, revision)
    assert.equal(!!bounds, shadow.needsUpdate)
    shadow.needsUpdate = false
    return !!bounds
  }
  assert.ok(frame())
  assert.ok(wall.layers.test(shadow.camera.layers))
  assert.ok(!actor.layers.test(shadow.camera.layers))
  assert.ok(!frame())
  light.position.x = light.target.position.x = 2
  assert.ok(!frame())
  light.position.x = light.target.position.x = 9
  assert.ok(frame())
  assert.ok(frame(2))
  assert.ok(!frame(2))
  light.position.z += 0.1
  assert.ok(frame(2))
  cache.configure(light, true)
  shadow.needsUpdate = false // an indoor frame consumed the requested update
  assert.ok(frame(2))
  cache.configure(light, false)
  assert.ok(shadow.autoUpdate)
  assert.ok(mobileBias < shadow.bias && shadow.bias < 0)
  assert.ok(mobileRadius < shadow.radius && mobileRadius > 0)
  assert.ok(actor.layers.test(shadow.camera.layers))
})
