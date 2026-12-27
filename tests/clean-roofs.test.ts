import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City } from '../src/city'
import { CityBatch } from '../src/cityBatch'
import { porchPath, flights } from '../src/frontSteps'
import { Batch } from '../src/mesh'
import { cleanTops } from '../src/roofTones'
import { stationWord } from '../src/stationLetters'
import { uptownExterior } from '../src/uptown'
import { blanton, petals } from '../src/uptownSites'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
/** Where src/windowGrid.ts reads sheet metal and cloth, which do not wear through. */
const isClean = (u: number) => u + 10000 >= 18400 && u + 10000 < 18600

test('a pale roof is kept clean, and paint on the street, dark roofs and walls stay as they were', () => {
  for (const g of [new Batch(), new CityBatch()]) {
    const square = (y: number, c: number) => {
      const from = g.pos.length / 3
      g.cap(
        [
          [0, 0],
          [20, 0],
          [20, 20],
          [0, 20],
        ],
        y,
        c
      )
      return from
    }
    square(12, 0xffffff)
    const start = g.pos.length / 3,
      paint = square(0.1, 0xf4f4f0),
      white = square(12, 0xd8d6d0),
      dark = square(12, 0x37373a),
      wall = g.pos.length / 3
    g.quad([0, 0, 0], [20, 0, 0], [20, 12, 0], [0, 12, 0], 0xd8d6d0)
    const glass = g.pos.length / 3
    g.quad([0, 12, 0], [20, 12, 0], [20, 12, 20], [0, 12, 20], 0xd8d6d0)
    g.uv.splice(-8, 8, -9000, 0, -8999, 0, -8999, 1, -9000, 1)
    const before = Array.from({ length: g.uv.length }, (_, i) => g.uv[i])
    cleanTops(g, start, 0)
    for (let i = 0; i < g.pos.length / 3; i++) {
      const top = i >= white && i < dark
      assert.equal(isClean(g.uv[i * 2]), top, String(i))
      if (!top) assert.equal(g.uv[i * 2], before[i * 2])
    }
    assert.ok(paint < white && dark < wall && wall < glass)
  }
})

test('every canopy at the Blanton is clean from its rim to its stem, with no face half marked', () => {
  const b = city.world.buildings.find((q) => q.id === blanton.michener)!
  const g = new Batch(),
    light = new Batch()
  uptownExterior(b, g, city.ground, true, 1, light)
  cleanTops(g, 0, Math.max(...b.p.map((p) => city.ground(...p))))
  const seen = new Set<number>()
  for (let t = 0; t < g.idx.length; t += 3) {
    const v = [g.idx[t], g.idx[t + 1], g.idx[t + 2]],
      n = v.filter((i) => isClean(g.uv[i * 2])).length
    assert.ok(n === 0 || n === 3)
    petals.forEach(([x, z, h, r], k) => {
      if (
        v.every(
          (i) =>
            Math.hypot(g.pos[i * 3] - x, g.pos[i * 3 + 2] - z) < r + 0.8 &&
            g.pos[i * 3 + 1] > city.ground(x, z) + h * 0.9
        ) &&
        n === 3
      )
        seen.add(k)
    })
  }
  assert.equal(seen.size, petals.length)
})

test('the path meets the whole breadth of the Dickinson steps', () => {
  const f = flights['549104'],
    local = ([x, z]: readonly number[]) => [
      (x - f.x) * Math.sin(f.a) - (z - f.z) * Math.cos(f.a),
      (x - f.x) * Math.cos(f.a) + (z - f.z) * Math.sin(f.a),
    ],
    q = porchPath.map(local),
    foot = f.land + f.count * f.run
  assert.ok(Math.min(...q.map((p) => p[0])) < -f.half && Math.min(...q.map((p) => p[1])) < foot)
  // Every step stands over the ground on both sides, the lowest too.
  for (const t of [-f.half, f.half]) {
    const x = f.x + foot * Math.cos(f.a) + t * Math.sin(f.a),
      z = f.z + foot * Math.sin(f.a) - t * Math.cos(f.a),
      over = f.top - f.count * f.rise - city.ground(x, z)
    assert.ok(over > 0.12 && over < 0.25, String(over))
  }
})

test('the fire station letters are whole, face the street and tell a 6 from a G', () => {
  for (const word of [
    'AUSTIN - TRAVIS COUNTY',
    'EMERGENCY MEDICAL SERVICES',
    'MEDIC',
    'ENGINE',
    'HOOK AND LADDER',
    'Nº 6',
    'Nº 13',
    'Nº 1',
  ]) {
    const { shapes, width } = stationWord(word)
    assert.ok(width > word.length * 0.35 && width < word.length * 0.9, word)
    for (const p of shapes) {
      assert.equal(p.length, 4)
      const turn = p.reduce((s, [x, y], i) => s + x * p[(i + 1) % 4][1] - y * p[(i + 1) % 4][0], 0)
      assert.ok(turn > 0, word)
      for (const [x, y] of p)
        assert.ok(x > -0.08 && x < width + 0.08 && y > -0.01 && y < 1.01, [word, x, y].join())
    }
  }
  // The lower bowl of a 6 is shut on its right side; a G is open there.
  const inked = (word: string, x: number, y: number) =>
    stationWord(word).shapes.some((p) =>
      p.every(
        ([a, b], i) => (p[(i + 1) % 4][0] - a) * (y - b) - (p[(i + 1) % 4][1] - b) * (x - a) >= -1e-9
      )
    )
  assert.ok(inked('6', 0.62, 0.32) && !inked('6', 0.36, 0.32) && !inked('6', 0.62, 0.64))
})
