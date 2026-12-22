import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { after } from 'node:test'
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { arsenal, closeArsenal, openArsenal } from '../src/arsenal'
import { Hands, pickup } from '../src/gear'
import { thrown, weapons, type Player } from '../src/sim'

// The packed models themselves: the other hand tests run on the plain ones
// that src/gear.ts keeps for when the file can't be had.
await MeshoptDecoder.ready
const file = readFileSync(new URL('../public/models/arsenal/arsenal.bin', import.meta.url))
const known = openArsenal(new Uint8Array(file).buffer, MeshoptDecoder)
after(closeArsenal)

const swung = ['Baseball bat', 'Fire axe', 'Machete', 'Crowbar', 'Sledgehammer', 'Shovel', 'Golf club', 'Guitar', 'Road sign']
const moving: Record<string, string[]> = {
  Chainsaw: ['chain'],
  'Nail gun': ['load', 'motion'],
  Crossbow: ['limbs', 'string', 'load'],
  'Compound bow': ['limbs', 'cams', 'string', 'load'],
}
const thrownItems = Object.keys(weapons).filter((n) => thrown(weapons[n]))
const all = [...swung, ...Object.keys(moving), ...thrownItems]
const triangles = (name: string, level: 'full' | 'low') =>
  [...arsenal(name, level)!.parts.values()].reduce((n, g) => n + g.index!.count / 3, 0)

function hold(h: Hands, name: string, aim = false) {
  const p = { id: 'p', gear: [{ name }], hp: 100, speed: 0, yaw: 0, reload: 0, slot: 0, aim } as Player
  for (let i = 0; i < 40; i++) h.update(p, 1 / 60, [])
  h.updateMatrixWorld(true)
  return p
}
const trees = new WeakMap<T.BufferGeometry, MeshBVH>()
function tree(g: T.BufferGeometry) {
  let t = trees.get(g)
  if (!t) {
    const bare = new T.BufferGeometry()
    bare.setAttribute('position', g.attributes.position)
    bare.setIndex(g.index!.clone())
    t = bare.boundsTree = new MeshBVH(bare)
    trees.set(g, t)
  }
  return t
}
function touch(h: Hands, hand: T.Mesh, name: string) {
  const inverse = hand.matrixWorld.clone().invert()
  let gap = Infinity
  h.getObjectByName('shell')!.parent!.traverseVisible((m) => {
    if (!(m instanceof T.Mesh)) return
    const local = inverse.clone().multiply(m.matrixWorld),
      other = tree(m.geometry)
    assert.equal(
      tree(hand.geometry).bvhcast(other, local, { intersectsTriangles: (a, b) => a.intersectsTriangle(b) }),
      false,
      name + ' ' + hand.name + ' ' + m.name
    )
    const near = tree(hand.geometry).closestPointToGeometry(other.geometry, local, undefined, undefined, 0, 0.002)
    if (near) gap = Math.min(gap, near.distance)
  })
  return gap
}

test('every salvage weapon is packed, with its moving parts and a light copy for the street', () => {
  assert.equal(all.length, 18)
  for (const name of all) {
    assert.ok(known.includes(name), name)
    assert.ok(triangles(name, 'full') > 4000, name + ' is too plain in the hands')
    assert.ok(triangles(name, 'low') <= 6000, name + ' is too heavy in the street')
    for (const level of ['full', 'low'] as const) {
      const { parts } = arsenal(name, level)!
      for (const part of ['shell', ...(moving[name] ?? [])]) assert.ok(parts.has(part), name + ' ' + part)
    }
  }
  assert.ok(file.length < 5 * 1024 * 1024)
})

test('the light copy fills the same space as the one in the hands', () => {
  for (const name of all) {
    const box = (['full', 'low'] as const).map((level) => {
      const b = new T.Box3()
      for (const g of arsenal(name, level)!.parts.values()) b.union(new T.Box3().setFromBufferAttribute(g.attributes.position as T.BufferAttribute))
      return b
    })
    // The lace on the machete's handle is left off its light copy.
    if (name === 'Machete') box[0].min.y = box[1].min.y
    assert.ok(box[0].min.distanceTo(box[1].min) < 0.02, name)
    assert.ok(box[0].max.distanceTo(box[1].max) < 0.02, name)
    const size = pickup(name).userData.footprint
    assert.ok(size.every((x: number) => x > 0.02 && x < 1.6), name)
  }
})

test('the marks the animation works from lie on the models', () => {
  const at = (name: string, mark: string) => {
    const pivot = arsenal(name)!.pivots[mark]
    assert.ok(pivot, name + ' ' + mark)
    return new T.Vector3(...pivot.at)
  }
  for (const name of swung) {
    const strike = at(name, 'strike')
    const shell = tree(arsenal(name)!.parts.get('shell')!)
    assert.ok(shell.closestPointToPoint(strike)!.distance < 0.04, name)
  }
  for (const name of ['Molotov', 'Pipe bomb', 'Fireworks']) assert.ok(at(name, 'wick'))
  for (const name of ['Nail gun', 'Crossbow', 'Compound bow']) assert.ok(at(name, 'muzzle').z < -0.2, name)
  assert.ok(at('Chainsaw', 'chainNose').z < at('Chainsaw', 'chainTail').z - 0.3)
})

test('gloves close on the modelled grips without passing through them', () => {
  const h = new Hands()
  const [main, support] = ['right glove', 'left glove'].map((n) => h.getObjectByName(n) as T.Mesh)
  for (const name of [...thrownItems, ...Object.keys(moving)]) {
    const p = hold(h, name)
    // The saw's left arm lies along the engine.
    for (const hand of name === 'Chainsaw' || h.handling.work.leftFree ? [main] : [main, support].filter((m) => m.visible)) {
      const gap = touch(h, hand, name)
      assert.ok(gap > 0 && gap < 0.002, name + ' ' + hand.name + ' ' + gap)
    }
    if (weapons[name].reload)
      for (let i = 0; i <= 12; i++) {
        p.reload = (1 - i / 12) * weapons[name].reload
        h.update(p, 1 / 60, [])
        h.updateMatrixWorld(true)
        // A hand that has let go of the gun touches the part it carries.
        const { leftFree, rightFree } = h.handling.work
        for (const [hand, free] of [[main, rightFree], [support, leftFree]] as const) if (hand.visible && !free) touch(h, hand, name + ' ' + p.reload)
      }
  }
})

test('the chainsaw is held in two hands with its guide bar in view', () => {
  const h = new Hands()
  hold(h, 'Chainsaw')
  const camera = new T.PerspectiveCamera(70, 16 / 9, 0.045, 10)
  camera.updateMatrixWorld()
  const { pivots } = arsenal('Chainsaw')!
  const seen = (name: string) => new T.Vector3(...pivots[name].at).applyMatrix4(h.matrixWorld).project(camera)
  const nose = seen('chainNose'),
    handle = seen('support')
  assert.ok(Math.abs(nose.x) < 0.9 && Math.abs(nose.y) < 0.9)
  assert.ok(handle.x - nose.x > 0.2, 'the bar reaches past the front handle')
  const left = h.getObjectByName('left glove') as T.Mesh
  assert.ok(left.visible)
  const grip = new T.Vector3(...pivots.support.at)
  assert.ok(tree(left.geometry).closestPointToPoint(left.worldToLocal(h.localToWorld(grip)))!.distance < 0.03)
})
