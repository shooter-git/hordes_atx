import { DoubleSide, Mesh, MeshBasicMaterial, Vector3, Raycaster } from 'three'
import { congressWalk, cornerBase } from '../src/congressWalk'
import { serviceLanes } from '../src/serviceLanes'
import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import { crossPaint, crossStreet, direction, surveyNode } from '../src/northStreets'
import { registerPedestrians, approaches } from '../src/junction'
import { avenueGrade } from '../src/avenueGrade'
import { avenue } from '../src/avenuePlan'
import { brazosColumns } from '../src/brazosPlan'
import { Batch } from '../src/mesh'
import { signsFor, roadside } from '../src/streetSigns'
import { streetTrees } from '../src/trees'
import register from '../src/data/blades.json'
import type { World } from '../src/world'

const src: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(src)
const before = clearRoads(src)
const w = profileStreets(before, src)
const beds = streetTrees(w, city)
const occupied = beds.slice()
registerPedestrians(w, beds, occupied)

test('The cross streets preserve mapped nodes and draw the correct directions and crossing on W Ninth', () => {
  const roads = w.roads.filter(crossStreet)
  assert.equal(roads.length, 8)
  for (const road of roads) {
    const index = w.roads.indexOf(road),
      n = crossStreet(road)
    assert.deepEqual(road.p.map(surveyNode), src.roads[index].p)
    assert.equal(road.w, n === 9 ? 15 : n === 10 || index === 161 ? 15.8 : 20.5)
    const dir = direction(road)
    assert.equal(dir * Math.sign(road.p[1][0] - road.p[0][0]) || 0, n === 9 ? 1 : n === 10 ? -1 : 0)
    const bounds = approaches(w, road, 1)
    if (road.name === 'W 9TH ST') assert.ok(bounds.start)
    const g = new Batch()
    crossPaint(road, g, city.ground, bounds.from, bounds.to)
    assert.ok(g.idx.length > 60)
    assert.ok(g.pos.every(Number.isFinite))
    assert.ok(g.idx.every((i) => i < g.pos.length / 3))
  }
})

test('Local grade correction follows the survey and fades out at the perimeter', () => {
  for (const [x, z, y] of [
    [-139.5, 320.9, 25.24],
    [-169.6, 426.4, 23.9],
    [-264.7, 279.8, 33.455],
  ]) {
    assert.ok(Math.abs(city.ground(x, z) - y) < 0.03)
  }
  for (let x = -316; x <= 44; x += 4) {
    for (const z of [156, 488]) assert.equal(avenueGrade(x, z, 10), 10)
  }
  for (let z = 156; z <= 488; z += 4) {
    for (const x of [-316, 44]) assert.equal(avenueGrade(x, z, 10), 10)
  }
  const rise = city.ground(...w.roads[108].p[1]) - city.ground(...w.roads[108].p[0])
  assert.ok(rise > 8 && rise < 8.5)
})

test('Restored City trees stay off the road and the covered walk clears the portico supports', () => {
  for (const id of [8653, 8654, 8656, 8657, 8664, 8665, 8666, 8667, 8668]) {
    const p = src.trees![id]
    assert.ok(!before.trees!.includes(p) && w.trees!.includes(p))
    assert.ok(!inLane(w, ...p))
  }
  for (const p of brazosColumns) {
    assert.ok(!inLane(w, ...p))
    assert.ok(city.blocked(...p))
  }
  assert.ok(!city.blocked(...avenue(48, 449.4)))
})

test('The City sign subset uses known street names and finite, road-clear panel meshes', () => {
  const names = new Set(src.roads.map((r) => r.name))
  assert.ok(register.names.slice(5).every((s) => names.has(s)))
  const rows = signsFor(w, city, occupied)
  const faces = new Batch(),
    poles = new Batch()
  const blades = new Set<string>()
  for (const row of rows) {
    const [x, z] = row
    assert.ok(!inLane(w, x, z) && !city.blocked(x, z, 0.41))
    for (let j = 2; j < row.length; j += 2) blades.add(register.names[row[j]])
    roadside(row, poles, faces, city.ground)
  }
  console.log(
    'Mapped post groups, readable panels and triangles',
    rows.length,
    rows.reduce((n, r) => n + r.length / 2 - 1, 0),
    (poles.idx.length + faces.idx.length) / 3
  )
  assert.ok(rows.length > 1900)
  assert.ok(blades.has('CONGRESS AVE') && blades.has('E 9TH ST') && blades.has('W 11TH ST'))
  assert.ok(faces.uv.every((t) => t >= 0 && t <= 1))
  assert.ok(faces.pos.every(Number.isFinite) && poles.pos.every(Number.isFinite))
})

test('The street review covers every primary ring once and includes all roads, paths and bridge records', () => {
  const groups = readFileSync('docs/blocks.csv', 'utf8').trim().split('\n').slice(1)
  const ids = groups.flatMap((row) => row.split(',').at(-3)!.split(' '))
  assert.deepEqual(ids.sort(), src.buildings.map((b) => b.id).sort())
  const grades = readFileSync('docs/grades.csv', 'utf8').trim().split('\n').slice(1)
  assert.deepEqual(
    grades.map((row) => Number(row.split(',')[0])),
    src.roads.map((_, i) => i)
  )
})

test('The stop, corner returns and service lanes have continuous paving at surveyed locations', () => {
  const concrete = new Batch(),
    asphalt = new Batch(),
    paint = new Batch()
  for (const id of ['593966', '505265']) {
    congressWalk(id, concrete, city.ground, w)
    serviceLanes(id, concrete, asphalt, paint, city.ground)
  }
  cornerBase(concrete, city.ground)
  const material = new MeshBasicMaterial({ side: DoubleSide })
  for (const [g, points] of [
    [
      concrete,
      [
        [-60.52, 253.54],
        [-62.75, 253.53],
        [-48.94, 338.65],
        [-44.5, 355.9],
        [-102.88, 410],
        [35.8, 402],
      ],
    ],
    [
      asphalt,
      [
        [-112, 288],
        [-106, 324],
        [-167, 310],
        [14, 263],
      ],
    ],
  ] as const) {
    const object = new Mesh(g.geo(), material)
    for (const [u, v] of points) {
      const [x, z] = avenue(u, v)
      const y = new Raycaster(new Vector3(x, 80, z), new Vector3(0, -1, 0)).intersectObject(object)[0]
        ?.point.y
      assert.ok(y && Math.abs(y - city.ground(x, z)) < 0.25, 'missing paving at ' + [u, v])
    }
    object.geometry.dispose()
  }
  material.dispose()
})

test('The alleys meet Ninth and Tenth below the asphalt on the downhill side', () => {
  const slab = new Batch()
  serviceLanes('505265', slab, new Batch(), new Batch(), city.ground)
  const obj = new Mesh(slab.geo(), new MeshBasicMaterial({ side: DoubleSide }))
  for (const [u, v] of [
    [33.9, 350.1],
    [35, 456],
    [-103, 352],
    [-103, 454],
  ]) {
    const [x, z] = avenue(u, v)
    const hit = new Raycaster(new Vector3(x, 80, z), new Vector3(0, -1, 0)).intersectObject(obj)[0]
    assert.ok(hit && hit.point.y < city.ground(x, z) + 0.04, 'check apron at ' + [u, v])
  }
  obj.geometry.dispose()
  obj.material.dispose()
})
