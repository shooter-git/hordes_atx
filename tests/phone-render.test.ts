import test from 'node:test'
import assert from 'node:assert/strict'
import { DirectionalLight, Group, Mesh } from 'three'
import { pixelRatio, phoneScale } from '../src/resolution'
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
