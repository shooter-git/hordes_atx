import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Bronzes, clusters, readBronzes, useBronzes } from '../src/bronzeFigures'
import { paint } from '../src/mesh'
import { figureNames, monumentSolids, sites, stances } from '../src/monumentPlan'

await MeshoptDecoder.ready
const bytes = readFileSync('public/models/monuments/figures.bin')
const file = readBronzes(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer, MeshoptDecoder as never)
const flat = () => 10
const meshes = (b: T.Object3D) => {
  const out: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = []
  b.traverseVisible((o) => {
    if (o instanceof T.Mesh) out.push(o)
  })
  return out
}
const count = (b: T.Object3D) => meshes(b).reduce((n, m) => n + m.geometry.index!.count / 3, 0)

test('every figure of the plan is in the file, which stays small', () => {
  assert.ok(bytes.length < 520_000, String(bytes.length))
  assert.deepEqual(Object.keys(file.figures).sort(), [...figureNames].sort())
  const placed = Object.values(stances).flat()
  for (const name of figureNames) assert.ok(placed.some(([n]) => n === name), name)
  assert.deepEqual(clusters.flat().sort(), Object.keys(stances).sort())
})
test('nothing is made before the file and the stones are there, and all of it goes with the stones', () => {
  useBronzes()
  const b = new Bronzes(flat),
    { x, z } = sites.alamo
  assert.equal(b.stream(x, z, 2, true), false)
  assert.equal(count(b), 0)
  useBronzes(file)
  assert.equal(b.stream(x, z, 2, true), true)
  assert.ok(count(b) > 0)
  assert.equal(b.stream(x, z, 2, true), false)
  assert.equal(b.stream(x, z, 2, false), true)
  assert.equal(count(b), 0)
  assert.equal(b.stream(x, z, 2, false), false)
  let left = 0
  b.traverse((o) => void (o instanceof T.Mesh && left++))
  assert.equal(left, 0)
})
test('only the figures close by are fine ones, and no view draws too many triangles', () => {
  useBronzes(file)
  const b = new Bronzes(flat)
  for (const quality of [0, 1, 2, 3])
    for (const { x, z } of Object.values(sites)) {
      b.stream(x, z, quality, true)
      const fine = meshes(b).filter((m) => m.name === 'bronze near').length
      assert.ok(fine <= [2, 3, 3, 4][quality], `${fine} fine groups on ${quality}`)
      assert.ok(count(b) < [52_000, 62_000, 75_000, 90_000][quality], `${count(b)} triangles on ${quality}`)
    }
  b.stream(sites.alamo.x, sites.alamo.z + 600, 3, true)
  assert.equal(count(b), 0)
})
test('the figures stand on their stones, upright, facing out and lit from outside', () => {
  useBronzes(file)
  const b = new Bronzes(flat)
  for (const [id, list] of Object.entries(stances)) {
    const s = sites[id as keyof typeof sites]
    b.stream(s.x, s.z, 0, true)
    const group = b.children[clusters.findIndex((c) => c.includes(id as never))]
    const box = new T.Box3().setFromObject(group)
    const foot = 10 + Math.min(...list!.map(([, , y]) => y))
    assert.ok(box.min.y < foot + 0.1 && box.max.y > foot + 0.9, id)
    // On its own plinth, but for hats, rifles, wings and tails.
    for (const m of meshes(group)) {
      const { position: p, normal: n } = m.geometry.attributes
      let out = 0
      for (let i = 0; i < p.count; i++) out += Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.95 ? 1 : 0
      assert.ok(out / p.count > 0.99, id)
      // Its triangles turn the way the light is told they do.
      const ix = m.geometry.index!,
        [a, c, d, f, g] = Array.from({ length: 5 }, () => new T.Vector3())
      let right = 0
      for (let i = 0; i < ix.count; i += 3) {
        a.fromBufferAttribute(p, ix.getX(i))
        c.fromBufferAttribute(p, ix.getX(i + 1)).sub(a)
        d.fromBufferAttribute(p, ix.getX(i + 2)).sub(a)
        f.crossVectors(c, d)
        g.fromBufferAttribute(n, ix.getX(i))
        if (f.dot(g) > 0) right++
      }
      assert.ok(right / (ix.count / 3) > 0.9, `${id} ${right / (ix.count / 3)}`)
    }
  }
  assert.ok(monumentSolids.length > 0)
})
test('the bronze is drawn by a shader the city already has', () => {
  useBronzes(file)
  const b = new Bronzes(flat)
  b.stream(sites.alamo.x, sites.alamo.z, 0, true)
  const [m] = meshes(b)
  for (const k of ['vertexColors', 'side', 'transparent', 'alphaTest', 'flatShading', 'shadowSide', 'fog', 'toneMapped'] as const) assert.equal(m.material[k], paint[k], k)
  assert.equal(m.material.customProgramCacheKey(), paint.customProgramCacheKey())
  assert.equal(m.geometry.attributes.color.itemSize, 3)
  assert.ok(m.castShadow && m.receiveShadow)
})
