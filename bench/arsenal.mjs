// How the weapons fare on open ground, for keeping the game's difficulty in
// view when their handling changes:
//   node --import tsx bench/arsenal.mjs [source directory] [weapon,weapon]
// Prints, per weapon: seconds and shots to stop one walker met at 12 m (3 m
// for melee), then kills and health lost against a crowd of thirty in 25 s.
// The same simple hands play every weapon: they aim at the nearest body's
// neck, back away when it is close and reload when empty.
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const root = pathToFileURL(resolve(process.argv[2] ?? '.') + '/').href
const { createSim, weapons } = await import(root + 'src/sim.ts')
const field = {
  buildings: [{ id: 'hall', h: 50, p: [[220, 15], [240, 15], [240, 35], [220, 35]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function arena(name) {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], gas: [], pickups: [], caches: [], infiltration: false, secondsPerHour: 1e9 })
  s.players.one.gear = [{ name, ammo: weapons[name].mag, reserve: 9999 }]
  Object.assign(s.players.one, { x: 0, y: 4, z: 100, yaw: 0, pitch: 0, slot: 0, cooldown: 0, reload: 0, hp: 100 })
  return { sim, s, p: s.players.one }
}
function play({ sim, s, p }, ticks, aim, done, refill) {
  const w = weapons[p.gear[0].name]
  let shots = 0, lost = 0, hp = p.hp, t = 0
  for (; t < ticks && !done(); t++) {
    let best, near = Infinity
    for (const m of s.zombies) {
      if (m.hp <= 0) continue
      const d = Math.hypot(m.x - p.x, m.z - p.z)
      if (d < near) { near = d; best = m }
    }
    const c = { assist: false, aim: aim && near > 5 }
    if (best) {
      c.yaw = Math.atan2(best.x - p.x, p.z - best.z)
      c.pitch = Math.atan2(best.y + (best.kind === 'crawler' ? 0.45 : 1.3) - p.y - 1.62, near)
      c.fire = near < (w.kind === 'melee' ? w.range : Math.min(35, w.range))
      if (w.kind === 'melee' ? near < 1.7 : near < 6) c.forward = -1
      if (w.kind === 'melee' && near > w.range) c.forward = 1
    }
    if (refill && !p.gear.length) return { t, shots, lost }
    if (refill) p.gear[0].ammo = Math.max(p.gear[0].ammo, w.reload ? 0 : 5)
    shots += sim.step({ one: c }).filter((e) => e.type === 'shot').length
    if (p.hp < hp) lost += hp - p.hp
    hp = p.hp = 100
  }
  return { t, shots, lost }
}
const pad = (v, n) => String(v).padStart(n)
console.log('weapon'.padEnd(16), ' one: hip s shots  aimed s shots | crowd of 30, 25 s: kills  lost')
let total = 0, hurt = 0
const only = process.argv[3]?.split(',')
for (const name of Object.keys(weapons)) {
  if (only && !only.includes(name)) continue
  const melee = weapons[name].kind === 'melee'
  const row = []
  for (const aim of [false, true]) {
    let time = 0, shots = 0
    const runs = 8
    for (let i = 0; i < runs; i++) {
      const a = await arena(name)
      const m = a.sim.spawn({ x: (i - 3.5) * 0.4, y: 4, z: 100 - (melee ? 3 : 12) })
      Object.assign(m, { kind: 'shambler', hp: 90, alert: 20 })
      a.p.gear[0].reserve = 990 + i
      const r = play(a, 1200, aim, () => m.hp <= 0, true)
      time += r.t / 60 / runs
      shots += r.shots / runs
    }
    row.push(time.toFixed(2), shots.toFixed(1))
  }
  // One crowd's luck swings a lot: average four arrangements of it.
  let kills = 0, lost = 0, took = 0
  for (let k = 0; k < 4; k++) {
    const a = await arena(name)
    for (let i = 0; i < 30; i++) {
      const t = (i + k * 7.3) * 2.399, d = 9 + ((i + k * 3) % 10) * 1.6
      const m = a.sim.spawn({ x: Math.sin(t * 0.35) * d, y: 4, z: 100 - Math.cos(t * 0.35) * d })
      const kind = i % 11 === 5 ? 'heavy' : i % 6 === 2 ? 'runner' : 'shambler'
      Object.assign(m, { kind, hp: kind === 'heavy' ? 265 : 90, alert: 30 })
    }
    const r = play(a, 1500, false, () => a.s.zombies.every((m) => m.hp <= 0), true)
    kills += a.p.kills / 4
    lost += r.lost / 4
    took += r.t / 240
  }
  total += kills
  hurt += lost
  console.log(name.padEnd(16), pad(row[0], 10), pad(row[1], 5), pad(row[2], 8), pad(row[3], 5), ' |', pad(kills.toFixed(1), 21), pad(Math.round(lost), 5), took.toFixed(1) + ' s')
}
console.log('all'.padEnd(16), total, 'kills,', Math.round(hurt), 'health lost')
