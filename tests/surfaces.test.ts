import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { streetGrid, streetRow, townGlass } from '../src/facadeSkin'
import { setSky, skyNow, skyUniforms } from '../src/skyLight'
import { streetRows } from '../src/vehicleGlass'
import { weather } from '../src/weathering'
import type { Building } from '../src/world'

test('shop glass reads the same street grid the vehicles fill', () => {
  const { cells, metres } = streetGrid
  const at = [417, -803]
  const rows = streetRows([{ p: [at] } as unknown as Building])
  assert.equal(rows.length, cells * cells)
  const cell = (v: number) => Math.floor((v + (cells * metres) / 2) / metres)
  assert.ok(rows[cell(at[0]) + cell(at[1]) * cells] > 0)
  assert.equal(rows[cell(at[0]) + 12 + cell(at[1]) * cells], 0)
  assert.match(streetRow, /site\+3072\.0\)\/6144\.0/)
})

test('sky colours stay finite and darken from noon through dusk to night', () => {
  const light = (up: number) => {
    setSky(new T.Vector3(Math.sqrt(1 - up * up), up, 0))
    const { edge, beam, fill } = skyNow
    for (const c of [edge, beam, fill]) for (const v of c.toArray()) assert.ok(Number.isFinite(v) && v >= 0)
    return edge.r + edge.g + edge.b
  }
  const noon = light(0.8),
    dusk = light(0.03),
    night = light(-0.4)
  assert.ok(noon > dusk && dusk > night)
  assert.ok(skyUniforms.hazeSun.value)
})

test('surfaces start unmarked until the weathering map arrives', () => {
  const image = weather.value.image as { data: Uint8Array }
  assert.deepEqual([...image.data], [128, 128, 0, 0])
})

test('shared glass avoids words GLSL ES reserves', () => {
  assert.doesNotMatch(townGlass, /\b(float|vec[234]|int)\s+(cast|filter|input|output|sample|out)\b/)
})
