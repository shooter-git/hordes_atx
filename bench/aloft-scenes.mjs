// What each scene of bench/aloft.mjs plays. Everything here runs in the page.
import { balloonScenes } from './balloon-scenes.mjs'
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
export const scenes = {
  ...balloonScenes,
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
  // Another player, as you see them: standing, walking, running, aiming.
  ally: {
    begin: `(() => { S.hours = 10; S.zombies = []; atx.sim.recount(); const g = atx.sim.ground(-272, 748); Object.assign(P, { x: -272, z: 748, y: g, roof: '', inside: '', vehicle: '' })
      const mates = [[-1.6, 0, 0.2], [0, 0, 0], [1.6, 0, Math.PI], [3, -1, 1.2]].map(([x, z, yaw], i) => (S.players['mate' + i] = { ...structuredClone(P), id: 'mate' + i, x: -272 + x, z: 744 + z, y: g, yaw: Math.PI + yaw, speed: 0, gear: [{ name: ['Rifle', 'Pistol', 'Shotgun', 'Fire axe'][i], ammo: 5, reserve: 5 }], slot: 0, aim: i === 0 }))
      window.mates = mates
      window.group = (x, h, z, n = 30) => look(-272 + x, g + h, 744 + z, -272 + 0.6, g + 1, 744, n) })()`,
    shots: { front: 'group(0.6, 1.6, 4.2)', near: 'look(-272, S.players.mate1.y + 1.6, 745.3, -272, S.players.mate1.y + 1.45, 744, 30)', far: 'group(4, 2, 14)', running: '(() => { for (const m of mates) m.speed = 6; return group(-3, 1.6, 3.4) })()' },
  },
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
