import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { districts, gust, soundscape } from '../src/ambience'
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
  soundscape(Object.assign(Object.create(city), { state: { hours, sectors } }) as Simulation, { x, y, z, inside } as Player)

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

test('The lake makes no sound of its own, on its bank or out on it', () => {
  let bank = 0
  for (const [x, z] of city.world.water[0]) {
    if (x < -1600 || x > 250) continue
    // The wind is all there is, where no creek runs in.
    const mix = sample(x, z)
    assert.ok(!('lake' in mix) && mix.wind > 0)
    if (!mix.creek) bank++
  }
  assert.ok(bank > 100, `${bank}`)
  let open = 0
  for (let x = -1450; x <= 0; x += 80)
    for (let z = 950; z <= 2100; z += 40) {
      if (!city.water(x, z) || city.shoreDistance(x, z, 65) < 65) continue
      assert.equal(sample(x, z).creek, 0)
      // With the head under, what is left of the wind is a dull rumble.
      const [over, under] = [sample(x, z, 12, -0.7), sample(x, z, 12, -1.8)]
      assert.ok(under.wind < over.wind / 4 && under.cutoff < over.cutoff)
      open++
    }
  assert.ok(open > 20, `${open}`)
})

test('Wind comes in gusts, and it is still down by the lake', () => {
  const blown = Array.from({ length: 1200 }, (_, i) => gust(i / 2)).map((g) => 20 * Math.log10(g.level)).sort((a, b) => a - b)
  // The leaves alone swing by under 2 dB from one second to the next, as a river does.
  assert.ok(blown[1080] - blown[120] > 8, `${blown[1080] - blown[120]} dB`)
  // No louder than it was, all in all.
  const mean = 10 * Math.log10(blown.reduce((sum, d) => sum + 10 ** (d / 10), 0) / blown.length)
  assert.ok(mean < 0 && mean > -5, `${mean} dB`)
  // From the lawn at Auditorium Shores to the edge and out, and up on the bridge.
  const [lawn, edge, out] = [1370, 1252, 1160].map((z) => sample(-1100, z))
  assert.ok(edge.wind < lawn.wind * 0.6 && edge.cutoff < lawn.cutoff && out.wind < lawn.wind * 0.6)
  assert.ok(sample(-530, 1539, 12, city.ground(-530, 1539)).wind > lawn.wind * 0.8)
  // So the rise of the wind while no song plays (src/audio.ts) leaves the lake alone too.
  assert.ok(out.still === 1 && edge.still > 0.8 && lawn.still < 0.2, [out, edge, lawn].map((s) => s.still).join())
})

test('The ambient recordings have separate cuts from each other and the pilot wind', () => {
  const prior = [...sources['wing-wind'].variants]
  // The creek's three takes are one short recording, laid end to end at other speeds.
  const creek = sources['ambience-creek']
  assert.ok(creek.streamed && creek.loop)
  assert.equal(new Set(creek.variants.map((v) => v.filter)).size, 3)
  const wind = sources['ambience-wind']
  assert.ok(wind.streamed && wind.loop && wind.variants.length >= 3)
  for (const clip of wind.variants) {
    assert.match(clip.sha256, /^[a-f0-9]{64}$/)
    for (const old of prior) {
      if (old.file !== clip.file) continue
      assert.equal(clip.sha256, old.sha256)
      assert.ok(clip.start >= old.start + old.duration || old.start >= clip.start + clip.duration)
    }
    prior.push(clip)
  }
})
