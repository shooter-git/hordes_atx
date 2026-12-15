import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { Hands, pickup } from '../src/gear'
import { loads } from '../src/carry'
import { shadowField } from '../src/contactShade'
import { weapons, type Player } from '../src/sim'

function select(hands: Hands, name: string) {
  const p = { id: 'p', gear: [{ name }], hp: 100, speed: 3.5, yaw: 0.2, reload: 0, slot: 0 } as Player
  for (let i = 0; i < 28; i++) hands.update(p, 1 / 60, [])
  hands.updateMatrixWorld(true)
  const body = hands.getObjectByName('shell') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  const gloves = hands.children.filter(
    (o): o is T.Mesh<T.BufferGeometry> => o instanceof T.Mesh && o.name.endsWith('glove') && o.visible
  )
  return { body, gloves, p }
}
test('both sides of each carried model clear the posed gloves and stay within 2 mm', () => {
  const names = Object.keys(weapons).filter((n) => ['throw', 'blast'].includes(weapons[n].kind))
  assert.deepEqual([...loads.keys()].sort(), names.sort())
  const h = new Hands()
  let checks = 0
  for (const n of names) {
    const { body, gloves, p } = select(h, n)
    const object = body.parent!
    const parts: MeshBVH[] = []
    for (const child of object.children) {
      if (child instanceof T.Mesh)
        parts.push(new MeshBVH(child.geometry.clone().applyMatrix4(child.matrix)))
    }
    for (const hand of gloves) {
      const geometry = hand.geometry.clone().applyMatrix4(hand.matrix)
      const surface = new MeshBVH(geometry)
      let gap = Infinity
      for (const part of parts) {
        const collision = surface.bvhcast(part, new T.Matrix4(), {
          intersectsTriangles: (a, b) => a.intersectsTriangle(b),
        })
        assert.equal(collision, false, n + ' ' + hand.name)
        // The closest point need only be known inside a small contact band.
        part.geometry.boundsTree = part
        const result = surface.closestPointToGeometry(
          part.geometry,
          new T.Matrix4(),
          undefined,
          undefined,
          0,
          0.002
        )
        if (result) gap = Math.min(gap, result.distance)
      }
      assert.ok(gap > 0 && gap < 0.002, n + ' ' + hand.name + ' ' + gap)
      checks++
    }
    const rest = gloves.map((m) => m.matrix.clone())
    for (let j = 0; j < 60; j++) {
      p.yaw += 0.013
      h.update(
        p,
        1 / 60,
        j ? [] : [{ type: 'shot', name: n, id: p.id } as Parameters<Hands['update']>[2][number]]
      )
      h.updateMatrixWorld(true)
      gloves.forEach((m, i) => assert.ok(m.matrix.equals(rest[i])))
      assert.ok(object.matrix.equals(new T.Matrix4()))
    }
  }
  assert.equal(checks, 6)
})
test('soft contact belongs to the held copy and switching back restores the previous geometry', () => {
  const h = new Hands()
  const initial = select(h, 'Guitar')
  for (const [n, pose] of loads) {
    const { body, gloves } = select(h, n)
    const held = gloves.map((g) => g.geometry)
    const tex = shadowField(pose, held)
    assert.equal(tex.image.data!.length, 143360)
    assert.ok(tex.image.data!.some((x) => x > 216))
    assert.ok(tex.image.data!.some((x) => x === 0))
    const floor = pickup(n).getObjectByName('shell') as T.Mesh
    assert.notEqual(body.material, floor.material)
    assert.equal(body.geometry, floor.geometry)
    assert.ok(body.material.customProgramCacheKey().endsWith('-hand-contact'))
    const standard = select(h, 'Guitar')
    assert.equal(standard.body.material, initial.body.material)
    const revisited = select(h, n)
    assert.equal(revisited.body.material, body.material)
    revisited.gloves.forEach((g, i) => assert.equal(g.geometry, held[i]))
  }
})

test('the four finger shells meet the palm and the thumb stays attached to the heel', () => {
  const h = new Hands()
  for (const name of loads.keys()) {
    const { gloves } = select(h, name)
    for (const m of gloves) {
      const { position, panelIndex } = m.geometry.attributes
      const indices = m.geometry.index!.array
      // Shells have independent indices. A change of panel or an index
      // reset at the start of a new digit marks a separate sculpt.
      const groups: number[][] = []
      let end = -1
      for (let j = 0; j < indices.length; j += 3) {
        const face = [indices[j], indices[j + 1], indices[j + 2]]
        if (Math.min(...face) > end) groups.push([])
        end = Math.max(end, ...face)
        groups[groups.length - 1].push(...face)
      }
      assert.deepEqual(
        groups.map((g) => panelIndex.getX(g[0])),
        [0, 1, 1, 1, 1, 2, 3, 3]
      )
      const surfaces = groups.map((idx) => {
        const geo = new T.BufferGeometry()
        geo.setAttribute('position', position)
        geo.setIndex(idx)
        return new MeshBVH(geo)
      })
      for (let k = 1; k < surfaces.length; k++) {
        const base = k === 7 ? 6 : 0
        assert.ok(
          surfaces[base].bvhcast(surfaces[k], new T.Matrix4(), {
            intersectsTriangles: (a, b) => a.intersectsTriangle(b),
          }),
          name + ' ' + m.name + ' segment ' + k
        )
      }
    }
  }
})
