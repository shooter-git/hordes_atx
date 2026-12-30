// Whether a crowd gets to someone, wherever in the city they stand: in every
// district and in the places a street plan doesn't tell of (bridges, creek beds,
// garages, the stadium). For each place one crowd is called for, and it is
// written down who came within twelve metres, how soon, and where the rest were.
//   npx esbuild bench/arrive.mjs --bundle --platform=node --format=esm --outfile=.cache/arrive.out.mjs
//   node .cache/arrive.out.mjs --part=0 --of=4 --out=.cache/arrive-0.json
// --only=Capitol,mid takes those whose name begins so, --walk has them walk about.
import { readFileSync, writeFileSync } from 'node:fs'
import { createSim } from '../src/sim.ts'
import { newPace } from '../src/pace.ts'
import { beginAt, joinStart, usualClock, usualHour } from '../src/opening.ts'
import { mendGround } from '../src/shoalSpans.ts'
import { joinZilker, unpackZilker } from '../src/zilker.ts'
const o = Object.fromEntries(process.argv.slice(2).map((f) => f.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]))
const world = joinZilker(mendGround(JSON.parse(readFileSync('public/data/world.json', 'utf8'))), await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer))
const seed = +(o.seed ?? 5), each = +(o.each ?? 5)
const sim = await createSim(world, ['p'], 'runner', { start: joinStart('congress', seed), horde: 'outbreak' })
sim.state.secondsPerHour = usualClock
beginAt(sim.state, usualHour)
sim.sight = +(o.sight ?? 360)
const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
let r = seed * 7919 + 1
const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
const open = (x, z) => !sim.blocked(x, z, 0.5) && !sim.wet(x, z) && !sim.inStands(x, z, sim.ground(x, z), 0.5)
// ---- Where ----
const places = []
const put = (name, x, z, y) => places.push({ name, x, z, y })
for (const a of sim.state.sectors) {
  // On its streets first, then in its yards and parks.
  const near = world.roads.filter((w) => w.name && !w.bridge && !/IH 35|RAMP|TRN|MOPAC/i.test(w.name)).flatMap((w) => w.p.slice(1).map((b, i) => ({ x: (w.p[i][0] + b[0]) / 2, z: (w.p[i][1] + b[1]) / 2, w: w.name }))).filter((q) => D(q, a) < 210 && open(q.x, q.z))
  for (let i = 0; i < each - 2 && near.length; i++) {
    const [q] = near.splice(Math.floor(rnd() * near.length), 1)
    put(`${a.name} ${i + 1} ${q.w}`, q.x, q.z)
  }
  for (let i = 0, k = 0; i < 2 && k < 400; k++) {
    const x = a.x + (rnd() - 0.5) * 320, z = a.z + (rnd() - 0.5) * 320
    if (!open(x, z)) continue
    put(`${a.name} yard ${++i}`, x, z)
  }
}
const along = (name, from, to, n) => {
  const list = world.roads.filter((w) => w.name === name && !w.bridge).flatMap((w) => w.p.slice(1).map((b, i) => ({ x: (w.p[i][0] + b[0]) / 2, z: (w.p[i][1] + b[1]) / 2 }))).filter((q) => q.z > from && q.z < to && open(q.x, q.z)).sort((a, b) => a.z - b.z)
  for (let i = 0; i < n && list.length; i++) { const q = list[Math.floor(((i + 0.5) * list.length) / n)]; put(`${name} ${Math.round(q.z)}`, q.x, q.z) }
}
along('CONGRESS AVE', 60, 900, 6)
for (const [name, x, z, y] of [
  ['mid Congress bridge', -470, 1349, 20], ['mid First bridge', -782, 1347, 20], ['mid Lamar bridge', -1607, 1017, 20], ['mid Pfluger bridge', -1520, 1020, 20],
  ['stadium bowl', 700, -990], ['stadium outside west', 575, -1000], ['stadium outside north', 700, -1130], ['Waterloo lawn', 380, -60], ['Waterloo creek', 330, -90],
  ['Shoal creek 5th', -1175, 560], ['Shoal creek north', -1010, -250], ['Waller creek 6th', 330, 830], ['Waller creek south', 150, 1500],
  ['station', -1330, 900], ['tracks', -1420, 930], ['dig edge', 330, 900], ['pool', -2990, 1150], ['Zilker lawn', -2600, 1100], ['Capitol lawn', 6, 130], ['under I-35', 560, 700],
]) put(name, x, z, y)
sim.parking.active.filter((_, i) => i % 13 === 4).forEach((a) => {
  const [cx, cz] = a.p ? [a.p.reduce((n, q) => n + q[0], 0) / a.p.length, a.p.reduce((n, q) => n + q[1], 0) / a.p.length] : [a.x, a.z]
  put('garage ' + a.id, cx, cz)
})
// ---- Each ----
const kept = sim.save()
const mine = places.filter((q, i) => (o.only ? o.only.split(',').some((w) => q.name.startsWith(w)) : i % +(o.of ?? 1) === +(o.part ?? 0)))
const out = []
for (const q of mine) {
  const t0 = performance.now()
  sim.load(kept)
  const s = sim.state, p = s.players.p
  const at = q.y || open(q.x, q.z) ? { x: q.x, z: q.z } : sim.free(q.x, q.z, 0.5)
  Object.assign(p, { x: at.x, z: at.z, y: sim.ground(at.x, at.z), inside: '', roof: '', vehicle: '', vy: 0, hp: 100 })
  const home = { x: p.x, z: p.z }
  sim.stale = true
  s.lures = []
  // The street about them is clear, as it would be after a fight.
  for (const m of s.zombies) if (m.hp > 0 && !m.inside && D(m, p) < 40) m.hp = 0
  s.pace = { ...newPace(seed), phase: 'build', since: 1, until: s.tick + 26 * 60, power: 1, peaks: 1 + (out.length % 2), rare: 1e9, did: { alarm: 1e9, herd: 1e9, bells: 1e9, doors: 1e9, false: 1e9, behind: 1e9 } }
  const ids = new Set(), came = new Map(), first = new Map(), at0 = new Map(), yaw0 = rnd() * 6.28
  let peak = 0, spots = 0, tick = 0, look = 0, retry = 0, since = s.pace.since, most = 0, slow = 0
  const costs = []
  const d = sim.director(), step = d.step.bind(d)
  d.step = (a) => { const t = performance.now(); step(a); costs.push(performance.now() - t) }
  for (; tick < 60 * 150 && !(peak && tick - peak > 60 * 70); tick++) {
    p.hp = 100
    for (const m of [...s.pace.mob].map((id) => sim.active.find((m) => m.id === id))) if (m && m.hp > 0 && D(m, p) < 3.2 && Math.abs(m.y - p.y) < 3) m.hp = 0
    if (tick % 20 === 0) for (const m of sim.active) if (m.hp > 0 && m.alert && !ids.has(m.id) && D(m, p) < 3.2) m.hp = 0
    const back = D(p, home) > 30
    const command = o.walk ? { forward: tick % 900 < 500 ? 1 : 0, yaw: back ? Math.atan2(home.x - p.x, p.z - home.z) : yaw0 + Math.floor(tick / 900) * 1.7 } : { yaw: yaw0 + tick / 700 }
    sim.step({ p: command })
    if (s.pace.phase === 'build' && s.pace.since !== since) { since = s.pace.since; retry++ }
    if (!peak && s.pace.phase === 'peak') { peak = tick; spots = d.spots.length }
    if (peak) for (const id of s.pace.mob) if (!ids.has(id)) { ids.add(id); first.set(id, tick) }
    if (peak && tick % 10 === 0) {
      let near = 0
      for (const m of sim.active) if (ids.has(m.id)) {
        const l = D(m, p)
        if (!at0.has(m.id)) at0.set(m.id, l)
        if (m.hp > 0 && l < 20) near++
        if (l < 12 && Math.abs(m.y - p.y) < 4 && !came.has(m.id)) came.set(m.id, (tick - first.get(m.id)) / 60)
      }
      most = Math.max(most, near)
    }
    if (peak && s.pace.phase === 'fade' && !look) look = tick
    // What keeps them: --trace=20 says it so many seconds after the first of them set out.
    if (o.trace && peak && tick - peak === +o.trace * 60) for (const m of d.mob) if (m.hp > 0 && !came.has(m.id)) {
      const w = d.way, on = w?.next(m, 1), l = D(m, p)
      console.log('  ', m.id, m.kind, [m.x, m.z].map((v) => v.toFixed(1)).join(), Math.round(l) + ' m', 'walk ' + w?.from(m), d.hidden.get(m) ? 'hidden' : 'in sight', 'for ' + [m.tx, m.tz].map((v) => v.toFixed(1)).join(), on ? 'next ' + [on.x, on.z].join() : '', 'speed ' + m.speed.toFixed(1), 'alert ' + m.alert.toFixed(0), m.act ?? '', m.way ? 'freeway' : '', m.climb ? 'climb' : '', 'waits ' + (w?.from(m) < d.rank - 4))
    }
  }
  const times = [...came.values()].sort((a, b) => a - b), of = (k) => (times.length ? +times[Math.min(times.length - 1, Math.floor(times.length * k))].toFixed(0) : null)
  const rest = [...ids].filter((id) => !came.has(id)).map((id) => s.zombies.find((m) => m.id === id)).filter(Boolean).map((m) => [Math.round(m.x), Math.round(m.z), Math.round(D(m, p))])
  costs.sort((a, b) => a - b)
  const row = { name: q.name, at: [Math.round(home.x), Math.round(p.y), Math.round(home.z)], peak: +(peak / 60).toFixed(0), retry, size: s.pace.size, sent: ids.size, came: came.size, first: of(0), half: of(0.5), most: of(1), together: most, from: [...at0.values()].sort((a, b) => a - b).map(Math.round)[Math.floor(at0.size / 2)], rest: rest.slice(0, 6), cost: [0.5, 0.99, 1].map((k) => +costs[Math.min(costs.length - 1, Math.floor(costs.length * k))].toFixed(3)), ms: Math.round(performance.now() - t0) }
  out.push(row)
  console.log(JSON.stringify(row))
}
if (o.out) writeFileSync(o.out, JSON.stringify(out))
