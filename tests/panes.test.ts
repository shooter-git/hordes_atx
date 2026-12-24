import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { facadeSkin } from '../src/facadeSkin'
import { Batch } from '../src/mesh'
import { glazing, lights, notedPane, opening, openings, Openings, span, wallPane, type Glazed } from '../src/panes'
import { display } from '../src/shopGlass'
import { probeWindows, windowBand } from '../src/windowGrid'

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
const near = (a: number, b: number, off = 0.02) => assert.ok(Math.abs(a - b) < off, `${a} is not ${b}`)
// A plain wall along x at z = 0, seen from +z: ten bays of 3 m, five storeys of 3.5 m.
function wall(style = 0) {
  const g = new Batch()
  g.quad([0, 0, 0], [30, 0, 0], [30, 17.5, 0], [0, 17.5, 0], 0x986358, 10, 5, 0.55, style * 256)
  const m = g.mesh(facadeSkin({ value: 0 }, { value: null }))
  m.geometry.setAttribute('parcel', new T.Float32BufferAttribute(new Float32Array(8), 2))
  m.updateMatrixWorld()
  return m
}
const street = (walls: T.Mesh[], glass: number[] = []): Glazed => ({ collision: walls, glassAt: () => glass })
function shoot(o: Openings, city: Glazed, from: T.Vector3, to: T.Vector3) {
  const hit = new T.Raycaster(from, to.clone().sub(from).normalize()).intersectObjects(city.collision as T.Mesh[], false)[0]
  return o.strike(from, hit?.point ?? to, hit, city)
}
const list = (g: Batch) => glazing(g, g.idx.length)

test('a round through a window of a plain wall takes that whole window, once', () => {
  const city = street([wall()]), o = new Openings(), from = V(7.5, 1.6, 9)
  const first = shoot(o, city, from, V(7.3, 5.4, 0))!
  assert.ok(first.whole)
  // Third bay along, second storey, inside its brick surround.
  near(first.pane.at.x, 7.5)
  assert.ok(first.pane.at.y > 5 && first.pane.at.y < 5.6)
  near(first.pane.wide, 3 * (1 - 2 * 0.22))
  assert.ok(first.pane.out.z > 0.99)
  // Another round through the same hole finds it gone, the next window doesn't.
  assert.equal(shoot(o, city, from, V(7.7, 5.1, 0))!.whole, false)
  assert.equal(o.live, 1)
  assert.equal(shoot(o, city, from, V(10.5, 5.2, 0))!.whole, true)
  assert.equal(o.live, 2)
})

test('a round into the wall between windows breaks nothing', () => {
  const city = street([wall()]), o = new Openings()
  for (const [x, y] of [[9, 5.2], [7.5, 3.6], [0.1, 0.1]]) assert.equal(shoot(o, city, V(x, y, 9), V(x, y, 0)), undefined)
  assert.equal(o.live, 0)
})

test('an open parking deck has no glass, and neither has a wall without the grid', () => {
  assert.equal(opening(5, true), undefined)
  const o = new Openings()
  assert.equal(shoot(o, street([wall(5)]), V(7.5, 1.6, 9), V(7.5, 5.2, 0)), undefined)
  const bare = wall()
  bare.geometry.deleteAttribute('parcel')
  assert.equal(shoot(o, street([bare]), V(7.5, 1.6, 9), V(7.5, 5.2, 0)), undefined)
})

test('every opening stays within its bay, at either level of detail', () => {
  for (let style = 0; style < 17; style++)
    for (const fine of [true, false]) {
      const p = opening(style, fine)
      if (p) assert.ok(p.x0 > 0 && p.x1 < 1 && p.y0 > 0 && p.y1 < 1 && p.x1 - p.x0 > 0.4 && p.y1 - p.y0 > 0.4, `${style} ${fine}`)
    }
})

test('towers of their own are noted by the bay, whatever probe row they carry', () => {
  const g = new Batch()
  g.quad([0, 4, 0], [12, 4, 0], [12, 8, 0], [0, 8, 0], 0x445566)
  windowBand(g, 4, 1, 7)
  probeWindows(g, 0, 0.4)
  g.quad([0, 0, 0], [12, 0, 0], [12, 4, 0], [0, 4, 0], 0x445566)
  const glass = list(g)
  assert.equal(glass.length, span)
  const pane = notedPane(glass, V(4, 6, 0.4), V(0, 0, -1), 1.6)!
  near(pane.at.x, 4.5)
  near(pane.at.y, 6)
  near(pane.wide, 3 * (1 - 2 * 0.033))
  // Past the end of it, or a storey down, there is none.
  assert.equal(notedPane(glass, V(12.4, 6, 0), V(0, 0, -1), 1.6), undefined)
  assert.equal(notedPane(glass, V(4, 3, 0), V(0, 0, -1), 1.6), undefined)
})

test('a shopfront loses the glass between two mullions, and lamps are not glass', () => {
  const g = new Batch()
  const sheet = (kind: number) => {
    g.quad([0, 0.3, 0], [7, 0.3, 0], [7, 3, 0], [0, 3, 0], 0x223344)
    display(g, kind, 7, 3)
  }
  sheet(2)
  sheet(8)
  sheet(9)
  const glass = list(g)
  assert.equal(glass.length, span)
  const many = lights(7)
  assert.equal(many, 4)
  const a = notedPane(glass, V(0.4, 1.5, 0), V(0, 0, -1), 1.6)!,
    b = notedPane(glass, V(2.6, 1.5, 0), V(0, 0, -1), 1.6)!
  assert.equal(a.look[2], 2)
  // Side by side, with nothing between them.
  near(a.at.x + a.wide / 2, b.at.x - b.wide / 2)
  near(a.at.x - a.wide / 2, 0)
})

test("a shop's sheet hides the plain wall's windows behind it", () => {
  const g = new Batch()
  g.quad([0, 0.3, 0.1], [7, 0.3, 0.1], [7, 3, 0.1], [0, 3, 0.1], 0x223344)
  display(g, 2, 7, 3)
  const city = street([wall()], list(g)), o = new Openings()
  assert.equal(shoot(o, city, V(7.5, 1.6, 9), V(7.5, 1.6, 0)), undefined)
  assert.ok(shoot(o, city, V(7.5, 1.6, 9), V(7.5, 5.2, 0)))
})

test('a blast takes the windows in reach that face it, nearest first and only so many', () => {
  const back = wall()
  back.position.z = -3
  back.updateMatrixWorld()
  const city = street([wall(), back])
  for (const [q, most] of [[0, 8], [3, 30]]) {
    const o = new Openings(), at = V(15, 1, 4)
    o.setQuality(q)
    const out = o.blast(at, 13, city)
    assert.ok(out.length > 3 && out.length <= most, `${out.length}`)
    const far = out.map((p) => p.at.distanceTo(at))
    assert.deepEqual(far, [...far].sort((a, b) => a - b))
    assert.ok(far.every((d) => d < 13))
    // None in the wall behind the first.
    assert.ok(out.every((p) => Math.abs(p.at.z) < 0.01))
    // They are out now: a second one there finds fewer.
    assert.ok(o.blast(at, 13, city).length < out.length)
  }
})

test('the oldest are glazed again past the limit, and a new city is whole', () => {
  const walls = Array.from({ length: 8 }, (_, i) => {
    const m = wall()
    m.position.x = 30 * i
    m.updateMatrixWorld()
    return m
  })
  const city = street(walls), o = new Openings()
  o.setQuality(0)
  for (let x = 0; x < 80; x++) shoot(o, city, V(x * 3 + 1.5, 1.6, 9), V(x * 3 + 1.5, 5.2, 0))
  assert.equal(o.live, openings[0])
  o.update(V(120, 2, 9), false)
  assert.equal(o.count, openings[0])
  assert.ok(o.visible)
  // The first is whole again, the last is not.
  assert.equal(shoot(o, city, V(1.5, 1.6, 9), V(1.5, 5.2, 0))!.whole, true)
  assert.equal(shoot(o, city, V(238.5, 1.6, 9), V(238.5, 5.2, 0))!.whole, false)
  // Not from inside a building, nor from the far side of town.
  o.update(V(120, 2, 9), true)
  assert.equal(o.visible, false)
  o.update(V(900, 2, 9), false)
  assert.equal(o.visible, false)
  o.empty()
  o.update(V(120, 2, 9), false)
  assert.equal(o.live + o.count, 0)
})

test('the nearest window is found from a hit on the wall beside it', () => {
  const m = wall(),
    hit = new T.Raycaster(V(9, 3.6, 9), V(0, 0, -1)).intersectObject(m, false)[0]
  assert.equal(wallPane(hit), undefined)
  assert.ok(wallPane(hit, true))
})
