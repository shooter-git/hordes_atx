import { strict as assert } from 'node:assert'
import test from 'node:test'
import * as T from 'three'
import { Flight } from '../src/flight'
import { mountedGun, type Player, type Shot, type Simulation } from '../src/sim'

test('rounds from the mounted gun pass through the projectile renderer', () => {
  const shot = { id: 's1', owner: 'p', name: mountedGun, x: 0, y: 10, z: 0, vx: 0, vy: 0, vz: -900, travel: 0, age: 0, inside: '', hits: [], cone: 0 } as unknown as Shot
  const sim = { state: { shots: [shot] }, predictThrow: () => undefined } as unknown as Simulation
  const p = { id: 'p', inside: '' } as unknown as Player
  const flight = new Flight()
  // A throw here aborts the whole frame, so nothing else is drawn while the gun fires.
  assert.doesNotThrow(() => flight.update(sim, p, new T.PerspectiveCamera()))
  // Supersonic rounds are shown by tracers, not as bodies.
  assert.equal(flight.children.length, 2)
})
