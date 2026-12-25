import { readFileSync, writeFileSync } from 'node:fs'
import { within } from '../src/city'
import { northPlan } from '../src/northPlan'
import { setbacks } from '../src/roofPlan'
import { createSim } from '../src/sim'

// How high every building stands in the game, whatever draws it: a grid of
// points over each outline with the roof (or ground) the simulation has there.
// pipeline/buildings_now.py lays them over the 2017 flight.
const world = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const sim = await createSim(world, ['p'], 'runner')
const rooms = new Set(sim.access.map((a) => a.id))
const out: Record<string, { how: string; room: number; foot: number; at: number[][] }> = {}
for (const b of sim.world.buildings) {
  if (b.p.length < 3) continue
  const xs = b.p.map((p) => p[0]),
    zs = b.p.map((p) => p[1])
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)],
    step = Math.max(1, Math.sqrt(((x1 - x0) * (z1 - z0)) / 500)),
    at: number[][] = []
  for (let x = x0 + step / 2; x < x1; x += step)
    for (let z = z0 + step / 2; z < z1; z += step)
      if (within(x, z, b.p)) at.push([x, z, sim.roofTop(x, z, 600)?.y ?? sim.ground(x, z)].map((v) => Math.round(v * 100) / 100))
  out[b.id] = {
    how: b.landmark ? 'landmark' : northPlan(b.id) ? 'plan' : setbacks[b.id] ? 'layers' : 'plain',
    room: +rooms.has(b.id),
    foot: Math.round(Math.min(...b.p.map(([x, z]) => sim.ground(x, z))) * 100) / 100,
    at,
  }
}
writeFileSync(process.argv[2] ?? '.cache/roof-points.json', JSON.stringify(out))
console.log(Object.keys(out).length, 'outlines')
process.exit(0)
