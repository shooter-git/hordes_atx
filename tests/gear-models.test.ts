import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { after } from 'node:test'
import * as T from 'three'
import { arsenal, arsenalReady, closeArsenal } from '../src/arsenal'
import { finishNames } from '../src/arsenalShade'
import { balloonModel } from '../src/balloonModel'
import { Burden } from '../src/burden'
import { refill } from '../src/filling'
import { chargePad, cockpitFrame, grackleModel, lookThrough, machineGun, show, supplyCrate } from '../src/grackle'
import { fittedPart, gogglesCase, kitCase, speakerModel, streetEntrance } from '../src/kitArt'
import { batteryPack, kits, type Kit, type Player, type Vehicle } from '../src/sim'
import { kitName, mariachi } from '../src/upgrades'
import { packedWing } from '../src/paramotor'
import { animateWing, wingModel } from '../src/wingModel'
import { openGear, openModels } from './armoury'

// Made while the files were still on their way, as at the start of a run.
const early = { kit: kitCase('flame'), grackle: grackleModel(), cockpit: cockpitFrame(), wing: wingModel(false), pad: chargePad(), balloon: balloonModel(), door: streetEntrance(), goggles: gogglesCase() }
const before = new T.Box3().setFromObject(early.grackle)
await openModels()
const names = await openGear()
after(closeArsenal)
refill()

const every = Object.keys(kits) as Kit[]
const triangles = (name: string, level: 'full' | 'low') => [...arsenal(name, level)!.parts.values()].reduce((n, g) => n + g.index!.count / 3, 0)
const modelledIn = (o: T.Object3D) => {
  let n = 0
  o.traverse((m) => void (m instanceof T.Mesh && m.geometry.attributes.coat && n++))
  return n
}

test('every upgrade has a modelled case that stands on the ground and fits its footprint', () => {
  assert.ok(arsenalReady())
  for (const kit of every) {
    assert.ok(names.includes('Kit ' + kit), kit)
    const o = kitCase(kit)
    assert.ok(modelledIn(o), kit)
    const box = new T.Box3().setFromObject(o)
    assert.ok(Math.abs(box.min.y) < 0.012, kit + ' ground ' + box.min.y)
    assert.ok(box.max.y > 0.3 && box.max.y < 1, kit + ' top ' + box.max.y)
    const [w, d] = o.userData.footprint
    // The gun barrels and the like may reach a little past the case.
    assert.ok(box.max.x - box.min.x < w + 0.5 && box.max.z - box.min.z < d + 0.25, kit)
  }
})

test('models keep to their allowance, near and far', () => {
  const most: Record<string, [number, number]> = {
    Grackle: [60000, 9000], Paramotor: [34000, 6000], 'Street entrance': [16000, 1400], 'Charging pad': [16000, 1800], 'Night vision goggles': [12000, 2200],
  }
  for (const name of names) {
    const [near, far] = most[name] ?? (name.startsWith('Kit ') ? [9000, 1800] : [60000, 9000])
    assert.ok(triangles(name, 'full') <= near, name + ' ' + triangles(name, 'full'))
    assert.ok(triangles(name, 'low') <= far, name + ' far ' + triangles(name, 'low'))
  }
  const size = readFileSync(new URL('../public/models/arsenal/gear.bin', import.meta.url)).length
  assert.ok(size < 6 * 1024 * 1024, 'gear.bin ' + size)
})

test('corners are whole: unit normals, known finishes', () => {
  for (const name of names)
    for (const [part, g] of arsenal(name)!.parts) {
      const n = g.attributes.normal, make = g.attributes.make
      for (let i = 0; i < n.count; i++) {
        assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 0.01, name + ' ' + part)
        if (make) assert.ok(make.getX(i) < finishNames.length, name + ' ' + part)
      }
    }
})

test('what stood in before the files came is replaced once they are here', () => {
  for (const [name, o] of Object.entries(early)) assert.ok(modelledIn(o), name)
  // The same machine in the same place: the sim and the pilot's view depend on it.
  const now = new T.Box3().setFromObject(early.grackle)
  assert.ok(now.min.distanceTo(before.min) < 0.35 && now.max.distanceTo(before.max) < 0.35, JSON.stringify([before, now]))
  assert.equal(early.grackle.children.filter((o) => o.name === 'rotor').length, 8)
})

test('the Grackle carries its gun and upgrades, and its frame thins out for the pilot', () => {
  const o = grackleModel()
  for (const name of ['gun', 'flame-kit', 'pod-lamp', 'lens', 'pod-siren', 'rack']) assert.ok(o.getObjectByName(name), name)
  assert.equal(o.getObjectByName('rack')!.children.filter((c) => c.name === 'grenade').length, 6)
  o.updateMatrixWorld(true)
  const gun = new T.Box3().setFromObject(machineGun())
  assert.ok(Math.abs(gun.min.z + 0.805) < 0.03, 'muzzle ' + gun.min.z)
  const frame = cockpitFrame()
  lookThrough(frame, -1.2)
  const own = frame.userData.own as T.Material[]
  assert.ok(own.length && own.every((m) => m.transparent && m.opacity < 0.3))
  // The street's Grackle keeps its own, solid.
  o.traverse((m) => m instanceof T.Mesh && assert.ok(!own.includes(m.material as T.Material)))
})

test('fitted equipment, crate, pad and speaker are all modelled', () => {
  for (const kit of ['winch', 'cell', 'thermal', 'speaker', 'flares', 'can', 'duster'] as Kit[]) assert.ok(modelledIn(fittedPart(kit, kits[kit].vehicle)!), kit)
  for (const o of [supplyCrate(), chargePad(), speakerModel(), streetEntrance(), balloonModel().getObjectByName('barrel')!, wingModel(true).getObjectByName('pack')!]) assert.ok(modelledIn(o))
  const pad = chargePad(), lamps: boolean[] = []
  show(pad, 'on', false)
  pad.traverse((m) => void (m.name === 'on' && lamps.push(m.visible)))
  assert.deepEqual(lamps, [false, false])
})

test('the paramotor pilot looks out past the pack, up and down', () => {
  const cab = wingModel(true), pack = cab.getObjectByName('pack')!
  const v = { wing: { ...packedWing(), landed: false, inflation: 1 }, driver: 'p', speed: 10.7 } as Vehicle
  for (const aspect of [852 / 393, 393 / 852])
    for (const pitch of [0.4, 0, -0.7, -1.4]) {
      const camera = new T.PerspectiveCamera(70, aspect, 0.01, 10)
      cab.rotation.x = -pitch
      animateWing(cab, v, 1 / 60, aspect, pitch)
      cab.updateMatrixWorld(true)
      for (const x of [-0.9, -0.4, 0, 0.4, 0.9])
        for (const y of [-0.9, -0.4, 0, 0.4, 0.9]) {
          // Straight down, the seat shows beside the legs.
          if (pitch < -1 && Math.abs(x) > 0.5) continue
          const ray = new T.Raycaster()
          ray.setFromCamera(new T.Vector2(x, y), camera)
          const first = ray.intersectObject(cab)[0]?.object
          pack.traverse((o) => assert.ok(o !== first, [aspect, pitch, x, y].map((n) => n.toFixed(1)).join(' ')))
        }
    }
})

test('a carried load is seen from the moment it is picked up until it is put down', () => {
  const own = new Burden(), friend = new Burden(true)
  const p = { hp: 100, yaw: 0, speed: 3, vehicle: '', carry: '' } as unknown as Player
  own.update(p, 0.016, 0, 1.6)
  assert.equal(own.visible, false)
  for (const carry of [...every.map((k) => kitName[k]), batteryPack, mariachi]) {
    p.carry = carry
    own.update(p, 0.016, 0, 1.6)
    friend.carry(carry)
    assert.ok(own.visible && modelledIn(own) && friend.visible && modelledIn(friend), carry)
  }
  p.vehicle = 'v'
  own.update(p, 0.016, 0, 1.6)
  assert.equal(own.visible, false)
  friend.carry('')
  assert.equal(friend.visible, false)
})
