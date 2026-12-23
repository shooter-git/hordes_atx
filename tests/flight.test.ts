import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { Flight, fromHand } from '../src/flight'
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
