// What each scene of bench/aloft.mjs plays. Everything here runs in the page.
const wing = (hour) => `(() => {
  const s = S, v = s.vehicles.find((v) => v.wing)
  s.hours = ${hour}
  Object.assign(P, { x: v.x, z: v.z, y: v.y, vehicle: v.id, roof: '' })
  v.driver = P.id
  window.craft = v
  // Over West Sixth, sixty metres up, heading east.
  Object.assign(v, { x: -760, z: 545, y: atx.sim.ground(-760, 545) + 42, yaw: 1.57, speed: 11 })
  Object.assign(v.wing, { landed: false, inflation: 1, throttle: 0.4 })
  s.zombies = Array.from({ length: 46 }, (_, i) => body(-700 + ((i * 37) % 190), 540 + ((i * 53) % 34) - 17, { kind: i % 5 ? 'shambler' : 'runner' }))
  atx.sim.recount()
  hold('Rifle')
  live(80, { forward: 0.35, pitch: -0.3 })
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
export const scenes = {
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
