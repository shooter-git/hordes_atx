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
export const scenes = {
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
