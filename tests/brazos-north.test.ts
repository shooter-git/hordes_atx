import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { brazosNorthExterior, brazosNorthDisplays } from '../src/brazosNorth'
import { brazosNorthPlates, isBrazosNorth, parkingId } from '../src/brazosNorthPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const buildings = world.buildings.filter((b) => isBrazosNorth(b.id))
const ground = (x: number, z: number) => 17.41 - (inAvenue(x, z)[1] - 894) * 0.0177

test('Brazos between Third and Fifth keeps the five municipal records and a separate open carport', () => {
  assert.deepEqual(buildings.map((b) => b.id).sort(), ['530183', '593096', '623539', '675735', '699336'])
  const other = world.buildings.find((b) => b.id === '527480')!,
    g = new Batch()
  assert.deepEqual(brazosNorthPlates(other), [])
  brazosNorthExterior(other, g, ground, true)
  brazosNorthDisplays(other, g, ground)
  assert.equal(g.idx.length, 0)
  const plates = buildings.flatMap(brazosNorthPlates)
  assert.equal(plates.length, 44)
  for (const [p, base, h] of plates) {
    let area = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      area += x * Z - X * z
      const [u, v] = inAvenue(x, z)
      assert.ok(h > (base ?? ground(x, z)))
      assert.ok(u > 108.7 && u < 194 && v > 905 && v < 1099)
      assert.ok(v < 944.7 || v > 951)
      assert.ok(v < 989.3 || v > 1013)
      assert.ok(v < 1039.6 || v > 1046.7)
      assert.ok(v < 1052.6 || v > 1058.7)
    }
    assert.ok(area < 0)
  }
  const [roof, ...posts] = brazosNorthPlates(buildings.find((b) => b.id === parkingId)!)
  assert.ok(roof[1] !== null && roof[1] > 17)
  assert.equal(posts.length, 15)
  for (const [p] of posts) assert.ok(p.every(([x, z]) => Math.abs(inAvenue(x, z)[1] - 1049.81) < 0.15))
})

for (const near of [false, true]) {
  test('Three yard ridges, raised venue shade, stepped lofts and Whitley pool deck, near=' + near, () => {
    const all = new Batch(),
      lights = new Batch(),
      shops = new Batch()
    for (const b of buildings) {
      const first = all.uv.length
      brazosNorthExterior(b, all, ground, near, 0.471, lights)
      const uv = all.uv.slice(first)
      if (b.id !== parkingId)
        assert.ok(
          uv.some((x, i) => i % 2 === 0 && x < -5000),
          b.id
        )
      for (let j = 0; j < uv.length; j += 2)
        if (uv[j] < -5000) assert.equal(Math.floor(uv[j + 1] / 128), 1 + Math.floor(0.471 * 65536))
      brazosNorthDisplays(b, shops, ground)
    }
    assert.ok(all.idx.length / 3 < (near ? 20400 : 7600))
    assert.ok(lights.idx.length / 3 < (near ? 350 : 1))
    assert.ok(shops.idx.length / 3 > 72 && shops.idx.length / 3 < 132)
    assert.ok(shops.uv.every((u, i) => i % 2 === 1 || (u >= -512 && u < -480)))
    for (const g of [all, lights, shops]) {
      assert.ok(g.uv.every(Number.isFinite))
      assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
      for (let i = 0; i < g.pos.length; i += 3) {
        const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
        assert.ok(u > 107.9 && u < 195.35 && v > 903.75 && v < 1100.2, [u, v].join())
        assert.ok(g.pos[i + 1] >= 9.99 && g.pos[i + 1] < 73.65)
      }
    }
    const mesh = new Mesh(all.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const cast = (u: number, v: number, y = 90, sign = -1) => {
      const [x, z] = avenue(u, v)
      return new Raycaster(new Vector3(x, y, z), new Vector3(0, sign, 0)).intersectObject(mesh)[0]?.point
        .y
    }
    for (const [u, v, h] of [
      [115, 921, 24.72],
      [129, 922, 24.67],
      [142, 920, 26.36],
      [156, 921, 25.64],
      [170, 922, 25.51],
      [185, 923, 34.57],
      [111.2, 967.3, 20.95],
      [124, 971, 27.21],
      [180, 981, 27.94],
      [190, 974, 20.54],
      [132, 1017.07, 27.63],
      [163, 1017.69, 27.42],
      [129, 1028.23, 26.94],
      [132, 1035.805, 27.42],
      [187.655, 1029, 27.16],
      [133.9, 1048.71, 17.55],
      [145, 1069, 69.44],
      [131, 1085.6, 73.58],
      [128, 1091, 33.17],
      [140.8, 1093.8, 32.91],
      [180, 1093, 69.44],
    ]) {
      const top = cast(u, v)
      assert.ok(Math.abs(top - h) < 0.055, [u, v, h, top].join())
    }
    for (let u = 107; u < 196; u += 1.77)
      for (const [v, edge] of [
        [947.55, 1.83],
        [1043.14, 2.72],
        [1055.75, 1.73],
      ])
        for (const d of [-edge, 0, edge])
          assert.equal(cast(u, v + d, 15.5, 1), undefined, [u, v, d].join())
    for (let u = 184; u < 193.11; u += 0.35)
      for (const d of [-3.72, 0, 3.72]) {
        const h = cast(u, 1069.35 + d, 14.33, 1)
        assert.ok(h > 19.45 && h < 19.73, [u, d, h].join())
      }
    for (const [u, v, base] of [
      [133, 1022.41, 23.91],
      [165, 1022.66, 23.72],
    ]) {
      assert.ok(Math.abs(cast(u, v, 16, 1) - base) < 0.01)
      assert.ok(cast(u, v) > 24.34 && cast(u, v) < 25.22)
    }
    for (let v = 1013.87; v < 1024.1; v += 0.47) assert.equal(cast(147.92, v, 16, 1), undefined)
    for (let i = 0; i < 14; i++) assert.ok(cast(112.18 + i * 5.93, 1049.81, 14.6, 1) > 17.2)
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
}
