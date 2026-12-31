import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { Hands, pickup } from '../src/gear'
import { supportFits } from '../src/fit'
import { loads } from '../src/carry'
import { weapons, type Player } from '../src/sim'
import fitShade from '../src/data/fitShade.json'
import { gloveField } from '../src/contactShade'
import { openModels } from './armoury'

await openModels()

function select(h: Hands, name: string) {
  const p = { id: 'local', gear: [{ name }], slot: 0, hp: 100, yaw: 0, speed: 0, reload: 0 } as Player
  for (let i = 0; i < 28; i++) h.update(p, 1 / 60, [])
  h.updateMatrixWorld(true)
  const body = h.getObjectByName('shell') as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>
  const gloves = ['right glove', 'left glove']
    .map((n) => h.getObjectByName(n) as T.Mesh)
    .filter((m) => m.visible)
  return { p, body, gloves }
}

const trees = new WeakMap<T.BufferGeometry, MeshBVH>()
function tree(m: T.Mesh) {
  const g = m.geometry
  if (!trees.has(g)) {
    const copy = g.clone()
    const bvh = new MeshBVH(copy, { indirect: true })
    copy.boundsTree = bvh
    trees.set(g, bvh)
  }
  return trees.get(g)!
}

test('gloves follow each animated surface without crossings and rest within 2 mm', () => {
  const h = new Hands()
  assert.deepEqual(
    [...supportFits.keys()].sort(),
    Object.keys(weapons)
      .filter((n) => weapons[n].reload > 0)
      .sort()
  )
  for (const name of supportFits.keys()) {
    const { p, body, gloves } = select(h, name)
    // A bow's other hand is on its string, a handgun's laid over the first.
    const two = supportFits.get(name) !== 'palm' || ['Compound bow', 'Pistol', 'Revolver'].includes(name)
    assert.equal(gloves.length, two ? 2 : 1, name)
    const parts: T.Mesh[] = []
    body.parent!.traverseVisible((m) => {
      if (m instanceof T.Mesh) parts.push(m)
    })
    function check(idle = false) {
      h.updateMatrixWorld(true)
      // A hand that has let go to work the gun touches what it works, and a
      // spent tube is on its way out of both.
      const { leftFree, rightFree, gone } = h.handling.work
      if (gone !== undefined) return
      for (const [i, hand] of gloves.entries()) {
        if (i ? leftFree : rightFree) continue
        const inverse = hand.matrixWorld.clone().invert()
        const surface = tree(hand)
        let gap = Infinity
        // The hand laid over a handgun's grip rests on the other one.
        const over = i && supportFits.get(name) === 'palm' ? [gloves[0]] : []
        for (const target of [...parts, ...over, ...(leftFree ? [] : gloves.slice(i + 1))]) {
          const local = inverse.clone().multiply(target.matrixWorld)
          const other = tree(target)
          assert.ok(
            !surface.bvhcast(other, local, { intersectsTriangles: (a, b) => a.intersectsTriangle(b) }),
            [name, hand.name, target.name, p.reload].join(' ')
          )
          if (idle && target !== gloves[1]) {
            const result = surface.closestPointToGeometry(
              other.geometry,
              local,
              undefined,
              undefined,
              0,
              0.002
            )
            if (result) gap = Math.min(gap, result.distance)
          }
        }
        if (idle) assert.ok(gap > 0 && gap < 0.002, name + ' ' + hand.name + ' ' + gap)
      }
    }
    check(true)
    for (let i = 0; i <= 16; i++) {
      p.reload = (1 - i / 16) * weapons[name].reload
      h.update(p, 1 / 60, [])
      check()
    }
    for (let i = 0; i < 9; i++) {
      h.update(p, 1 / 60, i ? [] : [{ id: p.id, type: 'shot', name, x: 0, y: 0, z: 0 }])
      check()
    }
  }
})

test('posed gloves have eight connected pieces without folded or collapsed faces', () => {
  const h = new Hands()
  const seen = new Set<T.BufferGeometry>()
  for (const name of [...supportFits.keys(), ...loads.keys()]) {
    for (const m of select(h, name).gloves) {
      const g = m.geometry
      if (seen.has(g)) continue
      seen.add(g)
      const ix = g.index!.array
      const pos = g.attributes.position
      const tri = new T.Triangle()
      const shell: number[] = []
      let part = -1,
        end = -1
      for (let i = 0; i < ix.length; i += 3) {
        const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]]
        if (Math.min(a, b, c) > end) part++
        end = Math.max(end, a, b, c)
        shell.push(part)
        tri.a.fromBufferAttribute(pos, a)
        tri.b.fromBufferAttribute(pos, b)
        tri.c.fromBufferAttribute(pos, c)
        assert.ok(tri.getArea() > 1e-13)
      }
      assert.equal(part, 7)
      const bvh = tree(m)
      const attached = new Set<number>()
      const folded = bvh.bvhcast(bvh, new T.Matrix4(), {
        intersectsTriangles: (a, b, i, j) => {
          if (i >= j) return false
          if (shell[i] !== shell[j]) {
            const base = shell[j] === 7 ? 6 : 0
            if (shell[i] === base && !attached.has(shell[j]) && a.intersectsTriangle(b))
              attached.add(shell[j])
            return false
          }
          // A shared edge or joint vertex is an intended contact.
          for (let u = 3 * i; u < 3 * i + 3; u++)
            for (let v = 3 * j; v < 3 * j + 3; v++) if (ix[u] === ix[v]) return false
          return a.intersectsTriangle(b)
        },
      })
      assert.equal(folded, false, name + ' ' + m.name)
      assert.equal(attached.size, 7, name + ' ' + m.name)
    }
  }
  // With the hand on the bow's string and the one laid over a handgun's grip.
  assert.equal(seen.size, 13)
})

test('artwork uses pose-specific occlusion and independent wrist shadows only while held', () => {
  const h = new Hands()
  const keys = [...new Set(['palm', ...supportFits.values(), ...loads.keys()])]
  assert.deepEqual(Object.keys(fitShade).sort(), keys.sort())
  assert.equal(new Set(Object.values(fitShade)).size, keys.length)
  const seen = new Map<string, T.Material>()
  for (const [name, fit] of supportFits) {
    const { body, gloves } = select(h, name)
    assert.ok(body.material.customProgramCacheKey().endsWith('-wrist-contact'))
    // Compared here: the runner would print both materials whole.
    assert.ok((pickup(name).getObjectByName('shell') as T.Mesh).material !== body.material, name)
    if (seen.has(fit)) assert.ok(body.material === seen.get(fit), name)
    seen.set(fit, body.material)
    const maps = gloves.map((m, i) => gloveField(m.geometry, i))
    if (fit !== 'palm') assert.notDeepEqual(maps[0].image.data, maps[1].image.data)
    for (const map of maps) {
      const data = map.image.data!
      assert.equal(data.length, 64000)
      assert.ok(data.some((x) => x > 225))
      data.forEach((x, i) => {
        if (x)
          for (const stride of [1, 40, 1600]) {
            const k = Math.floor(i / stride) % 40
            assert.ok(k > 0 && k < 39)
          }
      })
    }
  }
  for (const value of Object.values(fitShade))
    assert.equal(atob(value).length, select(h, 'Guitar').gloves[0].geometry.attributes.position.count)
})
