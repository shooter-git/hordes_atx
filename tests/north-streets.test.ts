import {sideRoads} from '../src/sideStreets'
import { paving, studioApron, studioWidth } from '../src/pavedEdges'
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
import { avenue, eighthTree } from '../src/avenuePlan'
import { avenueFrame, avenuePaint, treeGrate } from '../src/congressStreet'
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
  assert.equal(roads.length, 174)
  for (const road of roads) {
    const index = w.roads.indexOf(road),
      n = crossStreet(road)
    assert.deepEqual(road.p.map(surveyNode), [352,1213,1214].includes(index) ? [src.roads[index].p[0],src.roads[index].p.at(-1)] : src.roads[index].p)
    assert.equal(road.w, n>=16 ? sideRoads[n-16].width*2 : n===15 ? 16 : n>=12 ? 11 : n <= 8 ? 16 : n === 9 ? 15 : n === 10 || index === 161 ? 15.8 : 20.5)
    const dir = direction(road)
    if(n>=16){
      const dirExpected = [527,648,658,1039,692,927,550,551,321,900,890,295,546,649,1040,483,802,871,475].includes(index) ? 1
        : [1045,487,601,869,350,698,659,538,480,1042,694,677,329,870,697,39,97,239,479,693,800,847,972,352,1213,1214].includes(index) ? -1
        : road.name==='LAVACA ST'||road.name==='TRINITY ST'?1:road.name==='GUADALUPE ST'||road.name==='SAN JACINTO BLVD'||index===684?-1:0
      assert.equal(dir,dirExpected, String(index))
    } else if (n === 1) assert.equal(dir, 1)
    else if (n <= 4) assert.equal(dir, 0)
    else assert.equal(dir * Math.sign(road.p[1][0] - road.p[0][0]) || 0, n >= 11 ? 0 : n % 2 ? 1 : -1)
    const bounds = approaches(w, road, 1)
    // Stop-controlled Ninth Street approaches use the marked stop line.
    if (road.name === 'W 9TH ST') assert.equal(!!bounds.start, index !== 734 && index !== 962 && index !== 466)
    const g = new Batch()
    crossPaint(road, g, city.ground, bounds.from, bounds.to)
    // Single eastbound lanes share the paint on the merged section.
    // Its dividing dashes are drawn once, from the south carriageway.
    if (index === 1214) assert.equal(g.idx.length, 0)
    else assert.ok(g.idx.length >= (index === 1213 ? 12 : 61), String(index))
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
  for (let x = -942; x <= 212; x += 4) {
    // The Twelfth Street patch straddles the former north edge.
    const extended = x > -922 && x < -263
    for (const z of [extended ? -192 : 4, 1416]) assert.equal(avenueGrade(x, z, 10), 10)
    if (extended) {
      const before = city.ground(x, 3.999)
      const after = city.ground(x, 4.001)
      assert.ok(Math.abs(after - before) < 0.01, 'grade seam at ' + x)
    }
  }
  for (let z = 112; z <= 1360; z += 4) {
    for (const x of [-1064, 276]) assert.equal(avenueGrade(x, z, 10), 10)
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

test('Seventh and Eighth preserve their City widths and paint one-way lanes up to the crossing', () => {
  for (const [id, lanes, span, dir] of [
    [389, 4, 3.12, -1],
    [539, 4, 3.06, 1],
    [656, 2, 3.35, 1],
    [481, 3, 3.1, -1],
  ]) {
    const road = w.roads[id]
    assert.strictEqual(road, src.roads[id])
    assert.equal(direction(road), dir)
    const { from, to } = approaches(w, road, 1)
    const { local } = avenueFrame(road)
    const g = new Batch()
    crossPaint(road, g, city.ground, from, to)
    const lines = new Set<number>()
    let through = 0,
      left = 0,
      right = 0
    for (let j = 0; j < g.pos.length; j += 3) {
      const [x, y, z] = g.pos.slice(j, j + 3)
      // avenueFrame's lateral axis is opposite the cross-street paint axis.
      const [s, d] = local(x, z)
      const forward = dir * (s - (dir > 0 ? to - 9 : from + 9))
      const across = dir * (-d - (paving(road)?.offset(s, 0) ?? 0))
      assert.ok(s >= from - 0.001 && s <= to + 0.001 && Math.abs(across) < road.w / 2)
      assert.ok(Math.abs(y - city.ground(x, z) - 0.111) < 0.001)
      if (Math.abs(forward) > 3) lines.add(Math.round(across / span + lanes / 2))
      if (Math.abs(forward - 1.95) < 0.001) through++
      if (Math.abs(across - ((lanes - 1) * span) / 2 - 1.25) < 0.001) left++
      if (Math.abs(across + ((lanes - 1) * span) / 2 + 1.25) < 0.001) right++
    }
    assert.equal(lines.size, lanes + 1)
    assert.equal(through, id === 481 ? 2 : lanes)
    assert.equal(left, id === 481 || id === 656 ? 1 : 0)
    assert.equal(right, id === 481 ? 1 : 0)
  }
})

test('Seventh to Eighth separators sit inside each hatched strip and clear both crossings', () => {
  const r = w.roads[801]
  const { from, to } = approaches(w, r, 1)
  const { local } = avenueFrame(r)
  const g = new Batch()
  avenuePaint(r, g, city.ground, from, to)
  const posts = [new Set<number>(), new Set<number>()]
  for (let i = 0; i < g.pos.length; i += 3) {
    const [x, y, z] = g.pos.slice(i, i + 3)
    if (y - city.ground(x, z) < 0.8) continue
    const [s, d] = local(x, z)
    assert.ok(Math.abs(Math.abs(d) - 6.76) < 0.07)
    assert.ok(s > from + 2 && s < to - 2 && !inLane(w, x, z, r))
    posts[Number(d > 0)].add(Math.floor(s * 0.5))
  }
  assert.ok(posts.every((p) => p.size >= 12))
})

test('Service paving covers the four alleys and the passage at 816 without crossing Seventh through Ninth', () => {
  const slab = new Batch()
  for (const id of ['733229', '655370', '697547', '651841'])
    serviceLanes(id, slab, new Batch(), new Batch(), city.ground)
  const mesh = new Mesh(slab.geo(), new MeshBasicMaterial({ side: DoubleSide }))
  function surface(u: number, v: number) {
    const [x, z] = avenue(u, v)
    const hit = new Raycaster(new Vector3(x, 80, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0]
    return hit && hit.point.y - city.ground(x, z)
  }
  for (const [start, end, u1, u2] of [
    [465, 559, -103.1, -104.8],
    [578, 664, -105.5, -106.4],
    [468, 559, 35.4, 34.5],
    [578, 667, 34.3, 35.5],
  ]) {
    for (let v = start; v <= end; v += 1.25)
      for (const side of [-1.3, 0, 1.3]) {
        const u = u1 + ((u2 - u1) * (v - start)) / (end - start) + side
        const rise = surface(u, v)
        assert.ok(rise > -0.035 && rise < 0.155, 'missing service slab or grade error at ' + [u, v])
      }
  }
  for (const u of [-106.4, -101.3]) assert.ok(Number.isFinite(surface(u, 493)))
  for (const v of [457, 568, 678, 699]) for (const u of [-105, 35]) assert.equal(surface(u, v), undefined)
  for (let i = 0; i < slab.pos.length; i += 3) {
    const [x, y, z] = slab.pos.slice(i, i + 3)
    if (inLane(w, x, z)) assert.ok(y - city.ground(x, z) < 0.03)
  }
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('Four west-side tree wells at 800 Congress clear lamp and sign poles and stay outside the bike lane', () => {
  const frame = avenueFrame(w.roads[472])
  const positions = src.trees!.map(eighthTree).filter((p) => p !== undefined)
  assert.equal(positions.length, 4)
  const signs = signsFor(w, city, occupied)
  for (const [x, z] of positions) {
    assert.equal(w.trees!.filter(([X, Z]) => x === X && z === Z).length, 1)
    assert.ok(Math.abs(frame.local(x, z)[1] + 11.97) < 0.012)
    const g = new Batch()
    treeGrate(g, x, z, city.ground, w)
    assert.ok(g.pos.length)
    for (let j = 0; j < g.pos.length; j += 3)
      assert.ok(!inLane(w, g.pos[j], g.pos[j + 2]) && !city.blocked(g.pos[j], g.pos[j + 2], 0.02))
    for (const [u, v] of [...occupied, ...signs]) assert.ok(Math.hypot(x - u, z - v) > 1.2)
  }
})

test('East Tenth follows the studio bay and both measured sidewalks into Brazos', () => {
  const road = w.roads.find((r) => r.name === 'E 10TH ST' && crossStreet(r) === 10)!
  const fit = paving(road)!
  const [[x, z], [X, Z]] = road.p
  const length = Math.hypot(X - x, Z - z)
  for (const [u, north, south] of [
    [-6.11, 342.04, 358.05],
    [21.86, 340.76, 358],
    [83.74, 341.13, 358.67],
    [85.12, 341.13, 355.91],
  ]) {
    for (const [side, v] of [
      [1, north],
      [-1, south],
    ]) {
      const [a, b] = avenue(u, v)
      const station = ((a - x) * (X - x) + (b - z) * (Z - z)) / length
      const lateral = ((a - x) * (Z - z) - (b - z) * (X - x)) / length
      assert.ok(Math.abs(fit.offset(station, side * 7.9) - lateral) < 0.025)
    }
  }
  assert.ok(studioWidth(85.12 + 33.05, -1) > 5.8)
  assert.ok(studioWidth(51 + 33.05, -1) < 2.2)
  const apron = new Batch()
  studioApron(apron, city.ground)
  const mesh = new Mesh(apron.geo(), new MeshBasicMaterial({ side: DoubleSide }))
  for (const [u, v] of [
    [88.48, 356.1],
    [90.86, 356.9],
    [91, 356.2],
    [91.91, 358.22],
    [37, 292.64],
    [32.94, 398],
    [93.21, 340.7],
    [-22.5, 341],
    [39.87, 335.1],
    [37, 324.9],
    [37, 308.1],
    [37, 297.3],
    [33.29, 361],
  ]) {
    const [a, b] = avenue(u, v)
    const hit = new Raycaster(new Vector3(a, 60, b), new Vector3(0, -1, 0)).intersectObject(mesh)[0]
    assert.ok(hit && Math.abs(hit.point.y - city.ground(a, b)) < 0.16)
  }
  mesh.geometry.dispose()
  mesh.material.dispose()
})

test('The courthouse survey joins the streets without a step on either approach', () => {
  for (const [x, z] of [[-456, 215.16], [-456, 217.23], [-456, 190.57], [-499.93, 330]]) {
    assert.ok(Math.abs(city.ground(x + 0.08, z + 0.08) - city.ground(x - 0.08, z - 0.08)) < 0.04)
  }
})

test('West Fourth and Guadalupe follow the road surface beside Republic Square and Wooldridge', () => {
  // Medians of class 2 returns within 1.25 m of each station.
  for (const [x, z, y] of [
    [-638.543, 843.909, 14.82],
    [-663.318, 810.568, 15.31],
    [-482.843, 250.361, 32.9],
  ]) assert.ok(Math.abs(city.ground(x, z) - y) < 0.17)
})
