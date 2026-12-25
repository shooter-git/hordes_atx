// What each scene of bench/aloft.mjs plays. Everything here runs in the page.
import { balloonScenes } from './balloon-scenes.mjs'
import { crashScenes } from './crash-scenes.mjs'
const wing = (hour) => `(() => {
  const s = S, v = s.vehicles.find((v) => v.wing)
  s.hours = ${hour}
  Object.assign(P, { x: v.x, z: v.z, y: v.y, vehicle: v.id, roof: '' })
  v.driver = P.id
  window.craft = v
  // Over Congress Avenue, eighteen metres up, toward the Capitol.
  Object.assign(v, { x: -272, z: 748, y: atx.sim.ground(-272, 748) + 18, yaw: 0.345, speed: 11 })
  Object.assign(v.wing, { landed: false, inflation: 1, throttle: 0.4 })
  s.zombies = Array.from({ length: 150 }, (_, i) => { const z = 725 - ((i * 29) % 260); return body(-z * 0.35 + ((i * 37) % 16) - 17, z, { kind: i % 5 ? 'shambler' : 'runner', yaw: i }) })
  atx.sim.recount()
  hold('Rifle')
  Object.assign(v.wing, { out: 1, gun: true })
  live(20, { forward: 0.35, pitch: -0.3 })
})()`
const shots = {
  rifle: () => live(20, { forward: 0.35, pitch: -0.35, yaw: 0.2 }),
  firing: () => live(9, { forward: 0.35, pitch: -0.4, yaw: 0.25, fire: true }),
  sights: () => live(40, { forward: 0.35, pitch: -0.42, yaw: 0.3, aim: true }),
  shotgun: () => { hold('Shotgun', 7); live(50, { pitch: -0.5, yaw: 0.7 }); live(4, { pitch: -0.5, yaw: 0.7, fire: true }) },
  swing: () => live(18, { pitch: -0.5, yaw: 0.7 }),
  reload: () => { hold('Pistol', 3, 60); live(50, { pitch: -0.2 }); live(34, { pitch: -0.2, reload: true }) },
  aside: () => { hold('Revolver', 6); live(60, { yaw: -1.5, pitch: -0.25 }) },
  behind: () => live(40, { yaw: 2.6, pitch: -0.1 }),
  throw: () => { hold('Molotov', 5, 0); live(60, { pitch: -0.55, forward: 0.4 }) },
  flare: () => { hold('Shotgun', 7); live(60, { pitch: -0.2, brake: true }) },
  turning: () => { live(70, { pitch: -0.1, right: 1, forward: 1 }) },
  up: () => live(20, { pitch: 1.1, forward: 1 }),
}
// The change from the controls to the gun and back, a moment at a time.
const stowed = wing(10).replace('out: 1, gun: true', 'out: 0, gun: false')
const glide = { forward: 0.35, pitch: -0.12, yaw: 0.1 }
const handover = {
  controls: `live(10, ${JSON.stringify(glide)})`,
  ...Object.fromEntries([8, 16, 24, 32, 40, 48, 60].map((t, i, all) => ['draw' + t, `live(${t - (all[i - 1] ?? 0)}, { ...${JSON.stringify(glide)}, fire: ${!i} })`])),
  ...Object.fromEntries([10, 20, 30, 40, 50].map((t, i, all) => ['stow' + t, `for (let i = ${all[i - 1] ?? 0}; i < ${t}; i++) live(1, { ...${JSON.stringify(glide)}, use: i === 0 })`])),
}
// Fly, draw, shoot, aim, stow, bank, draw again and flare with the gun out.
const handoverFilm = (t) => {
  const k = Math.round(t * 30), at = (s) => k === Math.round(s * 30)
  const c = { forward: 0.45, pitch: -0.14, yaw: 0.08, right: t < 2 ? 0.35 * Math.sin(t * 3) : t > 7 && t < 8.6 ? 0.5 * Math.sin((t - 7) * 3.9) : 0 }
  if (at(2) || (t > 3.3 && t < 4.3) || at(8.8) || (t > 10 && t < 10.7)) c.fire = true
  if (t > 4.5 && t < 5.6) Object.assign(c, { aim: true, fire: t > 5 && t < 5.4 })
  if (at(6)) c.use = true
  if (t > 11.2) Object.assign(c, { brake: true, forward: 0 })
  live(1, c)
  live(1, { ...c, use: false })
}
// Six other players in the street. `cast` moves them on by dt as the network
// would: a new place ten times a second, and an even pull toward it between.
const allies = (hour) => `(async () => {
  S.hours = ${hour}; S.zombies = []; atx.sim.recount()
  const ground = (window.ground = atx.sim.ground(-272, 748))
  Object.assign(P, { x: -272, z: 752, y: ground, roof: '', inside: '', vehicle: '' })
  const ids = ['mate12', 'mate1', 'mate2', 'mate7', 'mate0', 'mate10'], items = ['Rifle', 'Pistol', 'Shotgun', 'Fire axe', 'Lever-action', 'Rifle']
  window.mates = ids.map((id) => (S.players[id] = { ...structuredClone(P), id, speed: 0, vy: 0, reload: 0, cooldown: 0, aim: false, slot: 0 }))
  window.lineup = () => mates.forEach((m, i) => {
    Object.assign(m, { x: -272 + (i - 2.5) * 1.05, z: 744 + (i % 2) * 0.35, y: ground, yaw: Math.PI + (i - 2.5) * -0.12, pitch: 0, speed: 0, aim: i === 0 || i === 4, reload: 0, gear: [{ name: items[i], ammo: 5, reserve: 5 }] })
    m.goal = { x: m.x, z: m.z }; m.real = { x: m.x, z: m.z }; m.age = 0
  })
  lineup()
  window.cast = (dt, act) => mates.forEach((m, i) => {
    const a = act(i) ?? {}, way = m.yaw + ((a.way ?? 0) * Math.PI) / 180
    m.yaw += (a.turn ?? 0) * dt
    m.real.x += Math.sin(way) * (a.v ?? 0) * dt; m.real.z -= Math.cos(way) * (a.v ?? 0) * dt
    if ((m.age += dt) >= 0.1) {
      m.age -= 0.1; Object.assign(m.goal, m.real)
      m.speed = a.v ?? 0; m.aim = !!a.aim; m.pitch = a.pitch ?? 0
    }
    m.reload = a.reload ?? 0
    const k = 1 - Math.exp(-dt * 12)
    m.x += (m.goal.x - m.x) * k; m.z += (m.goal.z - m.z) * k
    m.y = atx.sim.ground(m.x, m.z, m.y) + (a.up ?? 0); m.vy = a.vy ?? 0
  })
  window.group = (x, h, z, n = 30) => look(-272 + x, ground + h, 744 + z, Math.abs(z) > 20 ? -272 : x + -272 + (mates[1].x + 272 - x) * 0.999, ground + 1, Math.abs(z) > 20 ? 744 : mates[1].z, n)
  // The others are fetched when they are first met.
  for (let i = 0; i < 600 && !atx.game.horde.maker; i++) { await group(0, 1.6, 4, 1); await new Promise((r) => setTimeout(r, 50)) }
})()`
// `moves`, then `arms`: what they do until when, and from which side it is seen.
const allyMoves = `[
  [3.5, {}, 'front'], [5, { v: 1.6 }, 'side'], [7, { v: 4.6 }, 'side'], [8.5, { v: 4.6 }, 'front'], [10.3, { v: 2.3, way: 90, aim: true }, 'front'], [12, { v: 2.3, way: -90, aim: true }, 'behind'],
  [13.5, { v: 4.6, way: 180 }, 'side'], [16, { v: 7.2 }, 'side'], [17.3, { v: 7.2 }, 'behind'], [18.8, {}, 'side'], [20.4, { turn: 1.7 }, 'front'], [22, { v: 4.6, jump: 20.7 }, 'side'],
]`
const allyArms = `[
  [2.2, { aim: true, shoot: 0.8 }, 'side'], [4.6, { reload: 2.3 }, 'front'], [6.4, { item: 'Pistol', aim: true, shoot: 5.4 }, 'front'], [8, { item: 'Pistol', v: 7.2 }, 'side'], [10.2, { item: 'Fire axe', shoot: 8.6, every: 0.95 }, 'side'],
  [12.4, { item: 'Baseball bat', shoot: 10.9, every: 0.7 }, 'front'], [14.2, { item: 'Machete', shoot: 12.9, every: 0.5 }, 'front'], [16.2, { item: 'Molotov', shoot: 15 }, 'side'], [18, { hurt: 16.6 }, 'front'], [21, { v: 4.6, dead: 18.8 }, 'side'],
]`
const allyFilm = (script, first) => `async (t) => {
  // One person leads and the camera goes along: side, front or behind.
  const wide = t < ${first}, plan = ${script}
  const [, act, side] = plan.find(([end]) => t < end) ?? plan.at(-1)
  const lead = mates[0]
  const events = []
  lead.hp = act.dead && t > act.dead ? 0 : act.hurt && t > act.hurt ? 78 : 100
  if (t === 0) lineup(), (window.shot = 0)
  if (!wide) mates.forEach((m, i) => i && (m.y = -50))
  const item = act.item ?? 'Rifle'
  if (lead.gear[0].name !== item) lead.gear[0] = { name: item, ammo: 5, reserve: 5 }, (window.shot = 0)
  if (act.shoot && t > act.shoot && t > (window.shot ?? 0)) {
    window.shot = t + (act.every ?? (item === 'Rifle' ? 0.13 : item === 'Pistol' ? 0.4 : 9))
    events.push({ type: 'shot', id: lead.id, name: item, x: lead.x, y: lead.y, z: lead.z })
  }
  const draw = atx.game.horde.update
  for (let n = 0; n < 2; n++) {
    const a = t - (act.jump ?? 99) + n / 60, air = a > 0 && a < 0.9
    const step = (i) => (i && !wide ? {} : { ...act, v: wide || lead.hp <= 0 ? 0 : act.v, reload: act.reload ? Math.max(0, 1.9 - (t - act.reload)) : 0, pitch: wide ? 0.2 * Math.sin(t * 2 + i) : 0, up: air ? 4.4 * a - 4.9 * a * a : 0, vy: air ? 4.4 - 9.8 * a : 0 })
    cast(1 / 60, step)
    if (!wide) mates.forEach((m, i) => i && (m.y = -50))
    const s = Math.sin(lead.yaw), c = Math.cos(lead.yaw)
    const g = atx.sim.ground(lead.x, lead.z)
    // Smoothly round to the next side.
    const to = side === 'side' ? [2.3, 0.5] : side === 'front' ? [0.7, 2.4] : [-0.8, -2.5]
    window.cam ??= to
    window.cam = [0, 1].map((k) => cam[k] + (to[k] - cam[k]) * 0.05)
    const [r, f] = cam
    atx.game.horde.update = function (sim, p, q, dt, v, m, w, frame) { return draw.call(this, sim, p, q, dt, v, m, w, { ...frame, events: n ? [] : events }) }
    if (wide) await look(-272 + 1.6 - t * 0.9, ground + 1.55, 748.2, -272, ground + 1.05, 744, 1)
    else await look(lead.x + c * r + s * f, g + 1.45, lead.z + s * r - c * f, lead.x, g + 0.98, lead.z, 1)
    delete atx.game.horde.update
  }
}`
const costOf = `(async () => {
  const [a, b, c, ...rest] = mates, trio = [a, b, c], x = -272, z = 744
  rest.forEach((m) => delete S.players[m.id])
  trio.forEach((m, i) => { m.x = m.goal.x = m.real.x = x + (i - 1) * 1.3; m.z = m.goal.z = m.real.z = z - i * 0.6; m.yaw = 3 + i })
  const eye = { ...structuredClone(P), x, y: ground, z: z + 4, yaw: 0, pitch: -0.08, vehicle: '', seat: '', roof: '', inside: '', speed: 0 }
  atx.game.hands.update = () => (atx.game.hands.visible = false)
  const gl = document.querySelector('canvas').getContext('webgl2'), dot = new Uint8Array(4)
  const frames = (n) => {
    const all = [], cpu = []
    for (let i = 0; i < n; i++) {
      cast(1 / 60, (k) => (k < 3 ? { v: 1.6, turn: 1.4, aim: k === 1 } : {}))
      const t = performance.now()
      atx.game.draw(atx.sim, eye, 1 / 60, [])
      const u = performance.now()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot)
      all.push(performance.now() - t); cpu.push(u - t)
    }
    return [all, cpu]
  }
  const mid = (v) => v.sort((p, q) => p - q)[v.length >> 1]
  const got = { with: [[], []], without: [[], []] }, calls = {}
  for (let round = 0; round < 9; round++) for (const who of ['with', 'without']) {
    for (const m of trio) if (who === 'with') S.players[m.id] = m; else delete S.players[m.id]
    frames(6)
    const [all, cpu] = frames(40)
    calls[who] = [atx.stats().calls, atx.stats().triangles]
    if (round) got[who][0].push(mid(all)), got[who][1].push(mid(cpu))
    await new Promise((r) => setTimeout(r, 20))
  }
  const r = (v) => Math.round(v * 100) / 100, out = {}
  for (const who of ['without', 'with']) out[who] = { frame: r(mid(got[who][0])), script: r(mid(got[who][1])), calls: calls[who][0], triangles: calls[who][1] }
  const each = got.with[0].map((v, i) => v - got.without[0][i])
  return { ...out, three: r(mid(each)) }
})()`
// A car close enough to fill the picture, untouched and with all the holes it can
// keep, in turn. Each frame is waited for.
const holesCost = `(async () => {
  ride('Sedan', [])
  mates[0].vehicle = ''; mates[0].y = -50; car.driver = ''
  shootAt(3.4, 0, 'Rifle', Array.from({ length: 20 }, (_, i) => [0.9, 0.5 + 0.09 * (i % 5), -1.4 + 0.7 * (i >> 2) + 0.1 * (i % 3)]))
  await view(1.7, 0.2, 1.1, 0.7, 8)
  const eye = { ...structuredClone(P), x: car.x + 1.7, y: car.y + 1.1 - 1.62, z: car.z - 0.2, yaw: -Math.PI / 2, pitch: -0.23, vehicle: '', seat: '', roof: 'sky', inside: '', speed: 0 }
  atx.game.hands.update = () => (atx.game.hands.visible = false)
  const gl = document.querySelector('canvas').getContext('webgl2'), dot = new Uint8Array(4), mid = (v) => v.sort((p, q) => p - q)[v.length >> 1], got = { whole: [], shot: [] }
  const run = (n) => Array.from({ length: n }, () => { const t = performance.now(); atx.game.draw(atx.sim, eye, 1 / 60, []); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot); return performance.now() - t })
  // The same car with its holes and without.
  const marks = atx.game.windows.known.get(car.id), many = 20
  for (let i = marks.holes; i < many; i++) { marks.at.copyWithin(i * 4, (i % marks.holes) * 4, (i % marks.holes) * 4 + 4); marks.to.copyWithin(i * 3, (i % marks.holes) * 3, (i % marks.holes) * 3 + 3); marks.at[i * 4 + 1] += 0.06; marks.at[i * 4 + 2] += 0.09 }
  run(200)
  for (let round = 0; round < 16; round++) for (const who of round % 2 ? ['shot', 'whole'] : ['whole', 'shot']) {
    marks.holes = who === 'shot' ? many : 0; run(6)
    const all = run(30)
    if (round) got[who].push(mid(all))
    await new Promise((r) => setTimeout(r, 20))
  }
  const each = got.shot.map((v, i) => v - got.whole[i])
  return { holes: many, whole: mid(got.whole), shot: mid(got.shot), more: mid(each) }
})()`
// On the Grackle's roof. at and to are ahead, right and up from the pad.
const roof = (hour) => `(() => {
  S.hours = ${hour}
  S.zombies = []
  atx.sim.recount()
  const jet = S.vehicles.find((v) => v.air), s = Math.sin(jet.yaw), c = Math.cos(jet.yaw)
  window.jet = jet
  window.from = ([u, v, h]) => [jet.x + u * s + v * c, jet.y + h, jet.z - u * c + v * s]
  window.shot = (at, to, n) => look(...from(at), ...from(to), n)
  window.stand = (u, v, yaw, pitch = 0) => {
    const [x, y, z] = from([u, v, 0])
    Object.assign(P, { x, y, z, roof: atx.sim.access.find((a) => a.name === 'sixth').id, vehicle: '', inside: '', yaw: jet.yaw + yaw, pitch })
    show()
    live(40, { yaw: P.yaw, pitch })
  }
})()`
const roofShots = {
  over: () => shot([-13, 9, 6], [1.5, -1, 0], 4),
  front: () => shot([9, -7, 3.2], [-2.5, 0, 0.6], 4),
  gear: () => shot([0.5, -0.5, 1.9], [-6, -7, 0.4], 4),
  bench: () => shot([-3, 1.5, 1.8], [-7.6, 6.6, 0.5], 4),
  down: () => shot([-1.2, 0.8, 10], [0, 0, 0], 4),
  afar: () => shot([75, 60, 28], [0, 0, -6], 4),
  west: () => shot([-10, 7, 2.4], [-30, 14, 0.5], 4),
  edge: () => shot([9.5, 3, 1.7], [60, 0, -30], 4),
  stand: () => stand(-3.4, 2.2, -0.5, -0.12),
}
// The balloon, from its mooring up. at and to are ahead, right and up from it.
const balloon = (hour) => `(() => {
  S.hours = ${hour}
  S.zombies = []
  atx.sim.recount()
  const v = window.bag = S.vehicles.find((v) => v.bag)
  const near = ([a, r, h]) => { const s = Math.sin(v.yaw), c = Math.cos(v.yaw); return [v.x + a * s + r * c, v.y + h, v.z - a * c + r * s] }
  window.shot = (at, to, n) => look(...near(at), ...near(to), n)
  window.board = () => { Object.assign(P, { x: v.x, y: v.y, z: v.z + 1.4, roof: '', inside: '', vehicle: v.id }); v.driver = P.id; hold('Rifle'); show() }
  // Up to a height and level there, by short burns.
  window.rise = (n, up, c = {}) => { for (let i = 0; i < n; i++) atx.sim.step({ [P.id]: { yaw: 0, ...c, power: (up - v.y) * 0.1 - v.bag.vy > 0.1 } }) }
  // Set level somewhere, with the wind already in it.
  window.over = (x, z, up) => { Object.assign(v, { x, z, y: up }); Object.assign(v.bag, { landed: false, lift: 0, vy: 0 }); rise(400, up) }
  window.crowd = (x, z, n, wide) => { S.zombies = Array.from({ length: n }, (_, i) => body(x + ((i * 37) % wide) - wide / 2, z + ((i * 53) % wide) - wide / 2, { kind: i % 5 ? 'shambler' : 'runner' })); atx.sim.recount() }
})()`
const balloonShots = {
  lawn: () => shot([26, 14, 3], [0, 0, 11], 4),
  basket: () => shot([3.4, 2.4, 1.9], [0, 0, 1.3], 4),
  side: () => shot([0.5, 5, 1.5], [0, 0, 2.4], 4),
  walk: () => { Object.assign(P, { x: bag.x + 9, z: bag.z + 6, y: atx.sim.ground(bag.x + 9, bag.z + 6), roof: '', inside: '' }); show(); live(40, { yaw: Math.atan2(-9, 6) , pitch: 0.25 }) },
  aboard: () => { board(); live(30, { yaw: 0, pitch: -0.08 }) },
  aloftview: () => { live(60, { yaw: 0, pitch: 1.35, power: true }) },
  floor: () => { live(40, { yaw: 0.9, pitch: -0.75 }) },
  rising: () => { rise(900, bag.y + 26); live(20, { yaw: 0, pitch: -0.2 }) },
  high: () => { rise(1500, 130); live(30, { yaw: 0.1, pitch: -0.15 }) },
  down: () => live(50, { yaw: 0.1, pitch: -1.3 }),
  outside: () => shot([32, 18, 4], [0, 0, 9], 4),
  downtown: () => { over(-880, 640, 150); live(20, { yaw: 1.2, pitch: -0.12 }) },
  weave: () => shot([1.7, 0.9, 1.6], [0, 0, 0.9], 3),
  sights: () => { over(-1500, 1430, 38); crowd(bag.x + 28, bag.z - 8, 40, 26); live(40, { yaw: 1.05, pitch: -0.75, aim: true }) },
  hip: () => { live(30, { yaw: 1.05, pitch: -0.75 }); live(5, { yaw: 1.05, pitch: -0.75, fire: true }) },
  passing: () => shot([-60, 45, -14], [0, 0, 10], 4),
}
// One film of all three: up Congress under the wing, off the roof in the
// Grackle, and away in the balloon by day and by night.
const filmBegin = `(() => {
  const s = S, wing = s.vehicles.find((v) => v.wing), jet = s.vehicles.find((v) => v.air), bag = s.vehicles.find((v) => v.bag)
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  const F = (window.F = { wing, jet, bag, yaw: 0, pitch: 0, cut: -1 })
  // Two ticks to a frame, one picture.
  F.go = (c = {}, picture = true) => {
    const events = []
    for (let i = 0; i < 2; i++) events.push(...atx.sim.step({ [P.id]: { assist: true, yaw: F.yaw, pitch: F.pitch, ...c } }))
    P.hp = 100
    if (picture) { show(); atx.game.draw(atx.sim, P, 1 / 30, events); atx.hud({ touch: false, pad: false }, events) }
    return events
  }
  F.ease = (yaw, pitch, k = 0.07) => { F.yaw += wrap(yaw - F.yaw) * k; F.pitch += (pitch - F.pitch) * k }
  // Bring the sight to the nearest infected ahead, as a player would.
  F.track = (v, high, k = 0.09, min = 14) => {
    let best, near = 1e9
    for (const m of s.zombies) {
      if (m.hp <= 0) continue
      const d = Math.hypot(m.x - v.x, m.z - v.z), off = Math.abs(wrap(Math.atan2(m.x - v.x, v.z - m.z) - v.yaw - F.yaw))
      if (d > min && d + off * 30 < near) { near = d + off * 30; best = m }
    }
    if (!best) return 9
    const d = Math.hypot(best.x - v.x, best.z - v.z), yaw = Math.atan2(best.x - v.x, v.z - best.z) - v.yaw, pitch = Math.atan2(best.y + 1.1 - v.y - high, d)
    F.ease(yaw, pitch, k)
    return Math.hypot(wrap(yaw - F.yaw), pitch - F.pitch) * d
  }
  F.clear = () => { s.zombies = []; atx.sim.recount(); for (const v of [wing, jet, bag]) v.driver = ''; Object.assign(P, { vehicle: '', seat: '', roof: '', inside: '' }) }
  F.crowd = (list) => { s.zombies = list.map(([x, z], i) => body(x, z, { kind: i % 6 ? 'shambler' : 'runner', yaw: i })); atx.sim.recount() }
  F.sit = (v) => { Object.assign(P, { x: v.x, y: v.y, z: v.z, vehicle: v.id, roof: '', inside: '' }); v.driver = P.id }
  F.settle = async (n = 24) => { for (let i = 0; i < n; i++) { F.go({ power: false }); if (i % 6 === 0) await atx.skyline().catch(() => {}) } }
  F.away = (from, to) => look(...from, ...to, 1)
})()`
const film = async (t) => {
  const { wing, jet, bag, go, ease, track } = F
  const enter = (n) => F.cut !== n && ((F.cut = n), true)
  const mix = (a, b, k) => a + (b - a) * (k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k))
  if (t < 15) {
    if (enter(0)) {
      F.clear(); S.hours = 10
      Object.assign(wing, { x: -272, z: 748, y: atx.sim.ground(-272, 748) + 18, yaw: 0.345, speed: 11 })
      Object.assign(wing.wing, { landed: false, inflation: 1, throttle: 0.5, vy: 0, out: 1, gun: true })
      F.sit(wing); hold('Rifle')
      const list = []
      for (let i = 0; i < 170; i++) { const z = 716 - ((i * 29) % 260); list.push([-z * 0.35 + ((i * 37) % 16) - 17, z]) }
      F.crowd(list)
      F.pitch = -0.2
      const keep = { x: wing.x, y: wing.y, z: wing.z, yaw: wing.yaw }
      await F.settle(); Object.assign(wing, keep)
    }
    const c = { power: wing.y < 18 + atx.sim.ground(wing.x, wing.z), right: Math.max(-1, Math.min(1, (0.345 - wing.yaw) * 4)) }
    if (t < 2.2) { ease(0, -0.12); go(c) }
    else if (t < 6.6) { const off = track(wing, 1.5); go({ ...c, aim: t > 3 && t < 5.6, fire: off < 1.6 && (t * 8 % 8) < 5 }) }
    else if (t < 10.4) { if (P.gear[P.slot].name !== 'Shotgun') hold('Shotgun', 7); const off = track(wing, 1.5, 0.12, 12); go({ ...c, fire: off < 2.4 && (t % 1.1) < 0.1 }) }
    else { if (P.gear[P.slot].name !== 'Molotov') hold('Molotov', 6, 0); ease(t > 13.2 ? 2.4 : 0.15, t > 13.2 ? -0.45 : -0.55, 0.05); go({ ...c, fire: t > 11.2 && (t % 0.9) < 0.07 && t < 13 }) }
    return
  }
  if (t < 31) {
    const s = Math.sin(jet.yaw), c = Math.cos(jet.yaw)
    const at = ([u, v, h]) => [F.pad.x + u * F.pad.s + v * F.pad.c, F.pad.y + h, F.pad.z - u * F.pad.c + v * F.pad.s]
    if (t < 23 && enter(1)) {
      F.clear(); F.pad = { x: jet.x, y: jet.y, z: jet.z, s, c }
      const [x, y, z] = at([-9.2, 3.2, 0]); Object.assign(P, { x, y, z, roof: '548904' }); hold('Pistol', 12)
      F.yaw = jet.yaw - 0.32; F.pitch = -0.08; await F.settle()
    }
    if (t < 18.4) { ease(jet.yaw - 0.32 - 0.1 * (t - 15), -0.1); go({ forward: 0.7 }) }
    else if (t < 23) { const a = mix(2.5, 4.4, (t - 18.4) / 4.6); await F.away(at([Math.cos(a) * 13, Math.sin(a) * 13, mix(3, 8, (t - 18.4) / 4.6)]), at([0, 0, 0.8])) }
    else if (t < 27.5) {
      if (enter(2)) { F.sit(jet); jet.air.landed = true; F.yaw = 0; F.pitch = -0.05; await F.settle(8); for (let i = 0; i < 40; i++) atx.sim.step({ [P.id]: { brake: true } }) }
      ease(0, t > 25 ? -0.3 : -0.05, 0.04); go({ brake: t < 25.4, forward: t > 24.2 ? 1 : 0 })
    } else {
      if (enter(3)) { S.hours = 22; F.clear(); Object.assign(jet, { x: F.pad.x, y: F.pad.y, z: F.pad.z, speed: 0, yaw: Math.atan2(F.pad.s, F.pad.c) }); jet.air.landed = true; jet.air.vy = 0; Object.assign(P, { x: F.pad.x + 4, y: F.pad.y, z: F.pad.z, roof: '548904' }); await F.settle(8) }
      const a = mix(3.6, 2.2, (t - 27.5) / 3.5); await F.away(at([Math.cos(a) * 14, Math.sin(a) * 12, 4.5]), at([1, 0, 0.6]))
      atx.sim.step({}); atx.sim.step({})
    }
    return
  }
  const around = (a, r, h, up) => F.away([bag.x + Math.sin(a) * r, bag.y + h, bag.z + Math.cos(a) * r], [bag.x, bag.y + up, bag.z])
  if (t < 35) { if (enter(4)) { F.clear(); S.hours = 10.5 } const k = (t - 31) / 4; await around(mix(2.4, 1.2, k), mix(30, 20, k), 3, 10); return }
  if (t < 42) {
    if (enter(5)) { F.sit(bag); hold('Rifle'); F.yaw = 0.1; F.pitch = 0; await F.settle(8) }
    ease(t > 40 ? 0.1 : t > 36.2 && t < 38.4 ? 0 : 0.1, t > 36.2 && t < 38.4 ? 1.1 : -0.12, 0.06); go({ power: true }); return
  }
  if (t < 50) {
    if (enter(6)) {
      const [x, z] = [-1640, 1440]
      Object.assign(bag, { x, z, y: atx.sim.ground(x, z) + 22 }); Object.assign(bag.bag, { landed: false, lift: 0, vy: 0 })
      const list = []
      for (let i = 0; i < 90; i++) list.push([x + 16 + ((i * 37) % 48), z - 34 + ((i * 53) % 44)])
      F.crowd(list); hold('Rifle'); F.yaw = 0.6; F.pitch = -0.6; await F.settle(16)
    }
    const off = track(bag, 1.7, 0.1, 17); go({ fire: off < 1.6 && t > 43 && (t * 8 % 8) < 5, aim: t > 46 && t < 48, power: bag.bag.vy < -0.3 }); return
  }
  if (t < 54.5) {
    if (enter(7)) { F.clear(); Object.assign(bag, { x: -900, z: 660, y: 125 }); Object.assign(bag.bag, { landed: false, lift: 0, vy: 0, vx: 6, vz: 0 }); F.sit(bag); F.yaw = 1.1; F.pitch = -0.1; await F.settle(16) }
    ease(0.5, -0.1, 0.012); go({ power: t > 52 && t < 53.4 }); return
  }
  if (enter(8)) { S.hours = 22; F.sit(bag); Object.assign(bag, { x: -2830, z: 810, y: atx.sim.ground(-2830, 810) }); Object.assign(bag.bag, { landed: true, lift: -0.1, vy: 0, vx: 0, vz: 0, flame: 0 }); await F.settle(8) }
  const burn = t > 55.4
  atx.sim.step({ [P.id]: { power: burn } }); atx.sim.step({ [P.id]: { power: burn } })
  const k = (t - 54.5) / 7.5
  await F.away([-2830 + Math.sin(2.5 - k * 0.5) * 25, atx.sim.ground(-2830, 810) + 3, 810 + Math.cos(2.5 - k * 0.5) * 25], [bag.x, bag.y + 9, bag.z])
}
// From the Great Lawn along the lake to downtown, eight times as fast as it
// flies, piloted by height alone as in tests/balloon.test.ts; then the park by night.
const parkBegin = `(() => {
  S.hours = 10; S.zombies = []; atx.sim.recount()
  const bag = S.vehicles.find((v) => v.bag)
  const home = { x: bag.x, y: bag.y, z: bag.z }
  // The winds of src/balloon.ts.
  const wind = (y) => { const h = Math.max(0, y - 8), speed = 1.4 + 8.4 * (1 - Math.exp(-h / 105)), to = -0.79 + ((h + 20 * Math.sin(S.hours * 0.9)) / 400) * Math.PI * 2; return { x: Math.sin(to) * speed, z: -Math.cos(to) * speed, speed } }
  const marks = [[-1900, 1000], [-1100, 1010]]
  let want = 150, n = 0
  window.R = { bag, home, cut: -1, yaw: -0.1, pitch: 0,
    fly() {
      while (marks.length > 1 && bag.x > marks[0][0]) marks.shift()
      if (n++ % 300 === 0) {
        const [x, z] = marks[0], far = Math.hypot(x - bag.x, z - bag.z)
        const worth = (h) => { const w = wind(h); return ((w.x * (x - bag.x) + w.z * (z - bag.z)) / far / w.speed) * Math.min(1, w.speed / 7) - Math.abs(h - bag.y) * 0.0004 }
        for (let h = 60; h < 430; h += 10) if (worth(h) > worth(want)) want = h
      }
      const down = bag.y - want > 25 && bag.bag.vy > -2
      return { yaw: R.yaw, pitch: R.pitch, brake: down, power: !down && (want - bag.y) * 0.1 - bag.bag.vy > 0.1 }
    } }
})()`
const park = async (t) => {
  const { bag, home } = R, enter = (k) => R.cut !== k && ((R.cut = k), true), mix = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k))
  const around = (a, r, h, up, n) => look(bag.x + Math.sin(a) * r, bag.y + h, bag.z + Math.cos(a) * r, bag.x, bag.y + up, bag.z, n)
  if (t < 6) { const first = enter(0), k = t / 6; atx.sim.step({}); atx.sim.step({}); return around(mix(-2.3, -1.45, k), mix(44, 30, k), mix(2.5, 4, k), 9, first ? 16 : 1) }
  if (t < 28) {
    if (enter(1)) { Object.assign(P, { x: bag.x, y: bag.y, z: bag.z + 1.4, roof: '', inside: '', vehicle: bag.id }); bag.driver = P.id; P.hp = 100; hold('Rifle'); show() }
    // From the basket, then from beside it, then from the basket again.
    const beside = t > 13 && t < 19
    for (let i = 0; i < (t < 9 ? 2 : 26); i++) atx.sim.step({ [P.id]: R.fly() })
    if (beside) return around(mix(-1.2, -2.2, (t - 13) / 6), 48, 14, 8, 1)
    R.pitch += ((t < 8.4 && t > 6.8 ? 0.9 : t < 13 ? -0.18 : -0.1) - R.pitch) * 0.06
    R.yaw = t < 19 ? -0.1 : -0.3 // From the basket's own heading, east.
    show(); live(1, R.fly()); return
  }
  if (enter(4)) { S.hours = 20.5; bag.driver = ''; P.vehicle = ''; Object.assign(P, { x: home.x + 40, z: home.z, y: atx.sim.ground(home.x + 40, home.z) }); Object.assign(bag, home); Object.assign(bag.bag, { landed: true, lift: -0.1, vx: 0, vy: 0, vz: 0, flame: 0 }); await around(-1.9, 40, 3, 9, 30); bag.driver = P.id; P.vehicle = bag.id }
  for (let i = 0; i < 2; i++) atx.sim.step({ [P.id]: { power: t % 3 < 1.7 } })
  return around(mix(-1.9, -1.3, (t - 28) / 8), 40, 2.5 - (bag.y - home.y), 9, 1)
}
// Windows of buildings: from a spot in the street, look round for one of each
// kind, then shoot it out. `kind` is 'shop', 'tower' or 'wall'.
const panes = `
  const G = atx.game, O = G.effects.openings, ray = G.effects.ray, V3 = G.camera.position.constructor
  window.gun = (from, to) => {
    const way = to.clone().sub(from).normalize()
    ray.set(from, way); ray.far = 80
    return ray.intersectObjects(G.city.collision, false)[0]
  }
  window.kindOf = (p) => (p.look[2] >= 0 ? 'shop' : p.look[1] === 4.5 ? 'tower' : 'wall')
  // Spots from which a window of this kind is a few strides away and at eye level or above.
  window.seek = (kind, rise = 0.12, nearest = 5, farthest = 15) => {
    for (let r = 0; r < 260; r += 9)
      for (let a = 0; a < 6.28; a += Math.max(0.12, 9 / Math.max(9, r))) {
        const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r, eye = new V3(x, sim.ground(x, z) + 1.62, z)
        for (let b = 0; b < 6.28; b += 0.39) {
          const hit = gun(eye, eye.clone().add(new V3(Math.cos(b), rise, Math.sin(b))))
          if (!hit || hit.distance < nearest || hit.distance > farthest) continue
          const f = O.strike(eye, hit.point, hit, G.city)
          O.empty()
          if (f && kindOf(f.pane) === kind && f.pane.wide > 0.7 && f.pane.tall > 0.9 && Math.abs(f.pane.out.x * Math.cos(b) + f.pane.out.z * Math.sin(b)) > 0.8) return { eye, at: f.pane.at, pane: f.pane }
        }
      }
  }
  window.shotAt = (to, name = 'Rifle') => { const h = gun(spot.eye, to), q = h?.point ?? to; bang.push({ type: 'impact', name, id: 'x' + Math.random(), x: q.x, y: q.y, z: q.z }) }
  window.bang = []
  // Look at the window from the side by this much, from this share of the way.
  window.gaze = async (side = 0, share = 0, n = 3) => {
    const { eye, at, pane } = spot, e = eye.clone().lerp(at, share)
    e.y = Math.max(e.y, eye.y)
    await look(e.x + pane.along.x * side, e.y, e.z + pane.along.z * side, at.x, at.y, at.z, n)
  }
`
const kinds = (kind, rise) => ({
  [kind + '-before']: `(async () => { const sim = atx.sim; window.spot = seek('${kind}', ${rise}); if (!spot) return 'none'; await gaze(0, 0, 40); return [spot.eye, spot.pane.wide, spot.pane.tall] })()`,
  [kind + '-now']: `(async () => { if (!spot) return; shotAt(spot.at); await gaze(0, 0, 9); return atx.game.effects.load })()`,
  [kind + '-after']: `(async () => { if (!spot) return; for (const k of [-1, 1, 2]) { shotAt(spot.at.clone().addScaledVector(spot.pane.along, k * spot.pane.wide * 1.4)); await gaze(0, 0, 5) } await gaze(0, 0, 60); return atx.game.effects.openings.live })()`,
  [kind + '-side']: `(async () => { if (!spot) return; await gaze(2.4, 0.45, 20) })()`,
})
// The street from its middle with every window it may lose gone, and with none.
const panesCost = `(async () => {
  const G = atx.game, O = G.effects.openings, V3 = G.camera.position.constructor
  window.spot = seek('shop', 0.02)
  await gaze(0, -0.4, 40)
  const { eye, at, pane } = spot, back = eye.clone().lerp(at, -0.4)
  for (let r = 0; r < 24; r++) for (let c = 0; c < 60; c++) {
    const h = gun(back, at.clone().addScaledVector(pane.along, (c - 30) * 0.9).add(new V3(0, r * 0.9 - 1, 0)))
    if (h) O.strike(back, h.point, h, G.city)
  }
  const full = O.held, me = { ...structuredClone(P), x: back.x, y: back.y - 1.62, z: back.z, yaw: Math.atan2(at.x - back.x, back.z - at.z), pitch: 0.08, vehicle: '', seat: '', roof: 'sky', inside: '', speed: 0 }
  G.hands.update = () => (G.hands.visible = false)
  const gl = document.querySelector('canvas').getContext('webgl2'), dot = new Uint8Array(4), mid = (v) => v.sort((p, q) => p - q)[v.length >> 1]
  // Every other frame without them, so that whatever else the machine does falls on both.
  const clock = gl.getExtension('EXT_disjoint_timer_query_webgl2'), queries = [], took = { whole: [], shot: [] }, more = []
  const frame = (shown) => {
    O.visible = shown
    const q = clock && gl.createQuery(), t = performance.now()
    if (q) gl.beginQuery(clock.TIME_ELAPSED_EXT, q)
    G.draw(atx.sim, me, 1 / 60, [])
    if (q) { gl.endQuery(clock.TIME_ELAPSED_EXT); queries.push([shown, q]) }
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot)
    return performance.now() - t
  }
  for (let i = 0; i < 60; i++) frame(true)
  O.update = () => {}
  queries.length = 0
  for (let i = 0; i < 400; i++) {
    const first = i % 2 === 0, a = frame(first), b = frame(!first), [shot, whole] = first ? [a, b] : [b, a]
    took.shot.push(shot); took.whole.push(whole); more.push(shot - whole)
    if (i % 40 === 0) await new Promise((r) => setTimeout(r, 10))
  }
  await new Promise((r) => setTimeout(r, 500))
  const card = { true: [], false: [] }
  for (const [shown, q] of queries) if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) card[shown].push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6)
  O.visible = true
  return { open: full.size, whole: mid(took.whole), shot: mid(took.shot), more: mid(more), card: [mid(card.false), mid(card.true)] }
})()`
export const scenes = {
  panes: {
    begin: `(() => { const sim = atx.sim; S.zombies = []; ${panes} })()`,
    shots: {
      ...kinds('wall', 0.2), ...kinds('tower', 0.2), ...kinds('shop', 0.02),
      'blast-before': `(async () => { atx.game.effects.openings.empty(); await gaze(0, -0.4, 5) })()`,
      'blast-now': `(async () => { const { eye, at } = spot, m = eye.clone().lerp(at, 0.55); bang.push({ type: 'blast', name: 'Pipe bomb', id: 'nobody', x: m.x, y: m.y - 1.4, z: m.z }); await gaze(0, -0.4, 14); return atx.game.effects.openings.live })()`,
      'blast-after': `(async () => { await gaze(0, -0.4, 500); return atx.game.effects.openings.live })()`,
    },
  },
  ...balloonScenes,
  ...crashScenes,
  park: { begin: parkBegin, film: park, seconds: 36 },
  parkcuts: { begin: parkBegin, shots: Object.fromEntries([1, 5, 8, 11, 15, 18, 21, 25, 27.5, 30, 35].map((t, i, all) => ['p' + String(t).replace('.', '_'), `(async () => { const film = ${park}; for (let k = ${i ? Math.round(all[i - 1] * 30) + 1 : 0}; k <= ${Math.round(t * 30)}; k++) await film(k / 30); return [R.bag.x | 0, R.bag.z | 0, R.bag.y | 0] })()`])) },
  // Every second or so of the film, as stills to look over first.
  cuts: { begin: filmBegin, shots: Object.fromEntries([1, 5, 9, 12.4, 14, 17, 21, 26, 30, 33, 37.5, 41, 47, 52.5, 56, 61].map((t, i, all) => ['f' + String(t).replace('.', '_'), `(async () => { const film = ${film}; for (let k = ${i ? Math.round(all[i - 1] * 30) + 1 : 0}; k <= ${Math.round(t * 30)}; k++) await film(k / 30) })()`])) },
  flights: { begin: filmBegin, film, seconds: 62 },
  balloon: { begin: balloon(10), shots: balloonShots },
  'balloon-night': {
    begin: balloon(22),
    shots: {
      lawn: () => { board(); live(20, { power: true }); return shot([24, 12, 2], [0, 0, 11], 2) },
      dark: () => { show(); live(90, {}); return shot([24, 12, 2], [0, 0, 11], 2) },
      inside: () => { show(); live(20, { power: true, pitch: 0.9 }) },
      fire: () => { live(4, { power: true }); return shot([5, 3, 2.4], [0, 0, 3.6], 1) },
      level: () => show() || live(20, { power: true, pitch: -0.05, yaw: 0.3 }),
      over: () => { over(-880, 640, 120); live(30, { power: true, yaw: 1.2, pitch: -0.2 }) },
      afar: () => { live(10, { power: true }); return shot([-90, 70, -20], [0, 0, 8], 3) },
    },
  },
  'balloon-phone': {
    phone: [844, 390], begin: balloon(10),
    shots: { aboard: () => { board(); live(30, { pitch: -0.05 }) }, high: () => { over(-880, 640, 120); crowd(bag.x + 30, bag.z, 40, 60); live(30, { yaw: 1.2, pitch: -0.6 }) }, fire: () => live(8, { yaw: 1.2, pitch: -0.6, fire: true, power: true }) },
  },
  // What each new thing would still have to make a shader for, by name: only
  // parts of the city that come into view may be listed, nothing of the craft.
  shaders: {
    begin: balloon(22),
    shots: {
      before: () => { show(); live(30); const all = atx.game.renderer.info.programs; window.had = new Set(all); window.fresh = () => {
        const more = all.filter((p) => !had.has(p)), found = []
        more.forEach((p) => had.add(p))
        atx.game.scene.traverse((o) => { for (const m of [o.material].flat()) if (m && more.includes(atx.game.renderer.properties.get(m).currentProgram)) { const up = []; for (let x = o; x; x = x.parent) up.push(x.name || x.type); found.push(m.type + ' ' + m.name + ' on ' + up.join(' < ') + ' ' + Object.keys(o.geometry.attributes)) } })
        return [all.length, ...new Set(found)]
      }; return fresh() },
      moored: async () => { await shot([24, 12, 3], [0, 0, 10], 4); return fresh() },
      burning: async () => { board(); live(30, { power: true, pitch: 0.8 }); await shot([10, 5, 2], [0, 0, 5], 4); return fresh() },
      roof: async () => { const v = S.vehicles.find((v) => v.air); await look(v.x + 10, v.y + 5, v.z + 6, v.x, v.y, v.z, 4); return fresh() },
    },
  },
  // The district map, opened as a player does.
  map: {
    begin: balloon(10),
    shots: { open: async () => { dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', bubbles: true })); await new Promise((r) => setTimeout(r, 1200)) } },
  },
  roof: { begin: roof(10), shots: roofShots },
  'roof-dusk': { begin: roof(19.4), shots: { over: roofShots.over, stand: roofShots.stand } },
  'roof-night': { begin: roof(23), shots: roofShots },
  // Up from the street: the door, the lift's far end, the landing and the pad.
  walk: {
    begin: `(() => {
      S.hours = 10; S.zombies = []; atx.sim.recount()
      window.room = atx.sim.access.find((a) => a.name === 'sixth')
      Object.assign(P, room.door, { yaw: Math.atan2(room.x - room.door.x, room.door.z - room.z), pitch: 0 })
    })()`,
    shots: {
      door: () => { const yaw = P.yaw; P.z += 6; live(30, { yaw, pitch: 0.12 }) },
      lobby: () => { Object.assign(P, { x: room.x, z: room.z + room.d / 2 - 1.3, y: room.y, inside: room.id, yaw: 0 }); live(150, { forward: 1, yaw: 0 }) },
      landing: () => { let n = 0; while (!atx.sim.prompt(P.id).startsWith('Access') && n++ < 400) live(1, { forward: 1, yaw: 0 }); live(1, { use: true }); live(40, { yaw: P.yaw, pitch: -0.05 }) },
      half: () => live(170, { forward: 1, yaw: P.yaw }),
      pad: () => live(90, { forward: 1, yaw: P.yaw, pitch: -0.12 }),
      back: () => live(30, { yaw: P.yaw + 3.14, pitch: -0.06 }),
    },
  },
  wing: { begin: wing(10), shots },
  stow: { begin: stowed, shots: handover, film: handoverFilm, seconds: 13 },
  'stow-tall': { phone: [390, 844], begin: stowed, shots: handover, film: handoverFilm, seconds: 13 },
  'stow-wide': { phone: [844, 390], begin: stowed, shots: { controls: handover.controls, draw24: `live(24, { ...${JSON.stringify(glide)}, fire: true })`, draw60: `live(36, ${JSON.stringify(glide)})` } },
  // The pilot as other players see them.
  'stow-seen': { begin: `${stowed}; window.from = (out) => { const v = S.vehicles.find((v) => v.wing); v.wing.out = out; const s = Math.sin(v.yaw), c = Math.cos(v.yaw); return look(v.x + 2.1 * s + 1.1 * c, v.y + 1.7, v.z - 2.1 * c + 1.1 * s, v.x, v.y + 1.2, v.z, 4) }`, shots: { a: 'from(0)', b: 'from(0.28)', c: 'from(1)' } },
  // The other players, as you see them: standing, aiming, running, far off.
  ally: {
    begin: allies(10),
    shots: {
      front: 'group(0.4, 1.6, 4.4)',
      near: 'look(-272, ground + 1.62, 745.5, -272, ground + 1.35, 744, 30)',
      behind: 'group(-0.6, 1.8, -4.2)',
      running: '(async () => { for (let i = 0; i < 70; i++) { cast(1 / 60, () => ({ v: 7.2 })); await group(mates[1].x + 272 - 3.2, 1.5, mates[1].z - 744 + 2.6, 1) } })()',
      far: '(async () => { lineup(); await group(6, 2, 24) })()',
      afar: 'group(-14, 3, 48)',
    },
    film: allyFilm(allyMoves, 3.5),
    seconds: 22,
  },
  'ally-arms': { begin: allies(10), shots: {}, film: allyFilm(allyArms, 0), seconds: 21 },
  // Shooting from a car, a bus and a pod: a door's window goes down, fixed
  // glass bursts, a windscreen cracks and then drops out.
  'ally-windows': {
    begin: `(async () => { await ${allies(10)}
      const lead = mates[0], here = { x: lead.x, y: ground, z: lead.z }, all = S.vehicles
      window.bang = []
      window.ride = (name, seats) => {
        const v = { ...structuredClone(all.find((a) => a.name === name) ?? { ...all.find((a) => a.name === 'Sedan'), name }), id: 'ride ' + name + Math.random(), ...here, yaw: 0, driver: mates[0].id, speed: 0, hp: 100, riders: [] }
        S.vehicles = [v]
        for (const m of mates) { delete m.seat; delete m.berth; m.vehicle = ''; m.y = -50; m.aim = false }
        mates[0].vehicle = v.id; Object.assign(mates[0], { x: v.x, y: v.y, z: v.z, yaw: 0 })
        seats.forEach(([berth, gun], i) => { const m = mates[i + 1]; Object.assign(m, { seat: v.id, berth, pitch: 0, gear: [{ name: gun, ammo: 9, reserve: 9 }], slot: 0 }); v.riders.push(m.id) })
        window.car = v
      }
      window.turnTo = (i, round, pitch = 0) => { const m = mates[i + 1]; Object.assign(m, { yaw: car.yaw + round, pitch }); atx.sim.settle(m.id) }
      window.fire = (i) => { const m = mates[i + 1]; bang.push({ type: 'shot', id: m.id, name: m.gear[0].name, x: m.x, y: m.y, z: m.z }) }
      window.shootAt = (r, u, gun, spots) => { const m = mates[5], c = [car.x + r, car.y, car.z - u]; Object.assign(m, { x: c[0], y: c[1], z: c[2] }); for (const [x, y, z] of spots) {
        const d = [car.x + x - c[0], y - 1.62, car.z + z - c[2]]; Object.assign(m, { yaw: Math.atan2(d[0], -d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) })
        bang.push({ type: 'shot', id: m.id, name: gun, x: m.x, y: m.y, z: m.z }, { type: 'impact', id: 'b', name: 'vehicle', x: car.x + x, y: car.y + y, z: car.z + z }) }
        atx.game.draw(atx.sim, P, 1 / 60, bang.splice(0)); m.y = -50 }
      window.view = (r, u, h, y = 1.1, n = 1, ur = 0) => look(car.x + r, car.y + h, car.z - u, car.x + ur, car.y + y, car.z, n) })()`,
    shots: {
      up: '(ride("Sedan", [[0, "Rifle"], [2, "Pistol"]]), turnTo(0, 0.7), turnTo(1, 1.2), view(3, 1.6, 1.5, 1, 9))',
      half: 'view(3, 1.6, 1.5, 1, 32)',
      down: 'view(3, 1.6, 1.5, 1, 60)',
      crack: '(turnTo(0, 0), fire(0), view(1.5, 3.4, 1.7, 1.1, 6))',
      out: '(fire(0), view(1.5, 3.4, 1.7, 1.1, 10))',
      burst: '(ride("City bus", [[1, "Rifle"], [3, "Pistol"]]), turnTo(0, 1.35), turnTo(1, 1.5), (async () => { await view(5, 1.5, 2.2, 1.9, 40); fire(0); await view(5, 1.5, 2.2, 1.9, 7) })())',
      after: 'view(5, 1.5, 2.2, 1.9, 60)',
      pod: '(ride("Zoox", [[1, "Rifle"]]), turnTo(0, 1.3), (async () => { await view(3.4, 1.2, 1.6, 1.1, 40); fire(0); await view(3.4, 1.2, 1.6, 1.1, 60) })())',
      truck: '(ride("Fire truck", [[0, "Rifle"], [2, "Shotgun"]]), turnTo(0, 0.9), turnTo(1, 1.4), view(4.6, 5, 2.4, 1.9, 100))',
      posts: '(ride("Sedan", [[0, "Rifle"]]), turnTo(0, 0), fire(0), view(0.9, 2.3, 1.5, 1.1, 10), fire(0), view(0.9, 2.3, 1.5, 1.1, 70))',
      'posts-side': '(turnTo(0, 1.3), view(2, 0.9, 1.35, 1.1, 12))',
      'posts-far': 'view(-1.9, 1.5, 1.45, 1.1, 12)',
      'posts-suv': '(ride("State trooper SUV", [[0, "Rifle"]]), turnTo(0, 0), fire(0), view(1, 2.6, 1.7, 1.3, 10), fire(0), view(1, 2.6, 1.7, 1.3, 70), turnTo(0, 1.3), view(1.9, 1.6, 1.7, 1.3, 12))',
      'posts-pickup': '(ride("Pickup", [[0, "Rifle"]]), turnTo(0, 0), fire(0), view(1, 2.6, 1.7, 1.3, 10), fire(0), view(1, 2.6, 1.7, 1.3, 70), turnTo(0, 1.3), view(1.9, 1.6, 1.7, 1.3, 12))',
      'posts-tesla': '(ride("Tesla Model Y", [[0, "Rifle"]]), turnTo(0, 0), fire(0), view(1, 2.6, 1.7, 1.3, 10), fire(0), view(1, 2.6, 1.7, 1.3, 70), turnTo(0, 1.3), view(1.9, 1.6, 1.7, 1.3, 12))',
      holes: '(ride("Sedan", []), shootAt(3.4, -2.6, "Rifle", [[0.9, 0.75, -0.3], [0.9, 0.62, 0.3], [0.9, 0.7, 0.8], [0.9, 0.55, -1.2], [0.9, 0.8, 1.5], [0.6, 0.95, -1.6]]), view(2, 0.7, 1.3, 0.75, 110))',
      'holes-glass': '(shootAt(3.4, -1.4, "Rifle", [[0.9, 1.15, -0.3], [0.9, 1.18, 0.5]]), view(2.4, 0.9, 1.4, 0.9, 110))',
      'holes-shotgun': '(ride("State trooper SUV", []), shootAt(4, 0.6, "Shotgun", [[1, 0.9, -0.2], [1, 0.8, 1.2]]), view(2.4, 0.2, 1.4, 0.9, 110))',
      'holes-front': '(ride("Pickup", []), shootAt(0.8, 7, "Rifle", [[0.3, 1, -2.7], [-0.2, 0.8, -2.7], [0.5, 1.35, -2.7], [0.1, 1.4, -2.7]]), view(1, 4.2, 1.6, 1, 110))',
      'holes-bus': '(ride("City bus", []), shootAt(7, 2, "Rifle", [[1.3, 1.9, -2], [1.3, 1, -1], [1.3, 0.9, 0.6], [1.3, 1.9, 1]]), view(3.4, 1.2, 1.7, 1.3, 110))',
      'blast-before': '(ride("Sedan", []), S.vehicles.push({ ...structuredClone(car), id: "far", x: car.x + 4.6, z: car.z + 1, yaw: 0.5, driver: "", name: "Tesla Model Y" }), view(6, 5.5, 2.2, 0.9, 8))',
      'blast-now': '(bang.push({ type: "blast", id: mates[1].id, name: "Pipe bomb", x: car.x + 2.3, y: car.y, z: car.z - 2.4 }), view(6, 5.5, 2.2, 0.9, 5))',
      'blast-after': 'view(5, 4, 1.9, 0.9, 260)',
      mine: '(ride("Sedan", []), window.sit = (berth, round, shots, n) => { Object.assign(P, { seat: car.id, berth, vehicle: "", roof: "", inside: "", yaw: car.yaw + round, pitch: 0, hp: 100 }); if (!car.riders.includes(P.id)) car.riders.push(P.id); atx.sim.settle(P.id); for (let i = 0; i < n; i++) atx.game.draw(atx.sim, P, 1 / 60, i === n - 8 && shots ? [{ type: "shot", id: P.id, name: P.gear[P.slot].name, x: P.x, y: P.y, z: P.z }] : []) }, sit(0, 0.1, 1, 30))',
      'mine-out': 'sit(0, 0.1, 1, 30)',
      'mine-post': 'sit(0, 0.6, 0, 30)',
      'mine-side': 'sit(0, 1.3, 0, 90)',
      'mine-pod': '(delete P.seat, ride("Zoox", []), sit(1, 0.9, 0, 30))',
      'mine-pod-out': '(sit(1, 1.3, 1, 30), sit(1, 0.9, 0, 30), delete P.seat)',
      trooper: '(ride("State trooper SUV", [[0, "Rifle"], [2, "Shotgun"], [1, "Pistol"]]), turnTo(0, 0.4), turnTo(1, 2.2), turnTo(2, -1.4), view(3.4, 0.6, 1.8, 1.2, 100))',
    },
    film: async (t) => {
      const f = Math.round(t * 30), every = (a, b, n) => t >= a && t < b && (f - Math.round(a * 30)) % n === 0
      if (f === 0) ride('Sedan', [[0, 'Rifle'], [2, 'Pistol']])
      if (t < 6) {
        turnTo(0, 0.2 + 1.1 * Math.min(1, Math.max(0, (t - 1.4) / 0.6)))
        turnTo(1, 1.2 + 0.25 * Math.sin(t))
        if (every(2.6, 2.95, 5) || every(4.4, 4.75, 5)) fire(0)
        if (every(3.6, 4.1, 14)) fire(1)
        return view(2.3, 1.1 - 0.1 * t, 1.5, 1.1, 2)
      }
      if (t < 9.6) {
        turnTo(0, 0.04)
        if (every(7, 9.2, t < 7.9 ? 27 : 12)) fire(0)
        return view(1.1, 2.7, 1.7, 1.15, 2)
      }
      if (f === Math.round(9.6 * 30)) ride('City bus', [[1, 'Rifle'], [3, 'Pistol']])
      turnTo(0, 1.35)
      turnTo(1, 1.5)
      if (every(10.8, 11.2, 5) || every(12.8, 13.2, 5)) fire(0)
      if (every(11.8, 13.6, 14)) fire(1)
      return view(3.9, 2.2, 2.2, 1.9, 2, 0.4)
    },
    seconds: 14.5,
  },
  // Friends in cars that were hit from the side: arms and weapons go over the
  // bent sill, and nobody sits in the door.
  'ally-dents': {
    begin: '0',
    shots: Object.fromEntries(
      [
        ['sedan', 'Sedan', 0.95, 1.1, ['wall', 90]],
        ['tesla', 'Tesla Model Y', 0.99, 1.2, ['blast', 500]],
        ['trooper', 'State trooper SUV', 1.08, 1.35, ['post', 250]],
        ['pickup', 'Pickup', 1.02, 1.25, ['wall', 250]],
      ].flatMap(([key, name, wide, y, [by, harm]]) => [
        [key, `(ride('${name}', [[0, 'Rifle'], ${name === 'Pickup' ? '' : "[2, 'Pistol']"}]), car.dents = [[${wide * 10}, 1, 6, ${harm}, '${by}', 27]], turnTo(0, 1.5), ${name === 'Pickup' ? '0' : 'turnTo(1, 1.4)'}, fire(0), ${name === 'Pickup' ? '0' : 'fire(1)'}, view(2.6, 1.4, ${y + 0.4}, ${y - 0.1}, 100))`],
        [key + '-side', `view(2.3, -0.4, ${y + 0.15}, ${y - 0.05}, 2)`],
        [key + '-front', `view(1.5, 2.5, ${y + 0.4}, ${y}, 2, 0.4)`],
        [key + '-top', `view(1.7, 0.3, ${y + 1.3}, ${y - 0.1}, 2, 0.3)`],
        [key + '-ahead', `(turnTo(0, 0), view(1.9, 1.5, ${y + 0.4}, ${y - 0.05}, 60))`],
      ])
    ),
  },
  // Down and hurt, a friend's help, back on their feet, and the end; then what
  // each trade looks like, near and far.
  'ally-help': {
    begin: `(async () => { await ${allies(10)}
      const [a, b] = mates
      mates.forEach((m, i) => i > 1 && (m.y = -50))
      Object.assign(a, { x: -272, z: 744, yaw: 2.6, hp: 100 }); a.real = { x: a.x, z: a.z }; a.goal = { ...a.real }
      Object.assign(b, { x: -270.7, z: 744.1, yaw: 4.8, hp: 100, aim: false, gear: [{ name: 'Shotgun', ammo: 5, reserve: 5 }] }); b.real = { x: b.x, z: b.z }; b.goal = { ...b.real }
      window.run = async (n, x = 1.9, h = 1.5, z = 2.6, y = 0.6) => { for (let i = 0; i < n; i++) atx.game.draw(atx.sim, P, 1 / 60, []); await look(-271.5 + x, ground + h, 744.3 + z, -271.6, ground + y, 744.3, 1) } })()`,
    shots: {
      stand: 'run(40)',
      drop1: '(Object.assign(mates[0], { hp: 0, down: 40 }), run(12, 0.3, 1.1, 2.1, 0.6))',
      drop2: 'run(10, 0.3, 1.1, 2.1, 0.6)',
      drop3: 'run(12, 0.3, 1.1, 2.1, 0.6)',
      hurt: 'run(110)',
      'hurt-near': 'run(1, 0.3, 1.1, 1.9, 0.5)',
      'hurt-side': 'run(1, -2.4, 1, 0.6, 0.5)',
      'hurt-look': '((mates[0].yaw += 0.8), run(50, 0.3, 1.1, 1.9, 0.5))',
      help: '((mates[0].yaw -= 0.8), (mates[1].helping = mates[0].id), run(80))',
      'help-behind': 'run(4, 2.2, 1.6, -1.6)',
      'help-near': 'run(4, -0.3, 1.2, 2.1, 0.5)',
      'help-far': 'run(1, 9, 1.8, 14)',
      rising: '(Object.assign(mates[0], { hp: 40, down: undefined }), delete mates[1].helping, run(14, 0.3, 1.3, 2.1, 0.7))',
      rising2: 'run(14, 0.3, 1.3, 2.1, 0.7)',
      rising3: 'run(14, 0.3, 1.3, 2.1, 0.7)',
      up: 'run(70)',
      heal: '((mates[0].hp = 40), (mates[1].helping = mates[0].id), run(80, 1.9, 1.6, 2.6, 1))',
      'heal-near': 'run(6, -0.6, 1.6, 2.2, 1.1)',
      last: '(delete mates[1].helping, Object.assign(mates[0], { hp: 0, down: 40 }), run(120), (mates[0].down = 0), run(150))',
      'last-near': 'run(1, 0.3, 1.1, 1.9, 0.3)',
    },
  },
  'ally-trades': {
    begin: `(async () => { await ${allies(10)}
      const roles = ['medic', 'mechanic', 'demolitionist', 'runner', 'medic', 'mechanic']
      lineup(); mates.forEach((m, i) => Object.assign(m, { role: roles[i] }))
      window.run = async (n, ...at) => { for (let i = 0; i < n; i++) atx.game.draw(atx.sim, P, 1 / 60, []); await group(...at, 1) } })()`,
    shots: {
      front: 'run(40, 0.2, 1.6, 4.6)',
      behind: 'run(2, -0.4, 1.8, -4.2)',
      'behind-near': 'look(-273.4, ground + 1.5, 742.2, -273.8, ground + 1.2, 744.2, 2)',
      far: 'run(1, 4, 2, -27)',
      afar: 'run(1, 8, 3, -60)',
      'far-front': 'run(1, 4, 2, 27)',
    },
  },
  // One of them turning on the spot, from a camera that stays put: slowly,
  // briskly the other way, about face, then only looking around.
  'ally-turn': {
    begin: allies(10),
    shots: {},
    film: async (t) => {
      const turn = t < 1 ? 0 : t < 5.2 ? 1.5 : t < 6.2 ? 0 : t < 8.4 ? -2.9 : t < 9.4 ? 0 : t < 9.9 ? 6.3 : t < 11 ? 0 : 0.96 * Math.cos((t - 11) * 3)
      if (t === 0) lineup()
      const lead = mates[0]
      for (let n = 0; n < 2; n++) {
        cast(1 / 60, (i) => (i ? {} : { turn }))
        mates.forEach((m, i) => i && (m.y = -50))
        await look(lead.x + 0.5, ground + 1.25, lead.z + 2.7, lead.x, ground + 0.86, lead.z, 1)
      }
    },
    seconds: 13,
  },
  // Others in and on things: the pilot under a wing with the toggles and then
  // the gun, someone under a parachute and in free fall, a driver, a passenger
  // on the bus and one in the balloon.
  'ally-ride': {
    begin: `(async () => { ${stowed}; window.wing = S.vehicles.find((v) => v.wing); await ${allies(10)}
      const [a, b, c, d, e, f] = mates
      const put = (m, x, y, z, more) => Object.assign(m, { x, y, z, aim: false, roof: '', inside: '' }, more)
      window.pilot = a; put(a, wing.x, wing.y, wing.z, { vehicle: wing.id, yaw: wing.yaw }); wing.driver = a.id
      const rig = { t: 3, vx: 0, vz: 0, heading: 3, speed: 8, left: 0, right: 0, bank: 0, stall: 0 }
      put(b, -272, ground + 30, 744, { rig: { phase: 'canopy', ...rig }, yaw: 3 }); put(c, -266, ground + 31, 744, { rig: { phase: 'freefall', ...rig }, yaw: 3 })
      const car = S.vehicles.find((v) => v.name === 'Pickup') ?? S.vehicles.find((v) => v.name === 'Sedan'), bus = S.vehicles.find((v) => v.name === 'City bus'), bag = S.vehicles.find((v) => v.bag)
      window.rides = { car, bus, bag }
      if (car) put(d, car.x, car.y, car.z, { vehicle: car.id, yaw: car.yaw }), (car.driver = d.id)
      if (bus) put(e, bus.x, bus.y + 0.9, bus.z, { seat: bus.id, yaw: bus.yaw + 1.2 }), (bus.riders = [e.id])
      if (bag) put(f, bag.x + 0.4, bag.y + 0.3, bag.z, { seat: bag.id, yaw: 1 }), (bag.riders = [f.id])
      window.by = (v, r, u, h, y = 1.2, n = 6) => { const s = Math.sin(v.yaw), c = Math.cos(v.yaw); return look(v.x + u * s + r * c, v.y + h, v.z - u * c + r * s, v.x, v.y + y, v.z, n) } })()`,
    shots: {
      toggles: '(wing.wing.out = 0, by(wing, 1.1, 2.1, 1.7, 1.2, 30))',
      half: '(wing.wing.out = 0.4, by(wing, 1.1, 2.1, 1.7))',
      gun: '(wing.wing.out = 1, by(wing, 1.3, 2.1, 1.7, 1.2, 40))',
      side: 'by(wing, 2.6, 0.2, 1.5)',
      canopy: 'by(mates[1], 1.5, 2.6, 1.6, 1.0)',
      fall: 'by(mates[2], 2.2, 1.4, 1.8, 0.9)',
      car: 'rides.car ? by(rides.car, -2.6, 2.2, 1.7) : 0',
      through: 'rides.car ? by(rides.car, 0, 4.5, 1.6) : 0',
      bus: 'rides.bus ? by(rides.bus, 4, 1, 2.2, 1.8) : 0',
      balloon: 'rides.bag ? by(rides.bag, 2.6, 2.6, 2.4, 1.6) : 0',
    },
  },
  // What three of them cost near by: blocks of frames with them and without, in
  // turn. Each frame is waited for, so it is the work of both processors.
  'holes-cost': { begin: () => 0, shots: { cost: holesCost } },
  'holes-cost-phone': { phone: [844, 390], begin: () => 0, shots: { cost: holesCost } },
  'ally-cost': { begin: allies(10), shots: { cost: costOf } },
  'ally-cost-phone': { phone: [844, 390], begin: allies(10), shots: { cost: costOf } },
  'ally-night': { begin: allies(22.5), shots: { front: 'group(0.4, 1.6, 4.4)', behind: 'group(-0.6, 1.8, -4.2)' } },
  // On the garage before a launch.
  'stow-deck': { phone: [390, 844], begin: `${stowed}; (() => { const v = S.vehicles.find((v) => v.wing); Object.assign(v, { ...atx.pad ?? {}, speed: 0 }); Object.assign(v.wing, { landed: true, throttle: 0, vy: 0 }); v.y = atx.sim.support(v.x, v.z, 60).y })()`, shots: { ready: 'live(3, { pitch: -0.1 })' } },
  'wing-night': { begin: wing(22), shots: { rifle: shots.rifle, firing: shots.firing, shotgun: shots.shotgun } },
  'wing-phone': {
    phone: [844, 390], begin: wing(10),
    shots: { fly: () => live(30, { forward: 0.35, pitch: -0.35, yaw: 0.2 }), fire: () => live(8, { forward: 0.35, pitch: -0.35, yaw: 0.2, fire: true }) },
  },
  'wing-tall': {
    phone: [390, 844], begin: wing(10),
    shots: { fly: () => live(30, { forward: 0.35, pitch: -0.35, yaw: 0.2 }), fire: () => live(8, { forward: 0.35, pitch: -0.35, yaw: 0.2, fire: true }) },
  },
}
const near = Object.fromEntries(['wall', 'tower', 'shop'].map((k) => [k + '-near', `(async () => { window.spot = seek('${k}', ${k === 'shop' ? 0.02 : 0.2}, 3, 9); if (!spot) return 'none'; await gaze(0, 0, 30); for (const i of [0, 1]) shotAt(spot.at.clone().addScaledVector(spot.pane.along, i * spot.pane.wide * 1.4)); await gaze(1, 0.35, 90) })()`]))
const street = scenes.panes.shots
scenes['panes-near'] = { begin: scenes.panes.begin, shots: near }
scenes['panes-night'] = { begin: scenes.panes.begin.replace('S.zombies = [];', 'S.zombies = []; S.hours = 21;'), shots: { ...near, 'shop-before': street['shop-before'], 'blast-now': street['blast-now'], 'blast-after': street['blast-after'] } }
scenes['panes-phone'] = { phone: [844, 390], begin: scenes.panes.begin, shots: { ...near, 'shop-before': street['shop-before'], 'blast-now': street['blast-now'], 'blast-after': street['blast-after'] } }
scenes['panes-cost'] = { begin: scenes.panes.begin, shots: { cost: panesCost } }
scenes['panes-cost-phone'] = { phone: [844, 390], begin: scenes.panes.begin, shots: { cost: panesCost } }
for (const name of ['holes-cost', 'holes-cost-phone', 'ally-dents']) scenes[name].begin = scenes['ally-windows'].begin
