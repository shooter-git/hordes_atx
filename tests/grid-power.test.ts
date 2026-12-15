import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { gridPower, redLight, openingHour, outageHour, simulationHz, setGridTime } from '../src/gridPower'
import { createSim } from '../src/sim'
import { Batch, lit } from '../src/mesh'
import { mast } from '../src/junction'
import { cityLamps, signLamps } from '../src/signArt'

test('only red lenses are marked, including both directions and both heads on each mast', () => {
  for (const sign of [1, -1]) {
    const lamps = new Batch()
    mast(
      new Batch(),
      lamps,
      (s, d, y = 0) => [s, y, d],
      { post: 13, side: -10 * sign, sign, start: 10, end: 12.7 },
      0,
      'CONGRESS AVE'
    )
    const lampMaterial = signLamps(lamps, { value: 1 })
    assert.equal(lampMaterial, cityLamps)
    assert.notEqual(lampMaterial, lit)
    const uv = lamps.mesh(lampMaterial).geometry.getAttribute('uv')
    assert.equal(uv.count, 60)
    for (let j = 0; j < 60; j++) {
      assert.equal(uv.getY(j), j % 30 < 10 ? -1 : 0)
      assert.equal(lamps.rgb[3 * j] > 0.9, j % 30 < 10)
    }
    for (let k = 0; k < lamps.idx.length; k += 3) {
      assert.equal(new Set(lamps.idx.slice(k, k + 3).map((j) => uv.getY(j))).size, 1)
    }
  }
})

test('red flashes once per simulation second regardless of the day length, then stays off', () => {
  for (const h of [openingHour, 22, 24, outageHour - 0.001, outageHour, outageHour + 96]) {
    const power = Number(h < outageHour)
    for (let t = 0; t < simulationHz * 3; t++) {
      setGridTime(h, t)
      assert.equal(gridPower.value, power)
      assert.equal(redLight.value, t % 60 < 30 ? power : 0)
    }
  }
})

test('two players share the same phase and outage after loading a save and after midnight', async () => {
  const game = await createSim(JSON.parse(readFileSync('public/data/world.json', 'utf8')), ['a', 'b'])
  const initial = game.save()
  assert.equal(game.state.hours, openingHour)
  for (const seconds of [120, 1800]) {
    game.load(initial)
    game.state.secondsPerHour = seconds
    game.state.tick = 59
    game.state.hours = outageHour - 0.5 / (seconds * simulationHz)
    const start = game.save()
    game.load(start)
    const read = () => {
      setGridTime(game.state.hours, game.state.tick)
      return [gridPower.value, redLight.value]
    }
    assert.deepEqual(read(), [1, 0])
    game.step()
    assert.deepEqual(read(), [0, 0])
    const dark = game.save()
    game.load(initial)
    assert.deepEqual(read(), [1, 1])
    game.load(dark)
    assert.deepEqual(read(), [0, 0])
    game.state.hours += 24
    game.step()
    assert.deepEqual(read(), [0, 0])
  }
})
