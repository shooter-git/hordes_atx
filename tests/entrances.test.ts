import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { createSim } from '../src/sim'
import { dist } from '../src/city'
import { inLane } from '../src/clearance'
import { boothId, payBooth } from '../src/eastAvenuePlan'
import { plainDoor } from '../src/entrances'
import { bodyWalls, library } from '../src/lbjPlan'
import spots from '../src/data/entrances.json'
import type { Point, World } from '../src/world'
import { joinZilker, unpackZilker } from '../src/zilker'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const whole = joinZilker(world, await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer))
const sim = await createSim(whole, ['one'])
const plain = sim.access.filter(plainDoor)

function toOutline(ring: Point[], x: number, z: number) {
  let best = Infinity
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length],
      t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)))
    best = Math.min(best, Math.hypot(ax + t * (bx - ax) - x, az + t * (bz - az) - z))
  })
  return best
}

test('every plain entrance hangs on its building, at a spot measured on the drawn wall', () => {
  assert.ok(plain.length > 60)
  for (const a of plain) {
    assert.ok(a.id in spots, a.id + ' has no measured spot')
    // The outline as it stands today, which world.json may not have.
    const b = sim.world.buildings.find((b) => b.id === a.id)!,
      ring = b.id === boothId ? payBooth(b).rect : b.id === library ? bodyWalls.p : b.p
    assert.ok(toOutline(ring, a.front!.x, a.front!.z) < 1.3, `${a.id} hangs ${toOutline(ring, a.front!.x, a.front!.z).toFixed(2)} m off its wall`)
  }
  assert.deepEqual(Object.keys(spots).filter((id) => !plain.some((a) => a.id === id)), [])
})

test('a player stands free before the doors, squarely in front, and can go in', () => {
  const p = sim.state.players.one
  for (const { id, front, door } of plain) {
    const { x, z, y, yaw } = front!,
      ahead = (door.x - x) * Math.sin(yaw) + (door.z - z) * Math.cos(yaw),
      aside = (door.x - x) * Math.cos(yaw) - (door.z - z) * Math.sin(yaw)
    assert.ok(ahead > 1.3 && ahead < 2.8 && Math.abs(aside) < 0.05, `${id}: ${ahead.toFixed(2)} ahead, ${aside.toFixed(2)} aside`)
    assert.ok(!sim.blocked(door.x, door.z, 0.6), id + ' is blocked')
    assert.ok(Math.abs(door.y - y) < 0.35, `${id} has a step of ${(door.y - y).toFixed(2)} m`)
    Object.assign(p, door, { inside: '', roof: '', vehicle: '' })
    assert.ok(sim.access.some((a) => dist(a.door, p) < 3.6))
    assert.match(sim.prompt('one'), /^(Enter|Search|Take|Pick|Drive|Use)/, id)
  }
})

test('there is a way on foot from every plain entrance to a street', () => {
  const step = 0.8
  for (const { id, door } of plain) {
    const seen = new Set(['0,0']),
      queue: Point[] = [[0, 0]]
    let there = false
    for (let k = 0; k < queue.length && k < 40000 && !there; k++) {
      const [i, j] = queue[k]
      // Or well away over open ground, as in the park.
      there = Math.hypot(i, j) * step > 90 || inLane(whole, door.x + i * step, door.z + j * step)
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [a, b] = [i + di, j + dj],
          x = door.x + a * step,
          z = door.z + b * step
        if (seen.has(a + ',' + b) || sim.blocked(x, z, 0.35) || sim.wet(x, z)) continue
        // A wall or a bank too steep to walk is no way out.
        if (Math.abs(sim.ground(x, z) - sim.ground(door.x + i * step, door.z + j * step)) > 0.75) continue
        seen.add(a + ',' + b)
        queue.push([a, b])
      }
    }
    assert.ok(there, `${id}: only ${queue.length} steps round its doors`)
  }
})
