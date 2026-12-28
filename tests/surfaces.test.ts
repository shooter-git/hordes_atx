import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { streetGrid, streetRow, townGlass } from '../src/facadeSkin'
import { hazeAt, setSky, skyGlsl, skyNow, skyUniforms } from '../src/skyLight'
import { streetRows } from '../src/vehicleGlass'
import {
  ageGlsl,
  agePars,
  fallenGlsl,
  finish,
  lawnGlsl,
  setFineDetail,
  weather,
  weatherGlsl,
} from '../src/weathering'
import { Batch } from '../src/mesh'
import { inset, rooftop } from '../src/rooftops'
import { litter } from '../src/strewn'
import type { Building, Road } from '../src/world'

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

test('no shared shader piece ends on a directive the next piece would run into', () => {
  for (const piece of [skyGlsl, townGlass, streetRow, weatherGlsl, agePars, ageGlsl, fallenGlsl, lawnGlsl])
    assert.doesNotMatch(piece, /#(endif|else|define[^\n]*)$/)
})

test('shared glass avoids words GLSL ES reserves', () => {
  assert.doesNotMatch(townGlass, /\b(float|vec[234]|int)\s+(cast|filter|input|output|sample|out)\b/)
})

const square: [number, number][] = [
  [0, 0],
  [30, 0],
  [30, 20],
  [0, 20],
]

test('a parapet stays on the roof whichever way the outline runs', () => {
  for (const p of [square, [...square].reverse()])
    for (const [x, z] of inset(p, 0.3)) assert.ok(x > 0.29 && x < 29.71 && z > 0.29 && z < 19.71)
})

test('rooftop plant stands inside the outline and is the same every time', () => {
  const build = () => {
    const g = new Batch()
    rooftop(g, { id: 'roof-test', p: square, h: 12 } as unknown as Building, 40, 0xc4b39e)
    return g
  }
  const { pos } = build()
  assert.deepEqual(pos, build().pos)
  assert.ok(pos.length / 3 > 60)
  for (let i = 0; i < pos.length; i += 3) {
    assert.ok(pos[i] >= 0 && pos[i] <= 30 && pos[i + 2] >= 0 && pos[i + 2] <= 20)
    assert.ok(pos[i + 1] >= 40 - 1e-9 && pos[i + 1] < 43)
  }
})

test('litter keeps to the gutters, off bridges and out of junctions', () => {
  const road = { name: 'TEST ST', w: 12, p: [[0, 0], [300, 0]] } as unknown as Road
  const drop = (r: Road, blocked = false) => {
    const g = new Batch()
    litter(g, r, () => 5, () => blocked)
    return g.pos
  }
  const pos = drop(road)
  assert.ok(pos.length > 0)
  for (let i = 0; i < pos.length; i += 3) {
    assert.ok(Math.abs(pos[i + 2]) > 4.5 && Math.abs(pos[i + 2]) < 7)
    assert.ok(pos[i + 1] > 5 && pos[i + 1] < 5.7)
  }
  assert.equal(drop(road, true).length, 0)
  assert.equal(drop({ ...road, bridge: 9 }).length, 0)
})

test('one switch takes the finest work out of every finished material', () => {
  const m = finish(new T.MeshLambertMaterial())
  assert.ok('FINE_DETAIL' in m.defines!)
  const { version } = m
  setFineDetail(true)
  assert.equal(m.version, version, 'no change of preset, no new shader')
  setFineDetail(false)
  assert.ok(!('FINE_DETAIL' in m.defines!) && m.version > version)
  // Nor does a friend's lamp light the street there, by the same line in Settings.
  assert.ok('NO_MATE' in m.defines!)
  assert.ok(!('FINE_DETAIL' in (finish(new T.MeshLambertMaterial()).defines ?? {})))
  setFineDetail(true)
  assert.ok('FINE_DETAIL' in m.defines! && !('NO_MATE' in m.defines!))
})

test('the cheap haze integral keeps to the exact one', () => {
  for (let x = -1.2; x <= 3; x += 0.1) {
    const exact = Math.abs(x) < 1e-6 ? 1 : (1 - Math.exp(-x)) / x
    assert.ok(Math.abs(1 / (1 + x * (0.5 + x * 0.083333)) / exact - 1) < 0.035, String(x))
  }
  assert.equal(hazeAt(0.001, 12), 0.001)
  assert.ok(hazeAt(0.001, 450) < 0.0004)
})
