import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { districts, soundscape } from '../src/ambience'
import { City } from '../src/city'
import type { Player, Simulation } from '../src/sim'
import config from '../src/data/districts.json'
import zilker from '../src/data/zilker.json'
import sources from '../pipeline/sfx-sources.json'

const sectors = [...config.sectors, [zilker.name, ...zilker.centre]].map(([name, x, z]) => ({
  name: String(name),
  x: Number(x),
  z: Number(z),
}))
const city = new City(JSON.parse(readFileSync('public/data/world.json', 'utf8')))
const sample = (x: number, z: number, hours = 12, y = 0, inside = '') =>
  soundscape(
    {
      state: { hours, sectors },
      water: city.water.bind(city),
      shoreDistance: city.shoreDistance.bind(city),
    } as Simulation,
    { x, y, z, inside } as Player
  )

test('All district centres have a daytime and nocturnal mix with indoor attenuation', () => {
  assert.deepEqual(Object.keys(districts).sort(), sectors.map((s) => s.name).sort())
  for (const { name, x, z } of sectors) {
    const noon = sample(x, z),
      night = sample(x, z, 23)
    assert.ok(noon.wind > night.wind && night.wind > 0, name)
    assert.ok(noon.cutoff > night.cutoff, name)
    assert.deepEqual(sample(x, z, 47), night)
    assert.equal(sample(x, z, 12, 0, 'lobby').wind, noon.wind / 4)
    assert.ok(Math.abs(sample(x, z, 6).cutoff - sample(x, z, 6.01).cutoff) < 10)
  }
  const a = sample(-162, 468),
    b = sample(6, 13)
  assert.ok(a.cutoff < b.cutoff)
  // The Congress / Capitol bisector must not step when crossing the line.
  const left = sample(-78, 240.49),
    right = sample(-78, 240.51)
  assert.ok(Math.abs(left.wind - right.wind) < 0.001)
  assert.ok(Math.abs(left.cutoff - right.cutoff) < 1)
})

test('Water follows real shoreline segments and drops out on land or above the lake', () => {
  const edge = city.world.water[0]
  let tested = 0
  for (let i = 1; i < edge.length; i++) {
    const [a, b] = edge[i - 1],
      [c, d] = edge[i]
    const x = (a + c) / 2,
      z = (b + d) / 2
    if (x < -1600 || x > 250) continue
    assert.ok(city.shoreDistance(x, z, 65) < 1e-6)
    const day = sample(x, z)
    assert.ok(day.lake > 0.17 && sample(x, z, 23).lake > day.lake)
    assert.ok(sample(x, z, 12, 10).lake < day.lake)
    assert.equal(sample(x, z, 12, 100).lake, 0)
    assert.equal(sample(x, z, 12, 0, 'garage').lake, day.lake / 4)
    tested++
  }
  assert.ok(tested > 150)
  assert.equal(sample(-162, 468).lake, 0)
  let openWater = 0
  for (let x = -1450; x <= 0; x += 80)
    for (let z = 950; z <= 2100; z += 40) {
      if (!city.water(x, z) || city.shoreDistance(x, z, 65) < 65) continue
      assert.ok(sample(x, z).lake > 0.09)
      assert.equal(sample(x, z, 12, 24).lake, 0)
      openWater++
    }
  assert.ok(openWater > 20)
})

test('The ambient recordings have separate cuts from each other and the pilot wind', () => {
  const prior = [...sources['wing-wind'].variants]
  for (const group of [sources['ambience-lake'], sources['ambience-wind']]) {
    assert.ok(group.streamed && group.loop && group.variants.length >= 3)
    for (const clip of group.variants) {
      assert.match(clip.sha256, /^[a-f0-9]{64}$/)
      for (const old of prior) {
        if (old.file !== clip.file) continue
        assert.equal(clip.sha256, old.sha256)
        assert.ok(clip.start >= old.start + old.duration || old.start >= clip.start + clip.duration)
      }
      prior.push(clip)
    }
  }
})
