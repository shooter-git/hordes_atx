import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { City, within as inside } from '../src/city'
import { congressWalls } from '../src/congressWalls'
import { Batch } from '../src/mesh'
import { northExterior } from '../src/northExterior'
import data from '../src/data/buildingsNow.json'
import { current, isAdded, isGone, isNow, nowHeight, nowRows, standing } from '../src/nowPlan'
import { parkingPoint, parkingSites } from '../src/parkingSites'
import { createSim, sky } from '../src/sim'
import { sports } from '../src/sportsPlan'
import { streetModel } from '../src/streetModels'
import { styleOf } from '../src/uptownLooks'
import { cutOf, uptownPlates } from '../src/uptownPlan'
import type { Building, Point, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const built = city.world.buildings.filter((b) => isNow(b.id) && !isGone(b.id))
const lost = city.world.buildings.filter((b) => isGone(b.id))
const fresh = built.filter((b) => isAdded(b.id))
const added = [...data.new, ...sports.stands]
const area = (p: Point[]) => Math.abs(p.reduce((s, [x, z], i) => s + (x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0]) / 2, 0))
/** A place well inside an outline, whatever its shape. */
function middle(p: Point[]): Point {
  const xs = p.map((a) => a[0]),
    zs = p.map((a) => a[1]),
    [x, X, z, Z] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
  for (const clear of [2, 1, 0.5, 0.1])
    for (let i = 1; i < 12; i++)
      for (let j = 1; j < 12; j++) {
        const q: Point = [x + ((X - x) * ((i * 5) % 12)) / 12, z + ((Z - z) * ((j * 5) % 12)) / 12]
        if (inside(...q, p) && [0, 1, 2, 3, 4, 5, 6, 7].every((k) => inside(q[0] + clear * Math.cos((k * Math.PI) / 4), q[1] + clear * Math.sin((k * Math.PI) / 4), p))) return q
      }
  return [(x + X) / 2, (z + Z) / 2]
}

test('the register keeps its order and its ids, with the new buildings after it', () => {
  assert.deepEqual([lost.length, fresh.length], [data.gone.length, added.length])
  assert.deepEqual(
    city.world.buildings.map((b) => b.id),
    [...world.buildings.map((b) => b.id), ...added.map((b) => b.id)]
  )
  assert.equal(new Set(city.world.buildings.map((b) => b.id)).size, city.world.buildings.length)
  const all = { ...world, buildings: standing(world) }
  assert.equal(standing(all), all.buildings, 'asked twice, it adds nothing')
  const part = { ...world, buildings: world.buildings.slice(0, 40) }
  assert.equal(standing(part), part.buildings, 'a part of the city stays as it was')
  for (const b of built) assert.equal(current(b), b.id.startsWith('now-') ? b : current(b), b.id)
})

test('nothing stands where a building has gone', () => {
  assert.ok(lost.length > 70)
  for (const b of lost) {
    const [x, z] = middle(b.p)
    if (inside(x, z, city.boundary) && !built.some((q) => inside(x, z, q.p, 0.5))) {
      assert.ok(!city.blocked(x, z, 0.35), b.id)
      assert.equal(city.roofTop(x, z, 600), undefined, b.id)
    }
    assert.ok(!parkingSites.some((p) => (p.building ?? p.id) === b.id), b.id)
    const g = new Batch()
    northExterior(b.id)!(b, g, city.ground, true, 0.5, g)
    streetModel(b.id)!.displays(b, g, city.ground)
    assert.equal(g.idx.length, 0, b.id)
  }
})

test('new buildings are solid, clear of the streets and of their neighbours', () => {
  const others = city.world.buildings.filter((b) => !isGone(b.id) && b.h > 0)
  for (const b of fresh) {
    const [x, z] = middle(b.p)
    assert.ok(city.blocked(x, z, 0.35), b.id)
    const top = Math.max(...uptownPlates(b).filter(([p]) => inside(x, z, p)).map((p) => p[2]))
    assert.ok(Math.abs(city.roofTop(x, z, 600)!.y - top) < 0.05, b.id)
    for (const o of others) if (o !== b) assert.ok(!inside(x, z, o.p), b.id + ' stands in ' + o.id)
    for (const r of city.world.roads) {
      if (r.foot || r.bridge) continue
      for (let k = 1; k < r.p.length; k++) {
        const [a, c] = [r.p[k - 1], r.p[k]],
          n = Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) / 2)
        for (let i = 0; i <= n; i++) {
          const q: Point = [a[0] + ((c[0] - a[0]) * i) / n, a[1] + ((c[1] - a[1]) * i) / n]
          assert.ok(!inside(...q, b.p), b.id + ' stands in ' + (r.name ?? 'a street') + ' at ' + q.join())
        }
      }
    }
  }
})

test('every measured building draws near and far without broken numbers, and stays light', () => {
  let near = 0,
    far = 0
  for (const b of built)
    for (const close of [true, false]) {
      const g = new Batch(),
        light = new Batch()
      northExterior(b.id)!(b, g, city.ground, close, 0.577, light)
      if (close) streetModel(b.id)!.displays(b, light, city.ground)
      for (const q of [g, light]) {
        assert.ok(q.pos.every(Number.isFinite) && q.uv.every(Number.isFinite), b.id)
        assert.ok(q.idx.every((i) => i < q.pos.length / 3), b.id)
        // A pane phase that is too large falls out of the shader's range.
        for (let i = 0; i < q.uv.length; i += 2) assert.ok(q.uv[i] < -5000 || q.uv[i] > -1000, b.id)
      }
      const n = g.idx.length / 3
      assert.ok(n > 0 && n < (close ? 60_000 : 8000), [b.id, close, n].join())
      if (close) near += n
      else far += n
    }
  assert.ok(near < 1.3e6 && far < 1.7e5, [near, far].join())
})

test('walls reach the ground all round', () => {
  for (const b of built) {
    if (styleOf(b).kind === 'shed') continue
    const g = new Batch()
    northExterior(b.id)!(b, g, city.ground, false, 0.5, g)
    let low = Infinity
    for (let i = 1; i < g.pos.length; i += 3) low = Math.min(low, g.pos[i])
    assert.ok(low <= Math.min(...b.p.map(([x, z]) => city.ground(x, z))) + 0.3, b.id + ' ends at ' + low)
  }
})

test('measured buildings hide what stands behind them, from any street', () => {
  // A wall that starts above the eye hides nothing, and the lower streets lie
  // twenty metres under Congress.
  let hiding = 0
  for (const b of built) {
    const g = new Batch()
    congressWalls(b, g)
    hiding += +(g.pos.length > 0)
    for (let i = 0; i < g.pos.length; i += 12) assert.ok(g.pos[i + 1] <= city.ground(g.pos[i], g.pos[i + 2]), b.id)
  }
  assert.ok(hiding > built.length * 0.95, `${hiding} of ${built.length}`)
})
test('the roof a visitor stands on is the roof they see', () => {
  let seen = 0
  for (const b of built) {
    const row = nowRows[b.id]
    for (const [p, base, top] of uptownPlates(b)) {
      // The floor of a court lies on the ground of its own spot.
      const low = cutOf(p)?.floor ? Math.min(...p.map((q) => city.ground(...q))) - 1 : row.y - 1
      assert.ok(p.length > 2 && top > (base ?? low) && top < row.y + 110, b.id)
    }
    // Pitched roofs are walked in steps, as on every other street.
    if (row.r || area(b.p) < 60) continue
    const [x, z] = middle(b.p),
      g = new Batch()
    northExterior(b.id)!(b, g, city.ground, false, 0.5, g)
    const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
      drawn = new Raycaster(new Vector3(x, 400, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0]?.point.y,
      solid = city.roofTop(x, z, 600)?.y
    assert.ok(solid !== undefined && Math.abs(drawn - solid) < 1.3, [b.id, drawn, solid].join())
    seen++
    mesh.geometry.dispose()
  }
  assert.ok(seen > 200, String(seen))
})

test('heights agree with their rows, and the new towers with their record', () => {
  for (const b of built) if (!isAdded(b.id)) assert.ok(Math.abs(b.h - nowHeight(nowRows[b.id])) < 0.01, b.id)
  for (const [id, h] of [['now-2313', 95.1], ['now-2200', 92.5], ['588686', 66.4], ['663192', 70.5]] as const)
    assert.ok(Math.abs(nowHeight(nowRows[id]) - h) < 4, id)
})

test('garage decks that can be driven stay under the measured roofs', () => {
  const mine = parkingSites.filter((p) => isNow(p.building ?? p.id))
  assert.ok(mine.length > 8)
  for (const p of mine) {
    const plates = uptownPlates(built.find((b) => b.id === (p.building ?? p.id))!),
      top = p.base + p.rise * p.levels
    let low = 0
    for (let i = 0; i <= 20; i++)
      for (let j = 0; j <= 20; j++) {
        const [x, z] = parkingPoint(p, p.width * (i / 20 - 0.5) * 0.98, 0.5 + ((p.length - 1) * j) / 20)
        const over = plates.filter(([q]) => inside(x, z, q)).map((q) => q[2])
        if (over.length && Math.max(...over) < top + 0.03) low++
      }
    assert.ok(low <= 4, [p.id, low, top].join())
  }
})

test('a game saved before the change puts everyone and everything on a level again', async () => {
  const sim = await createSim(world, ['walker', 'roofer', 'lodger', 'climber'])
  const old = JSON.parse(sim.save())
  delete old.roofRevision
  const { players, zombies, vehicles, pickups } = old.state
  const hall = fresh.find((b) => b.id === 'now-1925')!,
    tower = built.find((b) => b.id === '588686')!,
    empty = lost.find((b) => b.id === '549469')!
  const [hx, hz] = middle(hall.p),
    [tx, tz] = middle(tower.p),
    [ex, ez] = middle(empty.p)
  // On open ground that is now a hall, on a roof now higher, in a lobby and on a roof now gone.
  Object.assign(players.walker, { x: hx, z: hz, y: sim.ground(hx, hz), roof: '', inside: '' })
  Object.assign(players.roofer, { x: tx, z: tz, y: sim.ground(tx, tz) + 34.3, roof: sky, inside: '' })
  Object.assign(players.lodger, { x: ex, z: ez, y: sim.ground(ex, ez), roof: '', inside: '549469' })
  Object.assign(players.climber, { x: ex + 2, z: ez, y: sim.ground(ex, ez) + 14, roof: '549469', inside: '' })
  Object.assign(zombies[0], { x: hx + 3, z: hz, y: sim.ground(hx, hz), roof: '', inside: '' })
  delete zombies[0].wall
  Object.assign(zombies[1], { x: ex, z: ez + 1, y: sim.ground(ex, ez), roof: '', inside: '549469' })
  const car = vehicles.find((v: { name: string }) => v.name === 'Pickup') ?? vehicles.find((v: { air?: unknown; wing?: unknown; bag?: unknown }) => !v.air && !v.wing && !v.bag)
  Object.assign(car, { x: hx, z: hz + 4, y: sim.ground(hx, hz), driver: '' })
  const craft = vehicles.find((v: { name: string }) => v.name === 'Grackle')
  Object.assign(craft, { x: tx, z: tz + 1, y: sim.ground(tx, tz) + 34.3, driver: '' })
  craft.air.landed = true
  Object.assign(pickups[0], { x: tx + 1, z: tz, y: sim.ground(tx, tz) + 34.3, inside: '' })
  const text = JSON.stringify(old)
  sim.load(text)
  const now = sim.state
  const standsAt = (a: { x: number; y: number; z: number }) => Math.abs(sim.support(a.x, a.z, a.y + 0.1).y - a.y)
  for (const id of ['walker', 'lodger', 'climber']) {
    const p = now.players[id]
    assert.ok(!sim.blocked(p.x, p.z, 0.35) && standsAt(p) < 0.1 && !p.inside && !p.roof, id)
  }
  const { roofer } = now.players
  assert.ok(standsAt(roofer) < 0.1 && roofer.roof === sky && roofer.y > sim.ground(tx, tz) + 50, String(roofer.y))
  for (const m of now.zombies.slice(0, 2)) assert.ok(!sim.blocked(m.x, m.z, 0.35) && !m.inside, m.id)
  const parked = now.vehicles.find((v) => v.id === car.id)!
  assert.ok(!sim.blocked(parked.x, parked.z, 1.2))
  assert.ok(standsAt(now.vehicles.find((v) => v.id === craft.id)!) < 0.1)
  assert.ok(standsAt(now.pickups.find((a) => a.id === pickups[0].id)!) < 0.1)
  // Once moved, a save opens as it was written, and two players' copies agree.
  const saved = sim.save()
  sim.load(saved)
  assert.equal(sim.save(), saved)
  sim.load(text)
  assert.equal(sim.save(), saved)
})

test('no two rows share a building, and each is one the city knows', () => {
  const known = new Map<string, Building>(city.world.buildings.map((b) => [b.id, b]))
  for (const id of Object.keys(nowRows)) assert.ok(known.has(id) && !isGone(id), id)
  for (const id of Object.keys(data.outlines)) assert.ok(nowRows[id], id)
})
