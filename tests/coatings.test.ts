import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { pickup } from '../src/gear'
import { weapons } from '../src/sim'
import { acoustic } from '../src/strings'
import { Coated } from '../src/coatings'

test('every foreground finish has complete physically bounded channels and surfaces share the same shader', () => {
  const materials = new Set()
  const types = new Set()
  for (const name of Object.keys(weapons)) {
    let painted = false
    pickup(name).traverse((m) => {
      if (!(m instanceof T.Mesh) || !m.material.isMeshStandardMaterial) return
      painted = true
      materials.add(m.material)
      const g = m.geometry
      const b = g.attributes.border
      assert.equal(b.count, g.attributes.position.count)
      assert.equal(b.itemSize, 4)
      assert.ok(b.normalized && b.array instanceof Uint16Array)
      const a = g.attributes.coating
      assert.ok(a.normalized)
      assert.equal(a.itemSize, 4)
      assert.equal(a.count, g.attributes.position.count)
      for (let i = 0; i < a.count; i++) {
        assert.ok(a.getX(i) > 0 && a.getX(i) <= 1)
        assert.ok(a.getY(i) >= 0 && a.getY(i) <= 1)
        types.add(a.getX(i))
      }
    })
    assert.ok(painted, name)
  }
  assert.equal(materials.size, 1)
  assert.ok(types.size >= 7)
})

test('the instrument has a hollow sound hole, a bound top and a continuous curved waist', () => {
  const batch = new Coated()
  acoustic(batch)
  const g = batch.geo()
  const model = new T.Mesh(g, new T.MeshBasicMaterial())
  const trace = (x: number, y: number) =>
    new T.Raycaster(new T.Vector3(x, y, 0.3), new T.Vector3(0, 0, -1)).intersectObject(model)[0]?.point.z
  for (const sign of [-1, 1]) {
    const hole = trace(0.029 * sign, 0.336)
    assert.ok(hole < 0 && hole > -0.051)
    for (let i = 0; i < 90; i++) {
      const y = 0.176 + i * 0.0045
      const top = trace(0.081 * sign, y)
      assert.ok(Math.abs(top - 0.049) < 1e-5, String(y))
    }
    assert.equal(trace(0.125 * sign, 0.33), undefined)
    assert.ok(trace(0.125 * sign, 0.49) > 0)
  }
  // Oblique rays should see a lined cavity even at the edge of the stage.
  for (let i = 0; i < 64; i++) {
    const t = (i * Math.PI) / 32
    for (const slope of [0.7, 1.6, 3.5]) {
      const d = new T.Vector3(Math.sin(t) * slope, Math.cos(t) * slope, -1).normalize()
      const hits = new T.Raycaster(new T.Vector3(0, 0.336, 0.042), d).intersectObject(model)
      assert.ok(hits.length > 0 && hits[0].distance < 0.4)
    }
  }
  assert.ok(g.index!.count / 3 < 12000)
  assert.ok(g.attributes.normal.array.every(Number.isFinite))
})

test('polished borders follow box perimeters without a diagonal seam or cylinder stripe', () => {
  const batch = new Coated()
  batch.cyl(0x343336, 0, 0, 0, 0.05, 0.25)
  const first = batch.pos.length / 3
  batch.box(0x43494d, 0.26, -0.071, 0.2, 0.1, 0.05, 0.03, 0.46, 0.2, 0.81)
  const { position, border } = batch.geo().attributes
  assert.ok(border instanceof T.BufferAttribute)
  for (let i = 0; i < first; i++)
    assert.deepEqual(new T.Vector4().fromBufferAttribute(border, i).toArray(), [1, 1, 1, 1])
  for (let i = first; i < border.count; i += 4) {
    const point = (j: number) => new T.Vector3().fromBufferAttribute(position, i + j)
    const values = (j: number): T.Vector4 => new T.Vector4().fromBufferAttribute(border, i + j)
    const center = values(1).lerp(values(2), 0.5)
    const w = point(0).distanceTo(point(1)),
      h = point(0).distanceTo(point(2))
    assert.ok(center.manhattanLength() > 0)
    const expected = [w / 2, w / 2, h / 2, h / 2]
    center.toArray().forEach((d, j) => assert.ok(Math.abs(d - expected[j]) < 0.000008))
    assert.equal(values(0).x, 0)
    assert.equal(values(3).w, 0)
  }
})

test('paired rings only mark the two ends of a painted band', () => {
  const batch = new Coated()
  for (const y of [0, 0.034]) {
    for (const x of [-0.02, 0.02]) batch.vertex(x, y, 0, 0x43494d)
  }
  batch.band(0, 2)
  const b = batch.geo().attributes.border
  for (let i = 0; i < 2; i++) {
    assert.equal(b.getX(i), 0)
    assert.equal(b.getY(i + 2), 0)
    assert.ok(Math.abs(b.getY(i) - 0.034) < 0.000008)
    assert.equal(b.getY(i), b.getX(i + 2))
    assert.equal(b.getZ(i), 1)
    assert.equal(b.getW(i + 2), 1)
  }
})
