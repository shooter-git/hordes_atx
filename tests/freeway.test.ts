import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  freewayCell,
  freewayCeiling,
  freewayDecks,
  freewayFloor,
  freewayGround,
  structures,
} from '../src/freeway'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World
const between = (v: number | undefined, a: number, b: number, what: string) =>
  assert.ok(v !== undefined && v >= a && v <= b, `${what}: ${v} is not in ${a}..${b}`)

test('every crossing runs over or under as surveyed', () => {
  // x, z, road below, deck above, from the 2017 lidar.
  const over: [string, number, number, number, number][] = [
    ['fifteenth', 826, -8, 27.6, 33.8],
    ['twelfth', 735, 317, 22, 28.6],
    ['eleventh', 684, 472, 16.4, 22.6],
    ['viaduct', 545, 895, 14.5, 21.3],
    ['fourth', 450, 1190, 11.8, 19.3],
    ['chavez', 332, 1500, 6.8, 12.1],
    ['chavez-nb', 361, 1500, 11.8, 17.3],
    ['riverside', 450, 2968, 9, 15.1],
  ]
  for (const [id, x, z, low, high] of over) {
    const here = freewayDecks(x, z)
    assert.equal(here[0]?.deck.id, id, `${id} at ${x}, ${z}`)
    between(here[0].y, high - 0.6, high + 0.6, `${id} deck`)
    between(freewayFloor(x, z), low - 1.2, low + 1.2, `${id} below`)
  }
})

test('three levels at Manor Road', () => {
  const deck = structures.find((d) => d.id === 'upper-sb')!
  const spot = [1238, -925]
  const all = freewayDecks(spot[0], spot[1])
  assert.ok(all.some((d) => d.deck.id === 'manor'))
  assert.ok(deck.rows > 50)
})

test('a body keeps its own level under and over a deck', () => {
  for (const deck of structures) {
    const middle = Math.floor(deck.rows / 2) * deck.cols + (deck.cols >> 1)
    const x = deck.x[middle],
      z = deck.z[middle],
      top = deck.top(x, z)!
    const low = freewayGround(x, z, top - deck.depth - 1.9)
    assert.equal(freewayGround(x, z, top + 0.1), freewayGround(x, z, top))
    if (low === undefined) continue // over the lake
    assert.ok(low < top - deck.depth - 1.9 + 0.61, `${deck.id}: ${low} under ${top}`)
    const floor = freewayFloor(x, z)
    if (floor !== undefined)
      assert.ok(
        freewayCeiling(x, z, floor)! - floor > 2.5,
        `${deck.id}: headroom ${freewayCeiling(x, z, floor)! - floor}`
      )
  }
})

test('the sheet joins the terrain round its edge and has no holes', () => {
  const t = world.terrain
  let edge = 0
  for (let j = 0; j < t.rows - 1; j++)
    for (let i = 0; i < t.cols - 1; i++) {
      if (!freewayCell(i, j)) continue
      const x = t.x + i * t.step,
        z = t.z + j * t.step
      for (const [a, b] of [
        [2.6, 3.1],
        [7.3, 6.2],
        [5, 9.4],
      ])
        assert.ok(freewayFloor(x + a, z + b) !== undefined, `hole at ${x + a}, ${z + b}`)
      if (freewayCell(i - 1, j)) continue
      edge++
      const h = (t.heights[j * t.cols + i] + t.heights[(j + 1) * t.cols + i]) / 2
      assert.ok(
        Math.abs(freewayFloor(x + 0.05, z + 5)! - h) < 0.12,
        `step at ${x}, ${z + 5}: ${freewayFloor(x + 0.05, z + 5)} beside ${h}`
      )
    }
  assert.ok(edge > 300)
})
