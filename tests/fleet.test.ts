import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { cockpit, rollingFrame, vehicle } from '../src/fleet'
import {
  assemble, assembleCabin, cabinFiles, coat, decodeFleet, dressVehicle, driveCabin, fleetReady, install, installCabin, installKits,
  loadFleet, modelledKit, sources, without, type CabinState, type FleetFile, type Fitted,
} from '../src/fleetModel'
import { vehiclePose, wheelSpans } from '../src/settle'
import { hulls, kits, type Kit, type Vehicle } from '../src/sim'

const folder = 'public/models/fleet/'
await MeshoptDecoder.ready
const read = (entry: string): FleetFile => {
  const [name, part] = entry.split('!')
  const data = readFileSync(folder + name + '.bin')
  return without(decodeFleet(data.buffer.slice(data.byteOffset, data.byteOffset + data.length) as ArrayBuffer, MeshoptDecoder), part)
}
const formerly = Object.fromEntries(
  ['Sedan', 'Police cruiser', 'Pickup', 'City bus', 'Fire truck', 'Golf cart', 'Pedicab', 'Bike', 'E-scooter', 'Kayak', 'Pontoon boat'].map((n) => [n, true])
)
const built = new Map(Object.keys(sources).map((name) => [name, vehicle(name)]))
const car = (name: string, more: Partial<Vehicle> = {}): Vehicle => ({
  id: 'test', name, driver: '1', x: 0, y: 0, z: 0, yaw: 0, hp: 100, speed: 6, inside: '', roof: '', ...more,
})

test('without a page nothing loads and the bodies built in code stay in use', async () => {
  await loadFleet()
  for (const [name, o] of built) {
    assert.equal(fleetReady(name), false)
    assert.equal(o.userData.fleet, undefined)
    assert.ok(o.children.length > 0, name)
  }
  assert.throws(() => decodeFleet(new TextEncoder().encode('<!doctype html>').buffer as ArrayBuffer, MeshoptDecoder))
})

test('the models stay inside their download', () => {
  const bytes = readdirSync(folder).reduce((n, f) => n + statSync(folder + f).size, 0)
  assert.ok(bytes < 6e6, String(bytes))
})

test('each modelled body keeps the size, hubs and tyre contact the simulation uses', () => {
  for (const [name, list] of Object.entries(sources)) {
    const kind: Fitted = assemble(list.map(read))
    install(name, kind)
    const [w, front, rear, h] = hulls[name]
    const { min, max } = kind.parked[0].boundingBox!
    assert.ok(max.x <= w + 0.25 && min.x >= -w - 0.25, name + ' width')
    // The hull leaves room ahead of the bus for mirrors on their arms.
    assert.ok(front + min.z > -0.12 && front + min.z < 0.32 && Math.abs(max.z - rear) < 0.15, `${name} length ${min.z} ${max.z}`)
    // Thin aerials may stand above the hull.
    assert.ok(max.y > h - 0.2 && max.y < h + 1.1, `${name} height ${max.y}`)
    const old = rollingFrame(built.get(name)!)
    const place = (v: T.Vector3) => [v.x, v.y, v.z].map((k) => k.toFixed(3)).join()
    // The newer kinds never had one built in code: a sedan stands in for them.
    const own = name in formerly
    const hubs = kind.wheels.map((k) => place(k.hub)).sort()
    if (own) assert.deepEqual(hubs, old ? old.children.slice(1).map((m) => place(m.position)).sort() : [], name)
    if (hubs.length) {
      const [track, extent] = wheelSpans(car(name))
      assert.ok(Math.abs(Math.max(...kind.wheels.map((k) => k.hub.z)) - extent) < (own ? 0.35 : 0.001), name)
      if (!own) assert.ok(Math.abs(Math.max(...kind.wheels.map((k) => k.hub.x)) - track) < 0.001, name)
    }
    for (const { hub, geometry } of kind.wheels) {
      geometry.computeBoundingBox()
      const r = -geometry.boundingBox!.min.y
      assert.ok(Math.abs(r - hub.y) < 0.004, `${name} tyre ${r} at ${hub.y}`)
    }
    const [near, middle, far] = kind.triangles
    assert.ok(near < 46000 && middle < near * 0.55 && far < 8000 && far <= middle, `${name} ${kind.triangles}`)
  }
})

test('paint is steady for one vehicle and varied along a street', () => {
  const street = Array.from({ length: 40 }, (_, i) => coat('Sedan', 'v' + i))
  assert.deepEqual(street, Array.from({ length: 40 }, (_, i) => coat('Sedan', 'v' + i)))
  assert.ok(new Set(street).size > 4)
  assert.ok(street.filter((c, i) => c === street[i + 1]).length < 12)
  // The bonnet ahead of the driver is the same car's.
  const paint = (o: T.Group) => (o.userData.fleet ?? o.userData.cabin).wear.coat.value[0].getHex()
  installCabin('Sedan', assembleCabin(cabinFiles['Sedan'].map(read)))
  for (const id of ['a', 'b', 'c']) assert.equal(paint(vehicle('Sedan', id)), paint(cockpit('Sedan', id)))
})

test('modelled wheels follow the road, steer and give way to the parked body again', () => {
  for (const name of ['Sedan', 'City bus', 'Fire truck', 'Pedicab', 'Bike']) {
    const o = vehicle(name, 'x'), before = o.children.slice()
    assert.ok(o.userData.fleet)
    const v = car(name)
    const level = (x: number, z: number) => 0.06 * x - 0.09 * z
    assert.ok(vehiclePose(o, v, level, 1))
    const frame = o.children.at(-1)!
    assert.equal(frame.children[0].name, 'frame')
    const tyres = frame.children.slice(1)
    assert.ok(tyres.length >= 2 && tyres.every((t) => t.name === 'wheel'))
    for (const t of tyres) {
      const at = t.getWorldPosition(new T.Vector3())
      assert.ok(Math.abs(at.y - t.position.y - level(at.x, at.z)) < 0.012, name)
    }
    assert.equal(before[0].visible, false)
    assert.equal(vehiclePose(o, { ...v, driver: '', speed: 0 }, level, 1), false)
    assert.deepEqual(o.children, before)
    assert.ok(before[0].visible)
  }
})

test('detail falls away with distance, sooner at Low, and a wreck burns', () => {
  const o = vehicle('Sedan', 'y'), v = car('Sedan', { driver: '', speed: 0 })
  const { body, glass, kind, wear } = o.userData.fleet
  const at = (away: number, quality: number) => {
    dressVehicle(o, v, away, quality, 0, 0, 1 / 60)
    return kind.parked.indexOf(body.geometry)
  }
  assert.deepEqual([3, 25, 90].map((d) => at(d, 2)), [0, 1, 2])
  assert.equal(glass.visible, false)
  assert.equal(at(3, 2), 0)
  assert.equal(glass.visible, true)
  assert.ok(at(30, 0) > at(30, 3))
  assert.equal(wear.wear.value.z, 0)
  v.hp = 0
  dressVehicle(o, v, 5, 2, 1, 0, 1 / 60)
  assert.equal(wear.wear.value.z, 1)
  assert.equal(wear.lamps.value.x, 0)
  v.hp = 100
  v.driver = '1'
  dressVehicle(o, v, 5, 2, 1, 0, 1 / 60)
  assert.ok(wear.lamps.value.x > 0.9 && wear.lamps.value.y > 0)
})

test("the driver's view leaves the road clear and its needles read", () => {
  const ray = new T.Raycaster(), eye = new T.Vector3()
  for (const [name, list] of Object.entries(cabinFiles)) {
    installCabin(name, assembleCabin(list.map(read)))
    const o = cockpit(name, 'z')
    o.updateMatrixWorld(true)
    const solid: T.Object3D[] = []
    o.traverse((m) => {
      if (m instanceof T.Mesh && !(m.material as T.Material).transparent) solid.push(m)
    })
    // The cart's front post stands close by its driver's left.
    for (let yaw = name === 'Golf cart' ? -15 : -18; yaw <= 18; yaw += 3)
      // Couches run up both sides of the barge's deck.
      for (let pitch = name === 'Pontoon boat' ? -3 : -9; pitch <= 15; pitch += 3) {
        const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180
        ray.set(eye, new T.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)))
        assert.equal(ray.intersectObjects(solid, false).length, 0, `${name} blocks ${yaw}, ${pitch}`)
      }
  }
  const o = cockpit('Sedan', 'z'), state = o.userData.cabin as CabinState
  const v = car('Sedan', { speed: 0 }), sun = new T.Vector3(0, 1, 0)
  driveCabin(o, v, sun, 0, 1 / 60)
  const rest = state.speed!.rotation.z, full = state.hull!.rotation.z
  v.speed = 25
  v.hp = 40
  driveCabin(o, v, sun, 0, 1 / 60)
  assert.ok(state.speed!.rotation.z < rest - 1.5 && state.hull!.rotation.z > full + 1.5)
  for (let i = 0; i < 40; i++) {
    v.yaw += 0.02
    driveCabin(o, v, sun, 0, 1 / 60)
  }
  assert.ok(state.steer!.rotation.z < -0.3)
})

test('every kit for a modelled vehicle has its fitted part', () => {
  installKits(read('kits'))
  // Fitted out of sight.
  const hidden = ['fob', 'runflat', 'silencer', 'ejector']
  for (const [kit, { vehicle: name }] of Object.entries(kits))
    if (sources[name] && !hidden.includes(kit)) assert.ok(modelledKit(kit), kit)
  assert.ok(modelledKit('trailer')!.getObjectByName('cargo'))
  assert.ok(modelledKit('rack')!.getObjectByName('load'))
  assert.equal(modelledKit('flame' satisfies Kit), undefined)
})
