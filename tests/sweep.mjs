// End-to-end solo sweep. Uses only player commands after normal clock configuration.
// Run with npm run campaign. It is slower than the CI smoke checks.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createSim } from '../src/sim.ts'
import { sweep } from './sweep-bot.mjs'

const world = JSON.parse(readFileSync(process.argv[2] ?? 'public/data/world.json', 'utf8'))
const sim = await createSim(world, ['scout'], 'marksman')
const s = sim.state,
  p = s.players.scout
s.secondsPerHour = 2
sweep(
  sim,
  process.env.ATX_NO_ASSIST !== '1',
  (cmd) => sim.step({ scout: cmd }),
  (data) => console.log(JSON.stringify(data))
)
console.log({
  won: s.won,
  tick: s.tick,
  kills: p.kills,
  remaining: s.remaining,
  hp: p.hp,
  streak: s.streak,
})
assert.equal(s.won, true)
assert.equal(s.remaining, 0)
assert.equal(s.streak, 24)
