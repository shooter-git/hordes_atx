import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import type { Mesh, InstancedBufferGeometry } from 'three'
import { embankment, riverStand } from '../src/banks'
import { City } from '../src/city'
import { clearRoads } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import type { World } from '../src/world'

test('north shore reuses the two distant grove draws with rooted trunks and three sprays each', (t) => {
  const raw: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const world = profileStreets(clearRoads(raw), raw)
  const city = new City(world)
  const sites = riverStand(world, city.ground)

  // Skip rasterizing the shared leaf texture in this CPU geometry check.
  const ctx = { beginPath() {}, moveTo() {}, quadraticCurveTo() {}, stroke() {}, ellipse() {}, fill() {} }
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => ({ getContext: () => ctx }) },
  })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'document', old)
    else Reflect.deleteProperty(globalThis, 'document')
  })
  const shore = embankment(world, city.ground)
  const stand = shore.getObjectByName('North bank canopy and understory')
  assert.equal(stand?.children.length, 2)
  const [trunk, leaves] = (stand!.children as Mesh<InstancedBufferGeometry>[]).map((m) => m.geometry)
  assert.equal(trunk.instanceCount, sites.length)
  assert.equal(leaves.instanceCount, 3 * sites.length)
  const triangles = [trunk, leaves].reduce((n, g) => n + (g.index!.count / 3) * g.instanceCount, 0)
  assert.ok(triangles <= 7200)
  assert.ok(sites.filter((p) => p.height >= 7 && p.x > -1450 && p.x < -1400).length >= 10)
  assert.ok(sites.filter((p) => p.height >= 7 && p.x > -1910 && p.x < -1750).length >= 25)
  sites.forEach(({ x, y, z, height }, i) => {
    assert.ok(!city.water(x, z))
    const base = trunk.getAttribute('base')
    assert.ok(Math.abs(base.getX(i) - x) < 0.001 && Math.abs(base.getZ(i) - z) < 0.001)
    assert.ok(base.getY(i) < y)
    const top = leaves.getAttribute('branch').getY(i * 3 + 2)
    assert.ok(top > y + 0.65 * height && top < y + height)
  })
})
