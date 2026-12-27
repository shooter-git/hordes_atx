import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { clearRoads, inLane } from '../src/clearance'
import racks from '../src/data/bikeRacks.json'
import { fixtureId, placeFurniture, type Fixture } from '../src/furniture'
import { createSim } from '../src/sim'
import { profileStreets } from '../src/streetProfiles'
import { measuredStreets, measureStreets } from '../src/streetWidths'
import { standing } from '../src/woods'
import type { Point, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))

test("the City's bicycle racks stand on the walks, clear of streets, walls and each other", async () => {
  const sim = await createSim(world, ['visitor'])
  assert.ok(racks.length > 1500)
  assert.equal(new Set(racks.map((row) => fixtureId({ kind: 'rack', row }))).size, racks.length)
  // Streets as they are drawn, at their surveyed widths.
  measureStreets(world)
  const drawn = measuredStreets(profileStreets(clearRoads(world), world), world)
  const crowded: string[] = [],
    inStreet: string[] = [],
    inWall: string[] = [],
    wet: string[] = []
  const cells = new Map<string, number[][]>()
  for (const row of racks) {
    const [x, z] = row
    if (inLane(drawn, x, z)) inStreet.push(x + ',' + z)
    if (sim.blocked(x, z, 0.4)) inWall.push(x + ',' + z)
    if (sim.wet(x, z)) wet.push(x + ',' + z)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const [a, b] of cells.get(Math.floor(x / 8) + i + ',' + (Math.floor(z / 8) + j)) ?? [])
          if (Math.hypot(a - x, b - z) < 0.75) crowded.push(`${x},${z} beside ${a},${b}`)
    const key = Math.floor(x / 8) + ',' + Math.floor(z / 8)
    cells.set(key, [...(cells.get(key) ?? []), row])
  }
  assert.deepEqual({ crowded, inStreet, inWall, wet }, { crowded: [], inStreet: [], inWall: [], wet: [] })
})

test('a rack is solid, and there is room to pass it', async () => {
  const sim = await createSim(world, ['visitor'])
  const [x, z, a] = racks.find(([x, z]) => Math.hypot(x + 140, z - 884) < 1)!
  const id = fixtureId({ kind: 'rack', row: [x, z, a] })
  assert.ok(sim.snag(x, z, 0.35, sim.ground(x, z)) > 0)
  assert.ok(sim.snag(x - Math.sin(a) * 1.2, z + Math.cos(a) * 1.2, 0.35, sim.ground(x, z)) <= 0)
  assert.ok(id.startsWith('rack@'))
})

test('a rack the game had already is not drawn a second time from the City list', () => {
  const placed: Fixture[] = []
  placeFurniture(world, () => ({ fixtures: placed, trees: [] as Point[] }))
  const city = new Set(racks.map((row) => row.join()))
  const older = placed.filter(({ kind, row }) => kind === 'rack' && !city.has(row.join()))
  assert.equal(older.length, 163)
  // The game had all that the list gives for these places.
  for (const [x, z] of [
    [-374.7, 710.1],
    [-309.3, 715.9],
  ])
    assert.ok(!racks.some(([a, b]) => Math.hypot(a - x, b - z) < 8), `${x}, ${z}`)
})

test('the racks leave the trunks of the street trees their room', () => {
  const close = standing.filter(([x, z]) => racks.some(([a, b]) => Math.hypot(a - x, b - z) < 1.1))
  assert.deepEqual(close, [])
})
