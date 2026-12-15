import test from 'node:test'
import assert from 'node:assert/strict'
import type { Mesh } from 'three'
import { rollingFrame, vehicle } from '../src/fleet'
import { streetRows } from '../src/vehicleGlass'
import type { Building } from '../src/world'

test('street reflection grid preserves source order, tie breaks, open ground and grid limits', () => {
  const plot = (x: number): Building => ({
    id: String(x),
    h: 10,
    p: [
      [x, 16],
      [x + 1, 18],
      [x, 19],
    ],
  })
  // Deliberately reverse east/west so a sort would select the wrong rows.
  const rows = streetRows([plot(80), plot(-48), plot(80), plot(-3056), plot(3056)])
  assert.equal(rows.length, 192 ** 2)
  const at = (x: number) => rows[192 * 96 + 96 + (x - 16) / 32]
  for (const [x, index] of [
    [80, 0],
    [-48, 1],
    [-3056, 3],
    [3056, 4],
  ])
    assert.ok(Math.abs(at(x) - (index + 0.5) / 5) < 1e-6)
  assert.equal(at(240), 0)
  assert.equal(rows[0], 0)
})

test('only window triangles carry glass tags and the animated chassis shares them', () => {
  for (const [name, tag] of [
    ['Sedan', -31],
    ['Police cruiser', -31],
    ['Pickup', -32],
    ['City bus', -33],
    ['Fire truck', -33],
    ['Bike', 0],
  ] as const) {
    const obj = vehicle(name)
    const parked = obj.children[0] as Mesh
    const moving = rollingFrame(obj)!.children[0] as Mesh
    const uv = parked.geometry.attributes.uv
    assert.equal(moving.geometry.attributes.uv, uv)
    assert.equal(parked.material, moving.material)
    let glass = 0
    for (const mesh of [parked, moving]) {
      const indices = mesh.geometry.index!
      let count = 0
      for (let j = 0; j < indices.count; j += 3) {
        const values = [0, 1, 2].map((k) => uv.getX(indices.getX(j + k)))
        if (!values.some((v) => v < -30)) continue
        assert.ok(
          values.every((v) => v === tag),
          name
        )
        count++
      }
      if (mesh === parked) glass = count
      else assert.equal(count, glass, name)
    }
    assert.equal(glass > 0, tag !== 0, name)
  }
})

test('sedan exterior keeps its two draws, four rolling hubs and paint separate from glass', () => {
  for (const name of ['Police cruiser', 'Sedan']) {
    const car = vehicle(name)
    const meshes = car.children as Mesh[]
    assert.equal(meshes.length, 2)
    assert.ok(meshes.reduce((n, m) => n + m.geometry.index!.count / 3, 0) < 4000)
    const frame = rollingFrame(car)!
    const hubs = frame.children.filter((m) => m.name === 'wheel')
    assert.deepEqual(hubs.map((m) => m.position.z), [-1.43, -1.43, 1.42, 1.42])
    const { index, attributes } = meshes[0].geometry
    let lacquer = 0
    for (let i = 0; i < index!.count; i += 3) {
      const tags = [0, 1, 2].map((k) => attributes.uv.getX(index!.getX(i + k)))
      if (!tags.includes(-28)) continue
      assert.ok(tags.every((tag) => tag === -28))
      lacquer++
    }
    assert.ok(lacquer > 0)
  }
})
