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
  window.still = (n, c = {}) => { for (let i = 0; i < n; i++) { b.vx = b.vz = b.vy = 0; b.lift = 0; live(1, typeof c === 'function' ? c(i) : c) } }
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
  gun: () => { mode('rimgun'); still(40, toward(bag.x + 22, bag.z + 4)); still(9, (i) => ({ ...toward(bag.x + 22, bag.z + 4), fire: true })) },
  gunaim: () => still(30, { ...toward(bag.x + 22, bag.z + 4), aim: true }),
  gundown: () => still(40, { yaw: 1.5, pitch: -1.35 }),
  gunside: () => { still(4, { yaw: 1.2, pitch: -0.5, fire: true }); return shot([3.4, 4.4, 2.6], [0, 0, 1.6], 2) },
  bombs: () => { crowd(bag.x, bag.z, 60, 26); mode('bombs'); still(30, { yaw: 1.5, pitch: -1.2 }) },
  falling: () => { still(1, { yaw: 1.5, pitch: -1.2, fire: true }); still(40, { yaw: 1.5, pitch: -1.2 }) },
  blast: () => { let n = 0; while (S.shots.length && n++ < 300) still(1, { yaw: 1.5, pitch: -1.2 }); still(5, { yaw: 1.5, pitch: -1.2 }) },
  low: () => { over(-1800, 1420, 12); still(30, { yaw: 1.5, pitch: -0.9 }) },
  fireworks: () => { over(-1800, 1420, 34); crowd(bag.x + 55, bag.z + 6, 60, 30); mode('fireworks'); const c = toward(bag.x + 55, bag.z + 6); still(30, c); still(1, { ...c, fire: true }); still(38, c) },
  bursts: () => { const c = toward(bag.x + 55, bag.z + 6); still(26, c) },
  bursts2: () => { const c = toward(bag.x + 55, bag.z + 6); still(16, c) },
  salvoside: () => { const c = toward(bag.x + 55, bag.z + 6); still(120, c); still(1, { ...c, fire: true }); still(44, c); return shot([-14, 22, 4], [16, 0, -6], 1) },
  fans: () => { mode('arms'); live(70, { yaw: 0, pitch: 0.45, right: 1 }) },
  fansout: () => shot([4.5, 3.4, 2.4], [0, 0, 2.6], 1),
  anchor: () => { over(-1800, 1420, 40); mode('anchor'); live(4, { pitch: -1.1, yaw: 0.05 }); live(1, { fire: true, pitch: -1.1, yaw: 0.05 }); live(150, { pitch: -1.1, yaw: 0.05 }) },
  line: () => shot([16, 24, -8], [0, 0, -8], 4),
  hook: () => { const a = bag.bag.anchor; return look(a.x + 3, a.y + 1.6, a.z + 3, a.x, a.y + 0.5, a.z, 4) },
}
export const balloonScenes = {
  kits: { begin: begin(10), shots: outside },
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
