import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createSim } from '../src/sim'

const sim = await createSim(JSON.parse(readFileSync('public/data/world.json', 'utf8')), ['a'], 'marksman')
const s = sim.state,
  p = s.players.a
const sample = structuredClone(s.zombies.find((z) => !z.inside && !z.roof && z.kind === 'shambler')!)
s.infiltration = false

// Places with open ground for five metres on both sides of a fixture.
function spots(kind: string, count: number) {
  const out: { at: (d: number) => [number, number]; across: (q: { x: number; z: number }) => number; yaw: number }[] = []
  const all = sim.props.filter((b) => b.kind === kind)
  for (let i = 0; i < all.length && out.length < count; i += kind === 'rack' ? 41 : 3)
    for (const side of [1, -1]) {
      const b = all[i],
        vx = b.vx * side,
        vz = b.vz * side
      const at = (d: number): [number, number] => [b.x + vx * d, b.z + vz * d]
      const open = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].every((d) => {
        const [x, z] = at(d)
return !sim.blocked(x, z, 1) && !sim.wet(x, z) && sim.snag(x, z, 0.6, sim.ground(x, z)) <= 0
      })
      if (open) out.push({ at, across: (q) => (q.x - b.x) * vx + (q.z - b.z) * vz, yaw: Math.atan2(vx, -vz) })
    }
  return out
}

for (const kind of ['rack', 'bench', 'bin'])
  test(`${kind === 'bench' ? 'infected find' : 'people and infected find'} their way round a ${kind} they meet square on`, () => {
    const list = spots(kind, 24)
    assert.ok(list.length >= 6, `${list.length} places to try`)
    for (const { at, across, yaw } of list) {
      const place = at(0).map((v) => v.toFixed(1)).join(', ')
      s.zombies = []
      s.nextWave = 1e9
      Object.assign(p, sim.pos(...at(-4)), { hp: 100 })
      for (let i = 0; i < 300 && across(p) < 1.5; i++) sim.step({ a: { forward: 1, yaw } })
      // A player steers round a bench on their own.
      if (kind !== 'bench') assert.ok(across(p) >= 1.5, `a person is held at ${place}`)
      const stand = sim.pos(...at(5))
      const m = Object.assign(structuredClone(sample), sim.pos(...at(-4)), { hp: 100, alert: 20, tx: stand.x, tz: stand.z })
      s.zombies = [m]
      for (let i = 0; i < 900 && across(m) < 1.5; i++) {
        Object.assign(p, stand, { hp: 100 })
        sim.step({ a: {} })
      }
      assert.ok(across(m) >= 1.5, `an infected is held at ${place}`)
    }
  })
