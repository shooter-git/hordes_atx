// The balloon with its kits, for bench/aloft.mjs. Runs in the page, as
// aloft-scenes.mjs does; at and to are ahead, right and up from the balloon.
const begin = (hour, list = ['rimgun', 'bombs', 'fireworks', 'fans', 'anchor', 'tough']) => `(() => {
  S.hours = ${hour}
  S.zombies = []
  atx.sim.recount()
  const v = window.bag = S.vehicles.find((v) => v.bag), b = v.bag
  for (const k of ${JSON.stringify(list)}) { v.kits = { ...v.kits, [k]: true }; atx.sim.stockKit(v, k) }
  window.near = ([a, r, h]) => { const s = Math.sin(v.yaw), c = Math.cos(v.yaw); return [v.x + a * s + r * c, v.y + h, v.z - a * c + r * s] }
  window.shot = (at, to, n) => look(...near(at), ...near(to), n)
  window.board = () => { Object.assign(P, { x: v.x, y: v.y, z: v.z, roof: '', inside: '', vehicle: v.id }); v.driver = P.id; hold('Rifle'); show() }
  window.mode = (m) => { v.mode = m; v.trigger = false; v.drop = 0; if (m !== 'rimgun') delete b.gunner }
  // Still in the air over a spot, as if the wind had dropped.
  window.over = (x, z, high) => { Object.assign(v, { x, z, y: atx.sim.support(x, z, 1e3).y + high }); Object.assign(b, { landed: false, lift: 0, vx: 0, vy: 0, vz: 0 }); delete b.anchor }
  window.crowd = (x, z, n, wide) => { S.zombies = Array.from({ length: n }, (_, i) => body(x + ((i * 37) % wide) - wide / 2, z + ((i * 53) % wide) - wide / 2, { kind: i % 5 ? 'shambler' : 'runner', yaw: i })); atx.sim.recount() }
  // Heading and pitch, from the balloon's own, to a place on the ground.
  window.toward = (x, z, up = 1) => ({ yaw: Math.atan2(x - v.x, v.z - z) - v.yaw, pitch: Math.atan2(atx.sim.ground(x, z) + up - v.y - 1.7, Math.hypot(x - v.x, z - v.z)) })
  window.still = (n, c = {}) => { show(); for (let i = 0; i < n; i++) { b.vx = b.vz = b.vy = 0; b.lift = 0; live(1, typeof c === 'function' ? c(i) : c) } }
})()`
const outside = {
  whole: () => shot([22, 15, 3], [0, 0, 10.5], 4),
  basket: () => shot([3.6, 2.8, 2.1], [0, 0, 1.4], 4),
  other: () => shot([-3.1, -3.2, 1.2], [0, 0, 1.5], 4),
  side: () => shot([0.3, 4.2, 1.5], [0, 0, 1.5], 4),
  above: () => shot([2, -2.6, 3.7], [0, 0, 1.2], 4),
}
const use = {
  aboard: () => { over(-1800, 1420, 34); crowd(bag.x + 22, bag.z + 4, 50, 30); board(); still(30, { yaw: 0.2, pitch: -0.25 }) },
  gun: () => { mode('rimgun'); still(40, toward(bag.x + 22, bag.z + 4)); still(9, { ...toward(bag.x + 22, bag.z + 4), fire: true }) },
  gunaim: () => still(30, { ...toward(bag.x + 22, bag.z + 4), aim: true }),
  gundown: () => still(40, { yaw: 1.5, pitch: -1.35 }),
  gunside: () => { still(40, { yaw: 1.2, pitch: -0.5 }); still(4, { yaw: 1.2, pitch: -0.5, fire: true }); return shot([3.4, 4.4, 2.6], [0, 0, 1.6], 2) },
  bombs: () => { crowd(bag.x, bag.z, 60, 26); mode('bombs'); still(30, { yaw: 1.5, pitch: -1.2 }) },
  falling: () => { still(1, { yaw: 1.5, pitch: -1.2, fire: true }); still(40, { yaw: 1.5, pitch: -1.2 }) },
  blast: () => { let n = 0; while (S.shots.length && n++ < 300) still(1, { yaw: 1.5, pitch: -1.2 }); still(5, { yaw: 1.5, pitch: -1.2 }) },
  low: () => { over(-1800, 1420, 12); still(30, { yaw: 1.5, pitch: -0.9 }) },
  fireworks: () => { over(-1800, 1420, 34); crowd(bag.x + 55, bag.z + 6, 60, 30); mode('fireworks'); const c = toward(bag.x + 55, bag.z + 6); still(30, c); still(1, { ...c, fire: true }); still(38, c) },
  bursts: () => { const c = toward(bag.x + 55, bag.z + 6); still(56, c) },
  bursts2: () => { const c = toward(bag.x + 55, bag.z + 6); still(16, c) },
  salvoside: () => { const c = toward(bag.x + 55, bag.z + 6); still(120, c); still(1, { ...c, fire: true }); still(92, c); return shot([-10, 18, 3], [30, -2, -9], 1) },
  fans: () => { mode('arms'); live(70, { yaw: 0, pitch: 0.45, right: 1 }) },
  fansout: () => shot([4.5, 3.4, 2.4], [0, 0, 2.6], 1),
  anchor: () => { over(-1800, 1420, 40); mode('anchor'); live(4, { pitch: -1.1, yaw: 0.05 }); live(1, { fire: true, pitch: -1.1, yaw: 0.05 }); live(150, { pitch: -1.1, yaw: 0.05 }) },
  line: () => shot([16, 24, -8], [0, 0, -8], 4),
  hook: () => { const a = bag.bag.anchor; return look(a.x + 3, a.y + 1.6, a.z + 3, a.x, a.y + 0.5, a.z, 4) },
}
// The fitted balloon over the infected, then each kit at work: thirty frames a
// second, two ticks to a frame.
const filmBegin = begin(10) + `;(() => {
  const b = bag.bag, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  const hands = atx.game.hands, update = hands.update, hud = document.getElementById('hud')
  const K = (window.K = { cut: -1, yaw: 0, pitch: -0.2 })
  K.tick = (c = {}) => { const events = []; for (let i = 0; i < 2; i++) events.push(...atx.sim.step({ [P.id]: { yaw: K.yaw, pitch: K.pitch, ...c, arm: undefined } })); P.hp = 100; return events }
  // From the basket, with the interface; or from a place of its own.
  K.aboard = (c) => { const events = K.tick(c); show(); atx.game.draw(atx.sim, P, 1 / 30, events); atx.hud({ touch: false, pad: false }, events) }
  K.away = (c, from, to, n = 1) => {
    hud.style.visibility = 'hidden'
    hands.update = () => (hands.visible = false)
    for (let i = 0; i < n; i++) {
      const events = K.tick(c), [x, y, z] = from(), [a, h, d] = to()
      const eye = { ...structuredClone(P), x, y: y - 1.62, z, yaw: Math.atan2(a - x, z - d), pitch: Math.atan2(h - y, Math.hypot(a - x, d - z)), vehicle: '', seat: '', roof: 'sky', inside: '', speed: 0 }
      atx.game.draw(atx.sim, eye, 1 / 30, events)
    }
    hands.update = update
  }
  K.ease = (to, k = 0.08) => { K.yaw += wrap(to.yaw - K.yaw) * k; K.pitch += (to.pitch - K.pitch) * k }
  K.nearest = (min) => { let best, near = 1e9; for (const m of S.zombies) { if (m.hp <= 0) continue; const d = Math.hypot(m.x - bag.x, m.z - bag.z), off = Math.abs(wrap(Math.atan2(m.x - bag.x, bag.z - m.z) - bag.yaw - K.yaw)); if (d > min && d + off * 25 < near) { near = d + off * 25; best = m } } return best }
  K.level = (high) => { const y = atx.sim.support(bag.x, bag.z, 1e3).y + high; return { power: (y - bag.y) * 0.1 - b.vy > 0.12 } }
  K.settle = async (n, f) => { for (let i = 0; i < n; i++) { await f(); if (i % 6 === 0) await atx.skyline().catch(() => {}) } }
})()`
const film = async (t) => {
  const { aboard, away, ease, nearest, level, settle } = K, b = bag.bag
  const enter = (n) => K.cut !== n && ((K.cut = n), true)
  const mix = (a, b, k) => a + (b - a) * (k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k))
  const [X, Z] = [-1800, 1420], [A, B] = [X + 58, Z + 4]
  // Round the balloon: a turn, how far out, how high, and where to look.
  const orbit = (c, a, r, h, up, n) => away(c, () => [bag.x + Math.sin(a) * r, bag.y + h, bag.z + Math.cos(a) * r], () => [bag.x, bag.y + up, bag.z], n)
  if (t < 5.5) {
    if (enter(0)) { S.hours = 10; over(A, B, 30); crowd(A + 8, B, 130, 70); board(); mode('arms'); await settle(18, () => orbit(level(30), 2.5, 26, 5, 3)); over(A, B, 30) }
    const k = t / 5.5
    return orbit(level(30), mix(2.5, 1.2, k), mix(27, 8.5, k), mix(7, 1.6, k), mix(1, 1.3, k))
  }
  if (t < 13) {
    if (enter(1)) { mode('rimgun'); K.yaw = 0.4; K.pitch = -0.4; await settle(4, () => aboard(level(30))) }
    // One at a time, from the gun's own sights and a little ahead of their walk.
    if (!(K.at?.hp > 0) || K.at.dead) K.at = nearest(t > 10 ? 6 : 14)
    const m = K.at
    if (m) { const a = toward(m.x + Math.sin(m.yaw) * m.speed * 0.1, m.z - Math.cos(m.yaw) * m.speed * 0.1), d = Math.hypot(m.x - bag.x, m.z - bag.z); ease({ yaw: a.yaw, pitch: Math.atan2(m.y + 1 - bag.y - 1.6, d - 0.7) }, 0.3) }
    return aboard({ ...level(30), fire: t > 6.4 && t % 1.3 < 0.95 })
  }
  if (t < 20.5) {
    if (enter(2)) { over(A, B, 42); crowd(A + 6, B, 120, 44); mode('bombs'); bag.bombs = 8; K.yaw = 1.2; K.pitch = -1; await settle(6, () => aboard(level(42))) }
    const far = t > 16.6 && t < 18.8
    ease({ yaw: 1.2, pitch: -1.3 })
    const c = { ...level(42), fire: [14, 15.2, 16.4, 17.5, 18.9].some((a) => t >= a && t < a + 0.1) }
    return far ? orbit(c, 2, 30, -4, -22) : aboard(c)
  }
  if (t < 28.5) {
    if (enter(3)) { S.hours = 22; over(X, Z, 32); crowd(X + 58, Z + 4, 120, 40); mode('fireworks'); K.yaw = 0; await settle(18, () => { ease(toward(X + 58, Z + 4), 0.3); aboard(level(32)) }) }
    ease(toward(X + 58 + Math.sin(t) * 9, Z + 4), 0.1)
    const c = { ...level(32), fire: [20.9, 23.1, 25.5].some((a) => t >= a && t < a + 0.1) }
    return t < 24.6 ? aboard(c) : away(c, () => [bag.x - 12, bag.y + 3, bag.z + 20], () => [bag.x + 30, bag.y - 9, bag.z - 2])
  }
  if (t < 33) {
    if (enter(4)) { S.hours = 10; over(X, Z, 60); S.zombies = []; mode('arms'); K.yaw = 0; K.pitch = 0; b.vx = b.vz = 0; await settle(18, () => orbit(level(60), 0.4, 6, 3, 2.6)) }
    const k = (t - 28.5) / 4.5
    return orbit({ ...level(60), right: 1 }, mix(0.4, 1.3, k), mix(4.6, 13, k), mix(3.4, 3, k), mix(2.7, 4, k))
  }
  if (enter(5)) { over(A, B, 38); crowd(A, B, 60, 50); mode('anchor'); K.yaw = 0.05; K.pitch = -1.15; await settle(10, () => aboard(level(38))) }
  const c = { ...(t < 34 ? level(38) : {}), fire: t >= 33.6 && t < 33.7 }
  if (t < 35.6) return aboard(c)
  const k = (t - 35.6) / 3.4
  return orbit(c, mix(1.4, 0.7, k), mix(40, 46, k), mix(-22, -14, k), mix(-14, -10, k))
}
const cuts = [0.5, 3, 5.3, 7.5, 11, 14.3, 16.3, 17.4, 19.6, 21.8, 22.6, 23.9, 26.6, 27.4, 29.5, 32.5, 34.6, 36, 38.8]
export const balloonScenes = {
  'kits-film': { begin: filmBegin, film, seconds: 39 },
  'kits-cuts': { begin: filmBegin, shots: Object.fromEntries(cuts.map((t, i) => ['c' + String(t).replace('.', '_'), `(async () => { const film = ${film}; for (let k = ${i ? Math.round(cuts[i - 1] * 30) + 1 : 0}; k <= ${Math.round(t * 30)}; k++) await film(k / 30) })()`])) },
  kits: { begin: begin(10), shots: outside },
  // As the shaders scene: nothing of the kits may be listed as new
  // after what is ordinary.
  'kits-shaders': {
    begin: begin(22),
    shots: {
      before: () => { show(); live(30); const all = atx.game.renderer.info.programs; window.had = new Set(all); window.fresh = () => {
        const more = all.filter((p) => !had.has(p)), found = []
        more.forEach((p) => had.add(p))
        atx.game.scene.traverse((o) => { for (const m of [o.material].flat()) if (m && more.includes(atx.game.renderer.properties.get(m).currentProgram)) { const up = []; for (let x = o; x; x = x.parent) up.push(x.name || x.type); found.push(m.type + ' ' + m.name + ' on ' + up.join(' < ')) } })
        return [all.length, ...new Set(found)]
      }; return fresh() },
      fitted: async () => { await shot([5, 4, 2], [0, 0, 1.5], 4); return fresh() },
      case: async () => { const p = S.pickups.find((a) => a.name === 'Rim gun mount'), [x, , z] = near([4, 2, 0]); Object.assign(p, { x, z, y: atx.sim.ground(x, z) }); await shot([6, 4, 2], [4, 2, 0], 4); return fresh() },
      settled: () => { over(-1742, 1424, 34); crowd(bag.x + 30, bag.z, 40, 30); board(); live(60, { pitch: -0.3 }); return fresh() },
      // What any shot or thrown bomb on foot already asks for.
      ordinary: () => { live(20, { pitch: -0.4, fire: true }); hold('Pipe bomb', 1, 2); live(30, { pitch: -0.4 }); live(1, { pitch: -0.4, fire: true }); live(260, { pitch: -0.4 }); hold('Rifle'); return fresh() },
      gun: () => { mode('rimgun'); still(40, { pitch: -0.4 }); still(20, { pitch: -0.4, fire: true }); return fresh() },
      bombs: () => { mode('bombs'); still(30, { pitch: -1 }); still(1, { pitch: -1, fire: true }); still(200, { pitch: -1 }); return fresh() },
      fireworks: () => { mode('fireworks'); still(30, { pitch: -0.4 }); still(1, { pitch: -0.4, fire: true }); still(150, { pitch: -0.4 }); return fresh() },
      fans: () => { mode('arms'); live(60, { right: 1 }); return fresh() },
      anchor: () => { mode('anchor'); live(2); live(1, { fire: true }); live(120, { pitch: -1 }); return fresh() },
    },
  },
  'kits-night': { begin: begin(22), shots: { ...outside, burning: () => { board(); live(20, { power: true }); return shot([5, 4, 2.2], [0, 0, 2.2], 1) } } },
  'kits-use': { begin: begin(10), shots: use },
  'kits-use-night': { begin: begin(22), shots: use },
  // The six cases as they are found, and one as it is carried to the basket.
  'kits-found': {
    begin: begin(10, []),
    shots: {
      cases: () => {
        const names = ['Rim gun mount', 'Propane bomb rack', 'Fireworks battery', 'Steering fans', 'Anchor line', 'Tough envelope']
        names.forEach((name, i) => { const p = S.pickups.find((a) => a.name === name), [x, , z] = near([-14 + ((i / 3) | 0) * 1.1, -1.2 + (i % 3) * 1.2, 0]); Object.assign(p, { x, z, y: atx.sim.ground(x, z) }) })
        return shot([-16.6, 0, 1.75], [-13.4, 0, 0.2], 6)
      },
      ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => ['case' + i, `shot([${-14 + ((i / 3) | 0) * 1.1 - 1.25}, ${-1.2 + (i % 3) * 1.2 + 0.5}, 1], [${-14 + ((i / 3) | 0) * 1.1}, ${-1.2 + (i % 3) * 1.2}, 0.3], 3)`])),
      fit: () => { P.carry = 'Fireworks battery'; const [x, , z] = near([0, 2.2, 0]); Object.assign(P, { x, z, y: atx.sim.ground(x, z), roof: '', inside: '' }); show(); live(30, { yaw: Math.atan2(bag.x - x, z - bag.z), pitch: -0.2 }) },
    },
  },
  'kits-phone': {
    phone: [844, 390], begin: begin(10),
    shots: { gun: () => { use_(); mode('rimgun'); still(50, toward(bag.x + 22, bag.z + 4)) }, bombs: () => { over(-1800, 1420, 14); mode('bombs'); still(30, { yaw: 1.5, pitch: -1 }) }, fireworks: () => { mode('fireworks'); still(20, { pitch: -0.3 }) }, anchor: () => { mode('anchor'); still(20, { pitch: -0.3 }) } },
  },
}
balloonScenes['kits-phone'].begin += `;window.use_ = ${use.aboard}`
balloonScenes['kits-found-night'] = { ...balloonScenes['kits-found'], begin: begin(22, []) }
