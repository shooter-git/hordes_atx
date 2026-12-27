import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { Batch } from '../src/mesh'
import { openParking, sealed } from '../src/parkingCuts'
import { openBays } from '../src/parkingInterior'
import { court, flats } from '../src/parkingPlan'
import { parkingPoint, parkingSites, type ParkingSite } from '../src/parkingSites'
import { StreetVisibility } from '../src/streetVisibility'

const site = (id: string) => parkingSites.find((p) => p.id === id)!
const at = (p: ParkingSite, u: number, v: number, y: number) => {
  const [x, z] = parkingPoint(p, u, v)
  return new T.Vector3(x, y, z)
}
/** A tall front along v from u to U, with whatever gates belong in it. */
function front(p: ParkingSite, floor: number, ends: [number, number, number, number]) {
  const g = new Batch(),
    [u, v, U, V] = ends,
    [a, b] = [at(p, u, v, floor - 3), at(p, U, V, floor - 3)]
  g.quad([a.x, a.y, a.z], [b.x, b.y, b.z], [b.x, floor + 90, b.z], [a.x, floor + 90, a.z], 0xffffff)
  const cuts = openParking(g, [p], () => floor, undefined, true)
  const m = new T.Mesh(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(g.pos, 3)))
  m.geometry.userData.facadeCuts = cuts
  return { m, cuts }
}
function sees(m: T.Mesh, eye: T.Vector3, to: T.Vector3, q: T.Vector3, r = 1) {
  const c = new T.PerspectiveCamera(70, 1.6, 0.05, 900)
  c.position.copy(eye)
  c.lookAt(to)
  c.updateMatrixWorld()
  const view = new StreetVisibility()
  view.begin(c, [m])
  return view.visible(new T.Box3().setFromCenterAndSize(q, new T.Vector3(r, r, r)))
}

test('a wall with a garage gate hides the city beyond the garage and nothing in it', () => {
  for (const id of ['1329364w', '1329364', '734506']) {
    const p = site(id),
      floor = p.base + p.rise * (p.entryLevel ?? 0),
      w = p.width / 2,
      { m, cuts } = front(p, floor, [-w - 14, 0, w + 14, 0])
    assert.deepEqual([...cuts!.open.values()], [[p]])
    const eye = at(p, p.gate, -9, floor + 1.7),
      into = at(p, p.gate, 6, floor + 1.7)
    for (const [u, v] of [
      [p.gate, 3],
      [p.gate, p.length - 2],
      [-w + 2, p.length - 2],
      [w - 2, p.length * 0.6],
    ])
      assert.ok(sees(m, eye, into, at(p, u, v, floor + 1)), [id, u, v].join())
    for (const far of [p.length + 14, p.length + 70]) {
      assert.equal(sees(m, eye, into, at(p, p.gate, far, floor + 2)), false, [id, far].join())
      assert.equal(sees(m, eye, into, at(p, p.gate, far, floor + 2), 6), false, [id, far].join())
    }
    // Higher than the wall as seen from here.
    assert.ok(sees(m, eye, at(p, p.gate, 60, floor + 200), at(p, p.gate, 60, floor + 900)))
  }
})

test('from inside a garage its gate shows the street', () => {
  const p = site('1329364w'),
    floor = p.base + p.rise * p.entryLevel!,
    { m } = front(p, floor, [-30, 0, 30, 0])
  for (const v of [-0.8, 0.5, 4, p.length - 1])
    assert.ok(sees(m, at(p, p.gate, v, floor + 1.7), at(p, p.gate, -40, floor + 1.7), at(p, p.gate, -60, floor + 1.5)), String(v))
})

test('garages open on more sides, and fins beside a gate, hide nothing', () => {
  for (const id of [openBays, flats, court]) {
    const p = site(id)
    assert.equal(sealed(p), false)
    const { cuts } = front(p, p.base + p.rise * (p.entryLevel ?? 0), [-p.width / 2, 0, p.width / 2, 0])
    assert.deepEqual([...cuts!.open.values()], [[]], id)
  }
  const p = site('1329364')
  // Out from the front beside the drive, then a wall that stands in the street.
  for (const ends of [
    [p.gate, -2, p.gate, -0.1],
    [-12, -1.9, 12, -1.9],
  ] as [number, number, number, number][])
    assert.deepEqual([...front(p, p.base, ends).cuts!.open.values()], [[]], ends.join())
})
