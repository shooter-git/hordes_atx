// Crashes on Congress Avenue for bench/aloft.mjs, to watch bodywork bend.
// `ride` puts a car in the street; `ram` drives it at the nearest wall that way
// and stops the moment it strikes.
const ride = (name, hour = 10) => `(async () => {
  S.hours = ${hour}; S.zombies = []; atx.sim.recount()
  const v = (window.car = S.vehicles.find((v) => v.name === '${name}') ?? Object.assign(S.vehicles.find((v) => v.name === 'Sedan'), { name: '${name}' }))
  // The nearest wall square ahead of the avenue, and a run-up to it.
  window.aim = (degrees = 0, run = 12) => {
    const from = { x: -272, z: 748 }
    let hit
    for (let k = 0; k < 72 && !hit; k++) {
      const yaw = 0.345 + Math.PI / 2 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.03
      for (let d = 4; d < 60; d += 0.1) {
        const x = from.x + Math.sin(yaw) * d, z = from.z - Math.cos(yaw) * d
        if (!atx.sim.blocked(x, z, 0.3)) continue
        // Square to it: the same distance a little to either side.
        const side = [-1.2, 1.2].map((s) => { for (let e = d - 4; e < d + 4; e += 0.1) if (atx.sim.blocked(from.x + Math.cos(yaw) * s + Math.sin(yaw) * e, from.z + Math.sin(yaw) * s - Math.cos(yaw) * e, 0.3)) return e; return 99 })
        if (Math.abs(side[0] - side[1]) < 0.25) hit = { x, z, yaw, d }
        break
      }
    }
    if (!hit) return 'no wall'
    window.wall = hit
    const yaw = hit.yaw + degrees * Math.PI / 180, x = hit.x - Math.sin(yaw) * run, z = hit.z + Math.cos(yaw) * run
    Object.assign(v, { x, z, y: atx.sim.ground(x, z), yaw, speed: 0, hp: 100, driver: P.id, dents: undefined, kits: undefined, riders: [], windows: undefined })
    Object.assign(P, { x, z, y: v.y, vehicle: v.id, roof: '', inside: '', yaw, pitch: -0.05, hp: 100 })
    // Nothing else in the way.
    for (const o of S.vehicles) if (o !== v && Math.hypot(o.x - hit.x, o.z - hit.z) < 30) o.x += 400
    return hit
  }
  window.ram = (speed) => {
    for (let i = 0; i < 400 && v.hp === 100; i++) {
      const was = v.speed
      v.speed = speed
      atx.sim.step({ [P.id]: { forward: 1 } })
      P.hp = 100
      if (v.hp < 100) return { left: Math.round(v.hp * 10) / 10, dents: v.dents, was: Math.round(was * 2.237) }
    }
    return 'missed'
  }
  // From the car's own side of the street: ahead, aside and up, in metres.
  window.beside = async (ahead, aside, up, n = 1, dt = 1 / 60, low = 0.7) => {
    const s = Math.sin(v.yaw), c = Math.cos(v.yaw), [, front] = [0, 2.3]
    const at = { x: v.x + s * (front + ahead) + c * aside, z: v.z - c * (front + ahead) + s * aside }
    for (let i = 0; i < n; i++) await look(at.x, v.y + up, at.z, v.x + s * 0.8, v.y + low, v.z - c * 0.8, 1)
  }
  // Back from the wall, for a look at its face.
  window.back = (m) => { v.speed = 0; v.x -= Math.sin(v.yaw) * m; v.z += Math.cos(v.yaw) * m; Object.assign(P, { x: v.x, z: v.z }) }
  return aim(0)
})()`
// Three quarters from the front, once the car has come back off the wall.
const seen = (degrees, speed, view) => `(async () => { aim(${degrees}); await beside(${view}, 12); const said = ram(${speed}); await beside(${view}, 80); back(7); await beside(${view}, 10); return said })()`
const sides = { front: '1.2, -3.2, 1.5', side: '-1.5, -4.2, 1.3', above: '0.6, -2.4, 2.6' }
export const crashScenes = {
  crash: {
    begin: ride('Sedan'),
    shots: {
      before: `(async () => { await beside(${sides.side}, 20) })()`,
      ...Object.fromEntries(Object.entries(sides).map(([k, view]) => ['wall40-' + k, seen(0, 17.9, view)])),
      'wall20-front': seen(0, 8.9, sides.front),
      'glance40-front': seen(-60, 17.9, sides.front),
      // Through the windscreen, as whoever drives sees it.
      cabin: `(() => { aim(0); show(); live(12, { pitch: -0.1 }); const said = ram(17.9); live(70, { yaw: 0, pitch: -0.12 }); return said })()`,
    },
  },
  'crash-bus': { begin: ride('City bus'), shots: { front: seen(0, 17, '3.5, -5, 2.2') } },
  'crash-pickup': { begin: ride('Pickup'), shots: { front: seen(0, 17.9, sides.front) } },
  // Driven into the wall and seen from the side, at half speed.
  'crash-film': {
    begin: ride('Sedan'),
    seconds: 5,
    film: `async (t) => {
      const k = Math.round(t * 30)
      if (!k) { aim(0, 16); window.hitAt = 0; car.speed = 17.9 }
      if (!window.hitAt) { const was = car.hp; car.speed = 17.9; atx.sim.step({ [P.id]: { forward: 1 } }); if (car.hp < was) window.hitAt = k }
      else atx.sim.step({ [P.id]: { brake: k > hitAt + 12 } })
      P.hp = 100
      const s = Math.sin(wall.yaw), c = Math.cos(wall.yaw)
      await look(wall.x - s * 4.4 - c * 4.6, car.y + 1.35, wall.z + c * 4.4 - s * 4.6, wall.x - s * 2.6, car.y + 0.7, wall.z + c * 2.6, 1)
    }`,
  },
  // What a frame costs while three cars crumple beside the camera, and once they
  // are still. Each is waited for, so it is the work of both processors.
  'crash-cost': { begin: ride('Sedan'), shots: { cost: cost() } },
  'crash-cost-phone': { phone: [844, 390], begin: ride('Sedan'), shots: { cost: cost() } },
}
function cost() {
  return `(async () => {
    aim(0)
    const near = S.vehicles.filter((o) => ['Sedan', 'Pickup', 'City bus', 'Police cruiser', 'Golf cart'].includes(o.name) && o !== car).slice(0, 2)
    near.forEach((o, i) => Object.assign(o, { x: car.x + Math.cos(car.yaw) * 3 * (i + 1), z: car.z + Math.sin(car.yaw) * 3 * (i + 1), y: car.y, yaw: car.yaw, hp: 80 }))
    const all = [car, ...near], gl = atx.game.renderer.getContext(), pixel = new Uint8Array(4)
    const frame = async () => { const t = performance.now(); await beside(${sides.front}); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); return performance.now() - t }
    const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
    for (let i = 0; i < 60; i++) await frame()
    const whole = [], first = [], crumpling = [], bent = []
    for (let round = 0; round < 6; round++) {
      for (const o of all) o.dents = undefined
      for (let i = 0; i < 12; i++) await frame()
      for (let i = 0; i < 20; i++) whole.push(await frame())
      for (const o of all) o.dents = [[0, -23, 6, 150 + round, 'wall', 18]]
      first.push(await frame())
      for (let i = 0; i < 20; i++) crumpling.push(await frame())
      for (let i = 0; i < 90; i++) await frame()
      for (let i = 0; i < 20; i++) bent.push(await frame())
    }
    return { vehicles: all.map((o) => o.name), ms: { whole: middle(whole).toFixed(2), crumpling: middle(crumpling).toFixed(2), bent: middle(bent).toFixed(2) }, first: first.map((n) => +n.toFixed(1)), worst: { whole: +Math.max(...whole).toFixed(1), crumpling: +Math.max(...crumpling).toFixed(1), bent: +Math.max(...bent).toFixed(1) } }
  })()`
}
