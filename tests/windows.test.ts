import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { assemble, decodeFleet, install, panesOf, reveals, sources, without } from '../src/fleetModel'
import { berths, seated } from '../src/seating'
import type { Player, Sfx, Vehicle } from '../src/sim'
import { mostHoles } from '../src/fleetShade'
import { gone, most, open, windowOf, Windows } from '../src/windows'

await MeshoptDecoder.ready
const file = (entry: string) => {
  const [name, part] = entry.split('!'), b = readFileSync(`public/models/fleet/${name}.bin`)
  return without(decodeFleet(new Uint8Array(b).buffer, MeshoptDecoder), part)
}
for (const [name, list] of Object.entries(sources)) install(name, assemble(list.map(file)))

const car = (name: string, yaw = 0.7) => ({ id: name, name, x: 40, y: 3, z: -20, yaw, hp: 100, driver: 'd', speed: 0, riders: [] as string[] }) as unknown as Vehicle
const rider = (v: Vehicle, berth: number, round: number) => {
  const p = { id: 'p' + berth, seat: v.id, berth, yaw: v.yaw + round, pitch: 0, hp: 100 } as unknown as Player
  v.riders!.push(p.id)
  return Object.assign(p, seated(v, p))
}
const shot = (p: Player) => [{ type: 'shot', id: p.id, name: 'Rifle', x: p.x, y: p.y, z: p.z }] as Sfx[]
const closed = Object.keys(sources).filter((n) => berths(car(n)).some((b) => !b.open))

test('glass is told apart pane by pane, and lamps are no windows', () => {
  for (const [name, sides, ends] of [['Sedan', 6, 2], ['Pickup', 2, 2], ['City bus', 14, 1], ['Fire truck', 4, 1], ['Zoox', 2, 2], ['Cybertruck', 4, 1], ['Tesla Model 3', 6, 2], ['State trooper SUV', 6, 2]] as const) {
    const panes = panesOf(name)!
    assert.equal(panes.filter((p) => p.face === 'side').length, sides, name)
    assert.equal(panes.filter((p) => p.face !== 'side').length, ends, name)
  }
  for (const name of Object.keys(sources)) assert.ok(panesOf(name)!.length <= most, name)
})

test('everyone in a cabin has a window beside them, which winds down and stays down', () => {
  assert.ok(closed.length >= 10)
  for (const name of closed)
    for (const [i, b] of berths(car(name)).entries()) {
      if (b.open) continue
      const v = car(name), p = rider(v, i, 0), w = new Windows(), panes = panesOf(name)!, own = windowOf(panes, b.at[0], b.at[2])
      assert.ok(own >= 0 && panes[own].lo[2] - 0.05 <= -b.at[0] && panes[own].hi[2] + 0.05 >= -b.at[0], name + i)
      let last = 0
      for (let t = 0; t < 2; t += 1 / 60) {
        w.update({ vehicles: [v], players: { [p.id]: p }, tick: 100 }, [], 1 / 60)
        const now = w.of(v.id)?.panes[own] ?? 0
        assert.ok(now >= last)
        last = now
      }
      assert.equal(last, name === 'City bus' || name === 'Zoox' ? 0 : open, name + i)
      v.riders = []
      w.update({ vehicles: [v], players: {}, tick: 100 }, [], 1)
      assert.equal(w.of(v.id)?.panes[own] ?? 0, last)
    }
})

test('a shot takes out the glass in its way and nothing else', () => {
  for (const name of closed)
    for (const [i, b] of berths(car(name)).entries()) {
      if (b.open) continue
      for (const yaw of [0, 2.1, -1.3]) {
        const v = car(name, yaw), p = rider(v, i, Math.sign(b.at[2]) * 1.4), w = new Windows(), burst: { at: { x: number; z: number }; whole: boolean }[] = []
        const hit = (at: { x: number; z: number }, _: unknown, whole: boolean) => void burst.push({ at, whole })
        w.update({ vehicles: [v], players: { [p.id]: p }, tick: 100 }, shot(p), 1 / 60, hit)
        const own = windowOf(panesOf(name)!, b.at[0], b.at[2]), { panes } = w.of(v.id)!
        assert.equal(panes[own], gone, name + i)
        assert.equal(panes.filter((x) => x === gone).length, 1)
        assert.ok(Math.hypot(burst[0].at.x - p.x, burst[0].at.z - p.z) < 1.2, name + i)
        w.update({ vehicles: [v], players: { [p.id]: p }, tick: 100 }, shot(p), 1 / 60, hit)
        assert.equal(burst.length, 1)
      }
    }
})

test('a windscreen cracks, then goes; a window already down is left alone', () => {
  const v = car('Sedan'), p = rider(v, 0, 0), w = new Windows(), heard: boolean[] = [], panes = panesOf('Sedan')!, front = panes.findIndex((x) => x.face === 'front')
  const fire = () => w.update({ vehicles: [v], players: { [p.id]: p }, tick: 100 }, shot(p), 1 / 60, (_, __, whole) => void heard.push(whole))
  fire()
  const { blow } = w.of('Sedan')!
  assert.ok(blow[3] > 0 && Math.abs(blow[0] - 0.37) < 0.02 && blow[1] > 1.2 && blow[2] < -0.3)
  for (let i = 0; i < 5; i++) fire()
  assert.deepEqual(heard, [false, true])
  assert.equal(w.of('Sedan')!.panes[front], gone)
  for (let i = 0; i < 90; i++) w.update({ vehicles: [v], players: { [p.id]: p }, tick: 100 }, [], 1 / 60)
  Object.assign(p, { yaw: v.yaw + 1.5 })
  Object.assign(p, seated(v, p))
  fire()
  assert.equal(heard.length, 2)
  // The same car in a new run is whole again.
  w.update({ vehicles: [v], players: {}, tick: 1 }, [], 1 / 60)
  assert.equal(w.of('Sedan'), undefined)
})

test('window openings have depth all the way round, for few triangles', () => {
  for (const name of closed)
    for (const part of sources[name].flatMap((f) => file(f).parts)) {
      if (part.kind !== 'glass') continue
      const trim = reveals(part), [near, middle, far] = trim.index
      assert.equal(far.length, 0)
      assert.ok(near.length && near.length / 3 < 900 && middle.length <= near.length, name + ' ' + near.length / 3)
      for (const i of [...near, ...middle]) {
        assert.ok(i < trim.count)
        // Corners come in pairs, the second one a thumb's length inward.
        const o = i - (i % 2), d = Math.hypot(...[0, 1, 2].map((k) => trim.position[o * 3 + k] - trim.position[(o + 1) * 3 + k]))
        assert.ok(Math.abs(d - 0.05) < 0.002)
      }
    }
})

const outside = (v: Vehicle, from: [number, number, number], at: [number, number, number], name = 'Rifle') => {
  const c = Math.cos(v.yaw), s = Math.sin(v.yaw), out = ([x, y, z]: number[]) => ({ x: v.x + x * c - z * s, y: v.y + y, z: v.z + x * s + z * c })
  const eye = out(from), to = out(at), d = [to.x - eye.x, to.y - eye.y, to.z - eye.z]
  const p = { id: 'far', ...eye, y: eye.y - 1.62, yaw: Math.atan2(d[0], -d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) } as unknown as Player
  return { p, events: [...shot(p).map((e) => ({ ...e, name })), { type: 'impact', id: 'b', name: 'vehicle', ...to }] as Sfx[] }
}

test('a round from outside leaves its hole on the line it flew, or takes a window', () => {
  for (const yaw of [0, 2.2, -0.8]) {
    const v = car('Sedan', yaw), w = new Windows(), panes = panesOf('Sedan')!
    const low = outside(v, [6, 1.6, 0], [0.95, 0.6, 0.2])
    w.update({ vehicles: [v], players: { far: low.p }, tick: 100 }, low.events, 1 / 60)
    const g = w.of(v.id)!
    assert.equal(g.holes, 1)
    assert.ok(Math.abs(g.at[0] - 0.95) < 1e-4 && Math.abs(g.at[1] - 0.6) < 1e-4 && Math.abs(g.at[2] - 0.2) < 1e-4)
    assert.ok(g.to[0] < -0.9 && Math.abs(Math.hypot(...g.to.slice(0, 3)) - 1) < 1e-5)
    assert.ok(g.panes.every((x) => !x))
    const high = outside(v, [6, 1.6, 0.3], [0.95, 1.2, 0.3])
    w.update({ vehicles: [v], players: { far: high.p }, tick: 101 }, high.events, 1 / 60)
    const gone_ = panes.filter((_, i) => g.panes[i] === gone)
    assert.equal(gone_.length, 1)
    assert.ok(gone_[0].face === 'side' && gone_[0].lo[0] > 0)
    // A charge of shot leaves several, and the count has a limit.
    for (let i = 0; i < 9; i++) {
      const pellets = outside(v, [6, 1.6, 0], [0.95, 0.6, 0.2], 'Shotgun')
      w.update({ vehicles: [v], players: { far: pellets.p }, tick: 102 }, pellets.events, 1 / 60)
    }
    assert.equal(g.holes, 56)
    assert.ok(g.at.every(Number.isFinite) && g.at.length === mostHoles * 4)
  }
})

test('a blast blows out the windows near it, and petrol does not', () => {
  const near = car('Sedan'), side = { ...car('Tesla Model Y', 0), x: near.x + 7.5 }, far = { ...car('Pickup'), x: near.x + 40 }
  const at = (name: string) => [{ type: 'blast', id: 'p', name, x: near.x, y: near.y, z: near.z }] as Sfx[]
  const w = new Windows(), heard: boolean[] = [], all = { vehicles: [near, side, far], players: {}, tick: 100 }
  w.update(all, at('Molotov'), 1 / 60)
  assert.equal(w.of(near.id), undefined)
  w.update(all, at('Gas line'), 1 / 60, (_, __, whole) => void heard.push(whole))
  assert.ok(panesOf('Sedan')!.every((_, i) => w.of(near.id)!.panes[i] === gone))
  panesOf(side.name)!.forEach((p, i) => p.face === 'side' && assert.equal(w.of(side.id)!.panes[i] === gone, p.lo[0] < 0))
  assert.equal(w.of(far.id), undefined)
  assert.ok(heard.length && heard.length <= 12 && heard.every(Boolean))
})

test('repaired in full or brought back from a wreck, a vehicle has its glass and its skin again', () => {
  const v = car('Sedan'), w = new Windows(), panes = panesOf('Sedan')!
  const p = { id: 'p', x: v.x + 4, y: v.y, z: v.z, yaw: -Math.PI / 2, pitch: 0, hp: 100 } as unknown as Player
  const step = (events: Sfx[] = []) => w.update({ vehicles: [v], players: { p }, tick: 100 }, events, 1 / 60)
  const wreck = () => step([{ type: 'blast', id: 'p', name: 'Pipe bomb', x: v.x + 2, y: v.y, z: v.z }] as Sfx[])
  const broken = () => panes.filter((_, i) => w.of(v.id)!.panes[i] === gone).length
  wreck()
  assert.equal(broken(), panes.length)
  w.of(v.id)!.panes[0] = open
  // Hurt, and only patched up part of the way: still broken.
  for (const hp of [40, 60, 99]) {
    v.hp = hp
    step()
    assert.ok(broken())
  }
  v.hp = 100
  step()
  assert.equal(broken(), 0)
  assert.equal(w.of(v.id)!.panes[0], open, 'what is wound down stays down')
  wreck()
  v.hp = 0
  step()
  assert.ok(broken())
  v.hp = 35
  step()
  assert.equal(broken(), 0)
})
