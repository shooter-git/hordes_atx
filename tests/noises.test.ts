/* eslint-disable @typescript-eslint/no-explicit-any -- it reaches for what only the simulation itself calls */
// Which of today's noises turn back someone who was let go. Each is tried on a
// walker with somewhere else to be while the pacing says nobody may be bitten.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import type { World } from '../src/world'
import { newPace } from '../src/pace'
import { createSim, vehicles } from '../src/sim'
const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8')) as World
test('who turns back one that has let go', { timeout: 300000 }, async () => {
  const out: Record<string, boolean> = {}
  const noises: [string, (sim: any, p: any, v: any) => void][] = [
    ['startle (a shot)', (sim, p) => sim.startle(p, '', 140)],
    ['call (a lure)', (sim, p) => sim.call({ kind: 'speaker', x: p.x, y: p.y, z: p.z, radius: 80 })],
    ['summon (horn, jingle)', (sim, _, v) => sim.summon(v, 90)],
    ['engineNoise (powered wing)', (sim, _, v) => { sim.state.tick = Math.ceil(sim.state.tick / 30) * 30 - 3; sim.engineNoise(v, 90) }],
    ['wail (aircraft siren)', (sim, _, v) => { sim.state.tick = Math.ceil(sim.state.tick / 30) * 30; sim.wail(v) }],
    ['pulse (police lights)', (sim, _, v) => { sim.state.tick = Math.ceil(sim.state.tick / 30) * 30; sim.pulse(v) }],
    ['smell (grill)', (sim, _, v) => sim.smell(v)],
    ['shoveOff (a shove)', (sim, p) => sim.shoveOff(p)],
    ['arena.rouse (creatures)', (sim, p) => sim.arena.rouse(sim.probe, p, 25)],
  ]
  const sim: any = await createSim(world, ['p'])
  const s = sim.state
  const p = s.players.p
  s.pace = newPace(5)
  for (const [name, make] of noises) {
    s.zombies = []
    const m = sim.spawn({ x: p.x + Math.sin(p.yaw) * 1.1, y: p.y, z: p.z - Math.cos(p.yaw) * 1.1 }, '', 'shambler', true)
    sim.probe = m
    s.pace.spared = s.tick + 3600
    m.trek = { x: p.x + 60, z: p.z }
    m.alert = 0
    sim.awake.length = 0; sim.awake.push(m)
    const v = s.vehicles.find((v: any) => vehicles[v.name])
    make(sim, p, { ...v, x: p.x + 5, y: p.y, z: p.z })
    out[name] = m.alert > 0
  }
  console.log(JSON.stringify(out, null, 1))
  for (const [name, woke] of Object.entries(out)) assert.equal(woke, name.startsWith('arena'), name)
})
