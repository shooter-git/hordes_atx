import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { Flight, fromHand } from '../src/flight'
import { bazooka, rocketLauncher } from '../src/launchers'
import { mountedGun, type Player, type Shot, type Simulation } from '../src/sim'

test('rounds from the mounted gun pass through the projectile renderer', () => {
  const shot = { id: 's1', owner: 'p', name: mountedGun, x: 0, y: 10, z: 0, vx: 0, vy: 0, vz: -900, travel: 0, age: 0, inside: '', hits: [], cone: 0 } as unknown as Shot
  const sim = { state: { shots: [shot] }, predictThrow: () => undefined, predictDrop: () => undefined } as unknown as Simulation
  const p = { id: 'p', inside: '' } as unknown as Player
  const flight = new Flight()
  // A throw here aborts the whole frame, so nothing else is drawn while the gun fires.
  assert.doesNotThrow(() => flight.update(sim, p, new T.PerspectiveCamera()))
  // Supersonic rounds are shown by tracers, not as bodies.
  assert.equal(flight.children.length, 2)
})

test('what is only there to aim by shows in the goggles and is no lamp to them', () => {
  const path = Array.from({ length: 40 }, (_, i) => ({ x: 0, y: 2, z: -i / 2 })),
    p = { id: 'p', inside: '' } as unknown as Player,
    looks = (gain: number | undefined, drop?: object) => {
      const flight = new Flight()
      flight.update({ state: { shots: [] }, predictThrow: () => path, predictDrop: () => drop } as unknown as Simulation, p, new T.PerspectiveCamera(), undefined, gain)
      return flight.children.map((o) => (o as T.Mesh).material as T.MeshBasicMaterial)
    }
  // The arc and the ring where it lands, and the ring of a bomb, too low or not.
  for (const drop of [undefined, { path, low: false }, { path, low: true }]) {
    const plain = looks(undefined, drop),
      green = looks(16, drop)
    for (const [i, m] of plain.entries()) {
      const more = (green[i].color.g * 16) / m.color.g
      assert.ok(more > 3 && more < 6, String(more))
      // It lowers the alpha a lamp is told by, whatever it is drawn over.
      assert.deepEqual([m.blending, m.blendSrcAlpha, m.blendDstAlpha], [T.CustomBlending, T.ZeroFactor, T.SrcAlphaFactor])
      assert.ok(m.opacity <= 0.92)
    }
  }
})

test('a thrown item leaves the hand and is on its true path a fifth of a second later', () => {
  const camera = new T.PerspectiveCamera(), at = new T.Vector3(), p = { id: 'p', inside: '' } as unknown as Player
  const shot = (age: number, owner = 'p') => ({ id: 's', owner, name: 'Molotov', x: 1, y: 2, z: -3, vx: 0, vy: 0, vz: -15, age, inside: '' }) as unknown as Shot
  assert.ok(fromHand(shot(0), p, camera, at) > 0.9)
  assert.ok(at.x > 1 && at.y < 2 && at.z < -3, 'right of, below and ahead of the eye')
  for (const s of [shot(0.2), shot(0, 'someone else')]) {
    assert.equal(fromHand(s, p, camera, at), 0)
    assert.deepEqual(at.toArray(), [1, 2, -3])
  }
})

test("the shooter's flare leaves the barrel, low and to the right unless the sights are up", () => {
  const camera = new T.PerspectiveCamera(), at = new T.Vector3()
  const shot = (name: string, age: number) => ({ id: 's', owner: 'p', name, x: 1, y: 2, z: -3, vx: 0, vy: 0, vz: -60, age, inside: '' }) as unknown as Shot
  const from = (name: string, age: number, aim = false) => {
    // Nothing is held out in the hand: it is a round, not a throw.
    assert.equal(fromHand(shot(name, age), { id: 'p', inside: '', aim } as unknown as Player, camera, at), 0)
    return at.toArray().map((v) => +v.toFixed(3))
  }
  assert.deepEqual(from('Flare gun', 0), [1.15, 1.88, -3])
  assert.deepEqual(from('Flare gun', 0, true), [1, 1.95, -3])
  assert.deepEqual(from('Flare gun', 0.2), [1, 2, -3], 'on its true path')
  assert.deepEqual(from('Rifle', 0), [1, 2, -3], 'other rounds keep theirs')
})

test('a rocket leaves the mouth of the tube, and is seen on its way', () => {
  const camera = new T.PerspectiveCamera(), at = new T.Vector3()
  for (const name of [rocketLauncher, bazooka]) {
    const shot = (age: number) => ({ id: 's', owner: 'p', name, x: 1, y: 2, z: -3, vx: 0, vy: 0, vz: -100, travel: 0, age, inside: '', hits: [], cone: 0 }) as unknown as Shot
    const from = (age: number, aim: boolean) => {
      assert.equal(fromHand(shot(age), { id: 'p', inside: '', aim } as unknown as Player, camera, at), 0)
      return at.toArray().map((v) => +v.toFixed(3))
    }
    assert.deepEqual(from(0, false), [1.2, 1.875, -3])
    assert.deepEqual(from(0, true), [1.105, 1.95, -3])
    assert.deepEqual(from(0.2, true), [1, 2, -3], 'on its true path')
    const flight = new Flight(), before = flight.children.length
    flight.update({ state: { shots: [shot(0.3)] }, predictThrow: () => undefined, predictDrop: () => undefined } as unknown as Simulation, { id: 'p', inside: '' } as unknown as Player, camera)
    assert.equal(flight.children.length, before + 1)
    const nose = new T.Vector3(0, 0, 1).applyQuaternion(flight.children[before].quaternion)
    assert.ok(nose.z < -0.99, 'nose first')
  }
})

test("another player's shots and throws leave the barrel or the hand they are seen with", () => {
  const camera = new T.PerspectiveCamera(), at = new T.Vector3(), p = { id: 'p', inside: '' } as unknown as Player
  const shot = (name: string, age: number, owner = 'other') => ({ id: 's', owner, name, x: 1, y: 2, z: -3, vx: 0, vy: 0, vz: -15, age, inside: '' }) as unknown as Shot
  const leaves = (id: string, out: T.Vector3) => (id === 'other' ? out.set(0.25, -0.25, -0.5) : undefined)
  for (const name of ['Rifle', 'Molotov']) {
    fromHand(shot(name, 0), p, camera, at, leaves)
    assert.deepEqual(at.toArray(), [1.25, 1.75, -3.5], name)
    fromHand(shot(name, 0.2), p, camera, at, leaves)
    assert.deepEqual(at.toArray(), [1, 2, -3], name + ' on its true path')
    // Somebody who is not drawn: straight from where the simulation has it.
    fromHand(shot(name, 0, 'nobody'), p, camera, at, leaves)
    assert.deepEqual(at.toArray(), [1, 2, -3], name)
  }
})
