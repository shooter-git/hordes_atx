import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { aircraft, type Vehicle } from '../src/sim'
import { vehicle } from '../src/fleet'
import { vehiclePose } from '../src/settle'
import { vehicles } from '../src/data/gear.json'

const dt = 1 / 60
function moving(name = 'Sedan'): Vehicle {
  return {
    name,
    driver: '1',
    x: 0,
    y: 0,
    z: 0,
    yaw: 0,
    hp: 100,
    speed: 6,
    inside: '',
    roof: '',
    id: 'test',
  }
}
const flat = () => 0
const wheels = (o: T.Group) => o.children.at(-1)!.children.filter((w) => w.name === 'wheel')
function triangles(o: T.Group) {
  let n = 0
  o.traverseVisible((m) => {
    if (m instanceof T.Mesh) n += m.geometry.index.count / 3
  })
  return n
}
test('each occupied land vehicle follows a bank at arbitrary bearings and retains the same visible geometry', () => {
  for (const [name, [, water]] of Object.entries(vehicles)) {
    if (water || aircraft.has(name)) continue
    const o = vehicle(name),
      original = o.children.slice(),
      count = triangles(o)
    const v = moving(name)
    const level = (x: number, z: number) => 0.06 * x - 0.094 * z
    const twin = vehicle(name)
    for (const yaw of [0, 0.9, Math.PI, 4.7]) {
      v.yaw = yaw
      let calls = 0
      assert.ok(
        vehiclePose(
          o,
          Object.freeze({ ...v }),
          (x, z) => {
            calls++
            return level(x, z)
          },
          1
        )
      )
      const tires = wheels(o)
      assert.equal(calls, tires.length)
      assert.equal(
        tires.length,
        name === 'Fire truck' ? 6 : name === 'Pedicab' ? 3 : ['Bike', 'E-scooter'].includes(name) ? 2 : 4
      )
      for (const tire of tires) {
        const hub = tire.getWorldPosition(new T.Vector3())
        const r = tire.position.y
        assert.ok(Math.abs(hub.y - r - level(hub.x, hub.z)) < 0.01, name + ' axle mismatch')
      }
      assert.equal(triangles(o), count)
      assert.equal(triangles(twin), count)
    }
    assert.equal(vehiclePose(o, { ...v, speed: 0, driver: '' }, flat, dt), false)
    assert.deepEqual(o.children, original)
    assert.equal(triangles(o), count)
  }
})
test('front wheels turn inward, wheel travel reverses and springs settle', () => {
  const o = vehicle('Sedan'),
    v = moving()
  vehiclePose(o, v, flat, dt)
  v.z = -0.1
  vehiclePose(o, v, flat, dt)
  const [left, right, rear] = wheels(o)
  assert.ok(Math.abs(left.rotation.x + 0.1 / 0.33) < 0.0001)
  v.z = 0
  v.speed = -6
  vehiclePose(o, v, flat, dt)
  assert.ok(Math.abs(rear.rotation.x) < 0.0001)
  v.yaw = 0.01
  v.speed = 7
  v.z = -0.1
  vehiclePose(o, v, flat, dt)
  assert.ok(right.rotation.y < left.rotation.y && left.rotation.y < 0)
  assert.equal(rear.rotation.y, 0)
  const step = (x: number, z: number) => (x > 0 && z < 0 ? 0.11 : 0)
  vehiclePose(o, v, step, dt)
  assert.ok(right.position.y > left.position.y)
  assert.ok(o.position.y > 0 && o.position.y < 0.0275)
  for (let i = 0; i < 100; i++) vehiclePose(o, v, flat, dt)
  assert.ok(Math.abs(o.position.y) < 1e-6 && Math.abs(right.position.y - 0.33) < 1e-6)
  assert.ok(Math.abs(right.rotation.y) < 1e-6)
})
test('boats, wrecks and unoccupied parked vehicles use the original renderer', () => {
  for (const name of ['Pontoon boat', 'Kayak', 'City bus']) {
    const o = vehicle(name),
      v = moving(name)
    const initial = triangles(o)
    if (name === 'City bus') {
      assert.ok(vehiclePose(o, v, flat, dt))
      v.hp = 0
    }
    const current = o.position.clone()
    assert.equal(
      vehiclePose(o, v, () => assert.fail('inactive wheel probe'), dt),
      false
    )
    assert.equal(triangles(o), initial)
    assert.deepEqual(o.position, current)
  }
})

test('bridge edges, wrapped headings and out-of-view jumps keep the chassis stable', () => {
  const o = vehicle('Fire truck'),
    v = moving('Fire truck')
  v.y = 20
  v.yaw = Math.PI - 0.001
  vehiclePose(o, v, (x) => (x > 0 ? 20 : 0), dt)
  assert.ok(Math.abs(o.position.y - 20) < 1e-6)
  v.yaw = -Math.PI + 0.001
  v.z = 0.1
  vehiclePose(o, v, () => 20, dt)
  assert.ok(Math.abs(wheels(o)[0].rotation.y) < 0.05)
  v.z = 200
  v.y = 0
  vehiclePose(o, v, flat, dt)
  assert.equal(o.position.y, 0)
  assert.ok(wheels(o).every((tire) => Math.abs(tire.rotation.x) < 0.3))
})
