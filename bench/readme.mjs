// The pictures of README.md, taken again from any finished build:
//   node bench/readme.mjs <dist> <out dir> [picture,picture]
// Places, hours, numbers and cameras are all written down below, so the same
// build gives the same pictures but for flames and smoke. TRY=1 also takes the
// other moments and angles of each into <out dir>/tries, to choose from.
// ATX_GPU=1 draws on a real graphics card, QUALITY (Ultra) says how finely.
// The moving one needs an ffmpeg that writes GIF (FFMPEG names it). Where there
// is none its frames stay in <out dir>/moment, and
//   node bench/readme.mjs gif <out dir>
// makes it from them on another computer.
import { spawnSync } from 'node:child_process'
import { statSync } from 'node:fs'
import { createServer } from 'node:http'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'

const [dist, out, only] = process.argv.slice(2)
const tries = !!process.env.TRY,
  quality = process.env.QUALITY ?? 'Ultra'

// ---- The moving picture, from its frames ----
// It goes dark for a blink where the end meets the beginning, and starts just after that.
const film = { wide: 640, rate: 15, most: 6e6, seconds: 82 / 15, blink: 0.2 }
async function gif(dir) {
  const { wide, rate, seconds, blink } = film,
    to = join(dir, 'moment.gif')
  for (const [each, colours] of [
    [rate, 96],
    [12, 128],
    [12, 96],
    [12, 80],
    [10, 96],
    [10, 64],
  ]) {
    const steps = [
      `[0]eq=gamma=1.1,hqdn3d=4:3:5:5,fps=${each},scale=${wide}:-2:flags=lanczos,format=rgb24,fade=t=in:st=0:d=${blink},fade=t=out:st=${seconds - blink - 0.1}:d=${blink},split[a][b]`,
      `[a]trim=start=${blink},setpts=PTS-STARTPTS[late];[b]trim=end=${blink},setpts=PTS-STARTPTS[early];[late][early]concat,split[c][d]`,
      // A palette for every frame: the shop is all cream and brown, the street all blue.
      `[c]palettegen=max_colors=${colours}:stats_mode=single[p];[d][p]paletteuse=new=1:dither=none`,
    ]
    const made = spawnSync(process.env.FFMPEG || 'ffmpeg', [
      '-loglevel',
      'error',
      '-y',
      '-framerate',
      String(rate),
      '-i',
      join(dir, 'moment', '%03d.png'),
      '-filter_complex',
      steps.join(';'),
      '-loop',
      '0',
      to,
    ])
    if (made.error || made.status)
      return console.log(
        'moment: no GIF here, its frames are in',
        join(dir, 'moment'),
        String(made.error ?? made.stderr).slice(0, 200)
      )
    const { size } = statSync(to)
    console.log('moment.gif', each + ' a second,', colours + ' colours,', (size / 1e6).toFixed(2) + ' MB')
    if (size <= film.most) return
  }
}
if (dist === 'gif') {
  await gif(out)
  process.exit()
}
const { chromium } = await import('playwright')

// ---- What every scene may use, in the page ----
async function tools(o) {
  atx.play()
  await atx.game.ready
  await atx.skyline().catch(() => {})
  const sim = atx.sim,
    s = sim.state,
    P = s.players[atx.local],
    G = atx.game
  G.draw(sim, P, 1 / 60, [])
  await new Promise((r) => setTimeout(r, 3500))
  await G.horde.menagerie?.loading
  freeze()
  dice(7)
  Object.assign(window, { sim, s, P, G })
  s.hours = o.hour
  s.nextWave = 1e9
  G.only = o.sky ?? 'clear'
  if (o.gun) {
    P.gear = [
      { name: o.gun, ammo: o.ammo ?? 16, reserve: o.reserve ?? 48 },
      { name: 'Machete', ammo: 1, reserve: 0 },
    ]
    P.slot = 0
  }
  atx.bind(atx.local)
  // Congress Avenue runs this way, toward the Capitol, and most streets with it or across it.
  window.north = 0.345
  window.wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
  window.far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  window.toward = (a, from = P) => Math.atan2(a.x - from.x, from.z - a.z)
  // So many metres on and to the right of a place, on the ground.
  window.off = (from, ahead, right, yaw = north) => {
    const x = from.x + Math.sin(yaw) * ahead + Math.cos(yaw) * right,
      z = from.z - Math.cos(yaw) * ahead + Math.sin(yaw) * right
    return { x, z, y: sim.ground(x, z) }
  }
  const pad = { touch: !!o.touch, pad: false }
  // n ticks of the rules, a picture of every other one, the interface over it.
  window.live = (n, c = {}, draw = true) => {
    const all = []
    for (let i = 0; i < n; i += 2) {
      const e = [1, 2].flatMap(() =>
        sim.step({
          ...window.others,
          [P.id]: { yaw: P.yaw, pitch: P.pitch, ...(typeof c === 'function' ? c(i) : c) },
        })
      )
      all.push(...e)
      if (draw) {
        G.draw(sim, P, 1 / 30, e)
        atx.hud(pad, e)
      }
    }
    return all
  }
  // From a place of its own, as somebody else standing there would see it.
  const hud = document.getElementById('hud'),
    hands = G.hands,
    update = hands.update,
    focus = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(G.focus), 'fov')
  window.look = async (from, to, { fov = 70, n = 6, settle = true, still = true } = {}) => {
    const eye = {
      ...structuredClone(P),
      x: from.x,
      y: from.y - 1.62,
      z: from.z,
      yaw: toward(to, from),
      pitch: Math.atan2(to.y - from.y, far(to, from)),
      vehicle: '',
      seat: '',
      roof: 'sky',
      inside: '',
      speed: 0,
      helping: undefined,
      hp: 100,
      hurt: 0,
    }
    hud.style.visibility = 'hidden'
    hands.update = () => (hands.visible = false)
    Object.defineProperty(G.focus, 'fov', { configurable: true, get: () => fov })
    for (let i = 0; i < n; i++) {
      G.draw(sim, eye, still ? 1 / 240 : 1 / 60, [])
      if (settle && i < 2) await atx.skyline().catch(() => {})
    }
    hands.update = update
    Object.defineProperty(G.focus, 'fov', focus)
  }
  // Bodies of the scene's own, in clothes of one's choice (src/infected.ts).
  const proto = structuredClone(s.zombies.find((z) => z.kind === 'shambler' && !z.inside && !z.roof))
  let made = 0
  window.body = (at, look, more = {}) => ({
    ...structuredClone(proto),
    id: 'r' + made++,
    x: at.x,
    z: at.z,
    y: sim.ground(at.x, at.z),
    tx: at.x,
    tz: at.z,
    look,
    yaw: 0,
    speed: 0,
    attack: 0,
    hit: 0,
    hp: 90,
    dead: 0,
    alert: 0,
    phase: made * 1.7,
    roof: '',
    inside: '',
    ...more,
  })
  // They alone within sight, and the rest of the city as it was.
  window.cast = (list) => {
    s.zombies = [...list, ...s.zombies.filter((m) => m.id[0] !== 'r' && far(m, P) > 160)]
    sim.awake = [...list]
    sim.stale = true
    sim.recount?.()
  }
  // What the interface says as a run begins has been said.
  window.hush = () => {
    cast([])
    live(900, { yaw: P.vehicle ? 0 : P.yaw, pitch: 0 }, false)
    for (let i = 0; i < 1500; i++) atx.hud(pad, [])
    P.hp = 100
  }
  // Plain clothes: everybody but the officer and the guardsman.
  window.plain = [0, 1, 2, 3, 5, 6, 7, 8, 9, 10, 12, 13, 15, 16, 17, 18, 19, 20, 21, 22, 4, 11]
  // A vehicle whose panes are whole: some have a cracked one all their life (src/fleetShade.ts).
  const chance = (a) => {
    let h = 27
    for (const c of a) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0
    h >>>= 0
    return (Math.imul(h ^ (h >>> 13), 0x9e3779b1) >>> 0) / 4294967296
  }
  window.whole = (name) =>
    s.vehicles.find(
      (v) => v.name === name && (chance('wear' + v.id) * 11.3) % 1 < 0.8 && chance('scar' + v.id) < 0.7
    )
  // Friends, as the game draws them, once their models are here.
  window.join = async (ids, guns) => {
    const all = ids.map(
      (id, i) =>
        (s.players[id] = {
          ...structuredClone(P),
          id,
          speed: 0,
          vy: 0,
          reload: 0,
          cooldown: 0,
          aim: false,
          slot: 0,
          hp: 100,
          vehicle: '',
          seat: '',
          gear: [{ name: guns[i], ammo: 30, reserve: 60 }],
        })
    )
    for (let i = 0; i < 400 && !G.horde.maker; i++) {
      G.draw(sim, P, 1 / 60, [])
      await new Promise((r) => setTimeout(r, 50))
    }
    return all
  }
  // Nobody next to somebody in the same clothes, and no officers in front.
  window.dress = (list) =>
    list.forEach(
      (m, i) =>
        ['gorger', 'howler', 'spire', 'brood', 'drowned'].includes(m.kind) ||
        (m.look = plain[(i * 5) % plain.length])
    )
}

// ---- The scenes ----
// `begin` sets one up; each of `shots` goes on from the one before it and is a
// picture. `pick` is the one that goes on the page.
const scenes = {
  cover: {
    size: [1600, 580],
    seed: 2,
    hour: 17 + 2 / 3,
    cover: true,
    pick: 'd',
    bright: 1.12,
    begin: async () => {
      window.fire = s.vehicles.filter((v) => v.hp <= 0).sort((a, b) => far(a, P) - far(b, P))[0]
      live(60)
      const near = s.zombies.filter((m) => far(m, fire) < 16).sort((a, b) => a.id.localeCompare(b.id))
      near.forEach((m, i) => (m.look = [7, 2, 19, 3, 12, 6, 18, 1, 13, 20, 4, 8, 22, 21, 17][i % 15]))
      window.start = structuredClone(near)
      // Those round the fire have noticed; the first of them is nearly here.
      window.scene = async (ahead, right, up, turn, tilt, fov, who, n = 60) => {
        const from = { ...off(fire, ahead, right), y: fire.y + up }
        near.forEach((m, i) => Object.assign(m, structuredClone(start[i])))
        // Nobody stands where the lettering goes.
        near.forEach(
          (m) => wrap(toward(m, from) - north - turn) < -0.13 && Object.assign(m, off(from, -30, 0))
        )
        Object.assign(P, off(from, 0, 0), { hp: 100 })
        const placed = who.map(([a, r, look], i) => {
          const m = near[i],
            at = off(from, a, r, north + turn)
          return Object.assign(m, at, {
            look,
            yaw: toward(from, at),
            alert: 14,
            held: undefined,
            speed: 1.1,
            tx: from.x,
            tz: from.z,
          })
        })
        live(n)
        await look(from, { ...off(from, 40, 0, north + turn), y: from.y + 40 * tilt }, { fov, n: 16 })
        return placed.map((m) => Math.round(far(m, from) * 10) / 10)
      }
    },
    shots: {
      a: () =>
        scene(
          -13,
          5,
          1.0,
          -0.41,
          0.12,
          36,
          [
            [3.9, 2.35, 10],
            [8.8, 1.9, 16],
            [11, 3.6, 5],
          ],
          40
        ),
      b: () =>
        scene(
          -13,
          5,
          1.0,
          -0.41,
          0.12,
          36,
          [
            [3.7, 2.1, 10],
            [8.8, 1.2, 16],
            [11, 3.4, 5],
          ],
          44
        ),
      c: () =>
        scene(
          -13,
          5,
          1.0,
          -0.41,
          0.12,
          36,
          [
            [3.8, 2.2, 16],
            [8.8, 1.9, 10],
            [11, 3.6, 5],
          ],
          40
        ),
      d: () =>
        scene(
          -13,
          5,
          0.9,
          -0.41,
          0.13,
          34,
          [
            [3.8, 2.0, 10],
            [8.8, 1.7, 0],
            [11, 3.4, 5],
          ],
          36
        ),
    },
  },
  moment: {
    size: [1280, 720],
    seed: 3,
    hour: 17.9,
    gun: 'Shotgun',
    ammo: 7,
    reserve: 21,
    film: true,
    frames: 82,
    begin: async () => {
      // Red River Street, and a shop somebody is trying to get out of.
      const stand = (at, yaw) => Object.assign(P, off(at, 0, 0), { yaw, pitch: 0, hp: 100 })
      const all = [...s.zombies]
      stand({ x: 380, z: 560 }, north + Math.PI - 0.6)
      hush()
      stand({ x: 380, z: 560 }, north + Math.PI - 0.6)
      s.zombies = all
      sim.stale = true
      sim.recount?.()
      const d = sim.director(),
        phase = (name) => Object.assign(s.pace, { phase: name, until: s.tick + 9999 })
      for (let i = 0; i < 80 && !(d.band.length > 30 && d.way?.ready); i++) {
        phase('quiet')
        live(60, {}, false)
      }
      phase('build')
      d.walls = { row: { id: 'doors', reach: [10, 38], tell: 8.5 } }
      d.front(P)
      d.walls.list = d.walls.list.filter((q) => far(q.at, { x: 390.5, z: 570.5 }) < 3)
      while (d.walls) d.front(P)
      const door = d.door
      if (!door) throw Error('Nobody at a window')
      // Whoever is about in the street has gone; the others wait inside.
      dress(s.zombies)
      s.zombies = s.zombies.filter((m) => m.inside || d.band.includes(m) || far(m, P) > 75)
      s.vehicles = s.vehicles.filter((v) => far(v, P) > 40)
      sim.stale = true
      d.door = { ...door, since: s.tick + 60, give: true, first: [] }
      d.stray = 1e9
      const spot = {
        x: door.at.x + door.to.x * 3.6 + door.to.z * 0.8,
        z: door.at.z + door.to.z * 3.6 - door.to.x * 0.8,
      }
      stand(spot, toward(door.at, spot))
      live(60 * 9.4)
      P.hp = 100
      P.gear[0].ammo = 7
      const up = [
        [13, -1.5, 5],
        [17, 2.5, 12],
        [21, -4.5, 2],
        [24, 0.5, 17],
        [28, 4, 9],
        [31, -2, 20],
        [36, 1, 7],
        [41, -4, 3],
        [46, 3, 13],
      ].map(([a, r, look]) =>
        body(off(P, a, r, north), look, { yaw: north + Math.PI, alert: 14, speed: 1 })
      )
      s.zombies.push(...up)
      sim.stale = true
      // Two shots, both hands into whoever is nearest, right around and away up the street.
      const shots = [0.6, 1.6],
        turnAt = 3.2
      let t = 0,
        k = 0,
        yaw = P.yaw,
        pitch = 0,
        turned = 0
      const ease = (n) => (1 - Math.cos((Math.PI * n) / 14)) / 2
      window.film = () => {
        const seen = s.zombies.filter(
          (m) =>
            m.hp > 0 &&
            far(m, P) < 20 &&
            Math.abs(wrap(toward(m) - yaw)) < 0.9 &&
            sim.visible({ ...P, y: P.y + 1.6 }, { x: m.x, y: m.y + 1.4, z: m.z })
        )
        const it = seen.sort((a, b) => far(a, P) - far(b, P))[0]
        live(4, () => {
          t += 1 / 60
          const c = {}
          if (t < turnAt && it) {
            yaw += wrap(toward(it) - yaw) * 0.16
            pitch += (Math.atan2(it.y + 1.35 - P.y - 1.62, far(it, P)) - pitch) * 0.16
          }
          if (k < shots.length && t >= shots[k]) {
            k++
            c.fire = true
          }
          if (t > 2.8 && t < 2.84) c.shove = true
          if (t > turnAt && turned < 14) yaw += Math.PI * (ease(++turned) - ease(turned - 1)) * 1
          else if (turned) yaw += wrap(north - yaw) * 0.12
          if (turned) {
            pitch += (0.02 - pitch) * 0.15
            Object.assign(c, { forward: 1, sprint: true })
          }
          return { ...c, yaw, pitch }
        })
        return {
          t: +t.toFixed(2),
          hp: Math.round(P.hp),
          n: seen.length,
          near: it && +far(it, P).toFixed(1),
          ammo: P.gear[P.slot].ammo,
          at: [Math.round(P.x), Math.round(P.z)],
        }
      }
      return { d: far(door.at, P), band: d.band.length, turn: P.yaw - north }
    },
    shots: {},
  },
  crowd: {
    size: [1600, 900],
    hour: 17.8,
    sky: 'broken',
    gun: 'Shotgun',
    ammo: 7,
    reserve: 28,
    pick: 'a',
    bright: 1.1,
    begin: async () => {
      const mid = { x: 151, z: 879 },
        east = 1.8648
      window.stand = (along, right, turn, n, count = 60) => {
        Object.assign(P, off(mid, along, right, east), {
          yaw: east + Math.PI + turn,
          pitch: 0.02,
          hp: 100,
        })
        if (!window.quiet) {
          hush()
          window.quiet = 1
        }
        Object.assign(P, off(mid, along, right, east), {
          yaw: east + Math.PI + turn,
          pitch: 0.02,
          hp: 100,
        })
        const list = Array.from({ length: count }, (_, i) => {
          const a = 5 + 32 * (i / count) ** 1.1,
            r = (((i * 0.618 + 0.3) % 1) - 0.5) * (i > 20 ? 13 : 9)
          return body(sim.free(off(P, a, r, east + Math.PI).x, off(P, a, r, east + Math.PI).z, 0.4), 0, {
            yaw: east + ((i % 5) - 2) * 0.1,
            alert: 14,
            speed: 1,
            kind: i % 9 === 8 ? 'runner' : 'shambler',
          })
        })
        dress(list)
        cast(list)
        live(n)
        P.gear[0].ammo = 6
        live(2)
        return {
          hp: P.hp,
          seen: list.filter((m) => sim.visible({ ...P, y: P.y + 1.6 }, { x: m.x, y: m.y + 1.4, z: m.z }))
            .length,
          near: Math.min(...list.map((m) => far(m, P))),
        }
      }
    },
    shots: {
      a: () => stand(78, -3, 0.05, 100),
      b: () => stand(78, -3, 0.05, 112),
      c: () => stand(-31, -4.5, 0.06, 100),
    },
  },
  night: {
    size: [1600, 900],
    hour: 45,
    gun: 'Shotgun',
    ammo: 6,
    reserve: 14,
    pick: 'c',
    bright: 1.2,
    begin: async () => {
      // West Fifth at Nueces, a day after the power went.
      s.outage = 34
      const at = { x: -860, z: 660 },
        yaw = north + Math.PI / 2
      Object.assign(P, off(at, 0, 0), { yaw, pitch: 0 })
      hush()
      window.night = (list, n) => {
        s.hours = 45
        Object.assign(P, off(at, 0, 0), { yaw, pitch: 0.04, hp: 100 })
        cast(
          list.map(([ahead, right, look]) =>
            body(off(P, ahead, right, yaw), look, { yaw: yaw + Math.PI, alert: 14, speed: 1.1 })
          )
        )
        live(n)
      }
    },
    shots: {
      a: () =>
        night(
          [
            [2.9, -1.0, 4],
            [4.9, 1.9, 16],
            [7, -2.9, 9],
            [9, 0.3, 3],
            [12, 2.8, 18],
            [15, -1.5, 2],
          ],
          40
        ),
      b: () =>
        night(
          [
            [2.7, -0.9, 2],
            [4.6, 1.8, 4],
            [6.4, -2.7, 16],
            [8.5, 0.2, 7],
            [11, 2.6, 9],
            [14, -1.8, 21],
          ],
          34
        ),
      c: () =>
        night(
          [
            [2.9, -1.0, 4],
            [4.7, 2.0, 16],
            [6.2, -2.9, 9],
            [8, 0.5, 3],
            [9.5, 3.6, 18],
            [10.5, -1.6, 2],
            [12.5, -4.8, 7],
            [13.5, 1.7, 20],
            [15.5, -0.5, 12],
            [17.5, 4.6, 1],
            [19, -3, 6],
            [22, 1.3, 13],
            [24, -5.4, 8],
            [27, 3.4, 17],
            [30, -1, 21],
            [34, 1.9, 10],
          ],
          40
        ),
    },
  },
  gorger: {
    size: [1600, 900],
    hour: 16,
    pick: 'c',
    begin: async () => {
      // On the bridge, with downtown and the lake ahead.
      const at = { x: -497, z: 1442 }
      const v = whole('Sedan')
      s.vehicles = s.vehicles.filter((w) => w === v || far(w, at) > 90)
      const spot = off(at, 0, 0)
      Object.assign(v, spot, { yaw: north, speed: 0, hp: 100, driver: P.id })
      Object.assign(P, spot, { vehicle: v.id, roof: '', yaw: north, pitch: 0 })
      window.car = v
      hush()
      window.meet = (ahead, right, mass, turn, around, n, side = 0, pitch = 0) => {
        const place = off(at, 0, side)
        Object.assign(car, place, { yaw: north, speed: 7 })
        Object.assign(P, place, { hp: 100 })
        const big = body(off(place, ahead, right), 0, {
          kind: 'gorger',
          mass,
          hp: 640 + 165 * mass,
          yaw: north + Math.PI + turn,
          alert: 14,
        })
        cast([
          big,
          ...around.map(([a, r, look, t = 0]) =>
            body(off(place, a, r), look, { yaw: north + Math.PI + t, alert: 14, speed: 1 })
          ),
        ])
        window.big = big
        return on(n, 0.35, pitch)
      }
      window.on = (n, forward, pitch = 0) => {
        live(n, { forward, yaw: 0, pitch, brake: forward < 0 })
        return {
          d: +far(big, P).toFixed(1),
          move: big.beast?.move,
          speed: +car.speed.toFixed(1),
          hp: P.hp,
        }
      }
    },
    shots: {
      a: () => {
        meet(
          24,
          2.6,
          26,
          -0.1,
          [
            [32, -4, 7],
            [30, 6, 17],
            [40, 0, 13],
            [26, -5, 1],
            [36, 3, 2],
          ],
          74,
          -3
        )
        on(12, 0)
        on(12, -1)
        return on(14, 0)
      },
      b: () => on(10, 0),
      c: () => on(10, 0),
      d: () => on(12, 0),
      e: () => on(14, 0),
    },
  },
  howler: {
    size: [1600, 900],
    hour: 17.9,
    pick: 'b',
    bright: 1.1,
    begin: async () => {
      const yaw = north,
        here = { x: -558, z: 850 }
      Object.assign(P, off(here, 0, 0), { yaw, pitch: 0 })
      hush()
      window.said = () => (M.beast ? G.horde.menagerie.moves(M.kind)[M.beast.move].name : '')
      // Until his breath has filled both lungs.
      window.sing = (wait) => {
        Object.assign(P, off(here, 0, 0), { yaw, pitch: 0, hp: 100 })
        const list = Array.from({ length: 40 }, (_, i) => {
          const at = off(P, 11.5 + 24 * (i / 40), (((i * 0.618 + 0.2) % 1) - 0.5) * 13, yaw)
          return body(sim.free(at.x, at.z, 0.4), 0, { yaw: yaw + Math.PI, alert: 14, speed: 1 })
        })
        dress(list)
        window.M = body(off(P, 8, 0.4, yaw), 0, {
          kind: 'howler',
          hp: 420,
          yaw: yaw + Math.PI,
          alert: 30,
        })
        cast([M, ...list])
        for (let i = 0; i < 700 && !(said() === 'swell' && M.beast.t > wait); i += 2) {
          if (M.beast) M.beast.mind.hoarse = 9
          P.hp = 100
          live(2)
        }
        return { move: said(), t: M.beast?.t, d: far(M, P) }
      }
      window.portrait = async (d, up, side, fov, toUp) => {
        await look(
          { ...off(M, -d, side, yaw), y: M.y + up },
          { x: M.x, z: M.z, y: M.y + toUp },
          { fov, n: 8 }
        )
        return { move: said(), t: M.beast.t }
      }
    },
    shots: {
      a: async () => {
        const r = sing(1.2)
        await portrait(3.5, 1.2, 0.5, 56, 1.7)
        return r
      },
      b: () => portrait(3.3, 0.95, -0.6, 58, 1.7),
      c: async () => {
        live(14)
        return portrait(3.5, 1.2, 0.5, 56, 1.7)
      },
    },
  },
  spire: {
    size: [1600, 900],
    hour: 17.9,
    gun: 'Shotgun',
    ammo: 6,
    reserve: 21,
    pick: 'c',
    bright: 1.1,
    begin: async () => {
      Object.assign(P, off({ x: 380, z: 560 }, 0, 0), { yaw: north, pitch: 0 })
      hush()
      // Asleep on a wall that can be seen from the street; it only takes to one while nobody is near.
      window.den = async (base, skip = 0, back = 12, lowest = 16, highest = 60) => {
        const near = sim.world.buildings.filter(
          (b) => b.h > lowest && b.h < highest && Math.hypot(b.p[0][0] - base.x, b.p[0][1] - base.z) < 260
        )
        for (const b of near)
          for (let i = 0; i < b.p.length; i++) {
            const [ax, az] = b.p[i],
              [bx, bz] = b.p[(i + 1) % b.p.length],
              l = Math.hypot(bx - ax, bz - az)
            if (l < 12) continue
            for (const e of [1, -1]) {
              const nx = (e * (bz - az)) / l,
                nz = (-e * (bx - ax)) / l,
                cx = (ax + bx) / 2,
                cz = (az + bz) / 2
              const q = (d) => ({
                x: cx + nx * d,
                z: cz + nz * d,
                y: sim.ground(cx + nx * d, cz + nz * d),
              })
              const here = q(back)
              if (
                [2, 6, 10, 14, 18].some((d) => {
                  const g = q(d)
                  return sim.solid(g.x, g.y + 1, g.z) || sim.solid(g.x, g.y + 9, g.z)
                }) ||
                Math.abs(here.y - q(2).y) > 1.5
              )
                continue
              Object.assign(P, q(90))
              const m = body(q(2.5), 0, { kind: 'spire', hp: 600, alert: 0 })
              cast([m])
              live(6, {}, false)
              Object.assign(P, here, { yaw: toward(m, here), pitch: 0.3 })
              if (
                m.beast?.phase !== 1 ||
                m.y - here.y < 4 ||
                m.y - here.y > 12 ||
                !sim.visible({ x: here.x, y: here.y + 1.6, z: here.z }, { x: m.x, y: m.y + 1, z: m.z })
              )
                continue
              if (skip-- > 0) continue
              G.city.stream(P.x, P.z, 3, true)
              P.pitch = Math.atan2(m.y + 0.6 - P.y - 1.62, far(m, P)) - 0.12
              live(20)
              await atx.skyline().catch(() => {})
              live(20)
              return {
                up: +(m.y - here.y).toFixed(1),
                d: +far(m, P).toFixed(1),
                at: [Math.round(here.x), Math.round(here.z)],
                b: b.name ?? b.id,
              }
            }
          }
        return 'no wall'
      }
    },
    shots: {
      a: async () => {
        const r = await den({ x: 170, z: 880 }),
          m = s.zombies[0]
        await look(
          { x: P.x, y: P.y + 1.62, z: P.z },
          { x: m.x, y: m.y + 0.4, z: m.z },
          { fov: 22, n: 12 }
        )
        return r
      },
      b: async () => {
        const r = await den({ x: 380, z: 560 }),
          m = s.zombies[0]
        await look(
          { x: P.x, y: P.y + 1.62, z: P.z },
          { x: m.x, y: m.y + 0.4, z: m.z },
          { fov: 22, n: 12 }
        )
        return r
      },
      c: async () => {
        const r = await den({ x: 170, z: 880 }),
          m = s.zombies[0]
        await look(
          { x: P.x, y: P.y + 1.62, z: P.z },
          { x: m.x, y: m.y + 0.3, z: m.z },
          { fov: 14, n: 12 }
        )
        return r
      },
    },
  },
  bus: {
    size: [1600, 900],
    hour: 10,
    pick: 'd',
    gun: 'Rifle',
    ammo: 30,
    reserve: 120,
    begin: async () => {
      const at = off({ x: -900, z: 650 }, 0, 0),
        east = north + Math.PI / 2
      const v = s.vehicles.find((v) => v.name === 'City bus')
      s.vehicles = s.vehicles.filter((w) => w === v || far(w, at) > 120)
      Object.assign(v, { kits: { plow: true, armor: true, fortress: true }, hp: 100 })
      Object.assign(P, at, { yaw: east, pitch: 0 })
      hush()
      const [driver, ...rest] = await join(['mate12', 'mate1', 'mate2'], ['Pistol', 'Rifle', 'Shotgun'])
      window.coach = v
      // Down West Fifth into those who wait at Nueces: one at the wheel, the others on the roof.
      window.ride = (start, side, n, near, count, deep, aboard) => {
        const b = off(at, start, side, east)
        Object.assign(v, b, { yaw: east, speed: 13, hp: 100, driver: driver.id, riders: [] })
        Object.assign(driver, b, { yaw: east, vehicle: v.id })
        ;[...(aboard ? [P] : []), ...rest].forEach((q, i) => {
          Object.assign(q, b, {
            seat: v.id,
            berth: 4 + i,
            yaw: east + [0.1, -0.5, 0.4][i],
            pitch: -0.25,
            vehicle: '',
          })
          v.riders.push(q.id)
        })
        if (!aboard)
          Object.assign(P, off(b, (n / 60) * 13.6 + 16, -7, east), {
            seat: '',
            berth: undefined,
            vehicle: '',
            yaw: east + Math.PI,
          })
        for (const q of v.riders) sim.settle(q)
        const run = (n / 60) * 13.6
        const list = Array.from({ length: count }, (_, i) => {
          const a = off(
            b,
            run + near + deep * (i / count) ** 1.1,
            1.6 + (((i * 0.618) % 1) - 0.5) * 9.5,
            east
          )
          return body(a, 0, { yaw: toward(b, a) + ((i % 5) - 2) * 0.22, alert: 14, speed: 1.1 })
        })
        dress(list)
        cast(list)
        window.others = {
          [driver.id]: { forward: 1, yaw: 0 },
          mate1: { yaw: east - 0.5, pitch: -0.3, aim: true },
          mate2: { yaw: east + 0.4, pitch: -0.3, aim: true },
        }
        live(n, aboard ? { yaw: east + 0.1, pitch: -0.32 } : {})
        return {
          bus: [Math.round(v.x), Math.round(v.z)],
          speed: +v.speed.toFixed(1),
          near: +Math.min(...list.map((m) => far(m, v))).toFixed(1),
          down: list.filter((m) => m.hp <= 0).length,
        }
      }
      window.shoot = async (ahead, right, up, toAhead, toUp, fov, toRight = 0) =>
        look(
          { ...off(v, ahead, right, v.yaw), y: v.y + up },
          { ...off(v, toAhead, toRight, v.yaw), y: v.y + toUp },
          { fov, n: 10 }
        )
    },
    shots: {
      a: async () => {
        const r = ride(0, 0, 52, 6.5, 30, 10)
        await shoot(14, 6.8, 3.6, 4.2, 2.7, 52, 0.6)
        return r
      },
      b: async () => {
        await shoot(13.5, -6.8, 3.8, 4.2, 2.7, 52, -0.6)
        return coach.speed
      },
      c: async () => {
        live(8)
        await shoot(14, 6.8, 3.6, 4.2, 2.7, 52, 0.6)
        return coach.speed
      },
      d: async () => {
        await shoot(12.5, 6.6, 5.9, 3.6, 2.3, 52, 0.4)
        return coach.speed
      },
    },
  },
  paramotor: {
    size: [1600, 900],
    hour: 10,
    gun: 'Rifle',
    ammo: 30,
    reserve: 120,
    pick: 'c',
    begin: async () => {
      const v = s.vehicles.find((v) => v.wing)
      Object.assign(P, { x: -272, z: 748, y: sim.ground(-272, 748) })
      hush()
      window.fly = (up, c, z0 = 748, side = 0, n = 40) => {
        const from = off({ x: -272 + (748 - z0) * 0.359, z: z0 }, 0, side)
        Object.assign(P, { x: from.x, z: from.z, y: v.y, vehicle: v.id, roof: '', hp: 100 })
        v.driver = P.id
        Object.assign(v, { x: from.x, z: from.z, y: from.y + up, yaw: north, speed: 11 })
        Object.assign(v.wing, { landed: false, inflation: 1, throttle: 0.4, out: 1, gun: true })
        const list = Array.from({ length: 190 }, (_, i) => {
          const a = 14 + 210 * (i / 190) ** 1.2,
            at = off(from, a, (((i * 0.618) % 1) - 0.5) * 19 - side - 2.2)
          return body(at, 0, {
            yaw: north + Math.PI + Math.sin(i),
            alert: 14,
            kind: i % 6 ? 'shambler' : 'runner',
          })
        })
        dress(list)
        cast(list)
        live(n, { forward: 0.35, ...c })
        return [v.x, v.y, v.z].map(Math.round)
      }
    },
    shots: {
      a: () => fly(9, { yaw: 0.17, pitch: -0.21 }, 627, -4),
      b: () => fly(10, { yaw: 0.16, pitch: -0.22 }, 648, -3.5),
      c: () => fly(9, { yaw: 0.14, pitch: -0.19 }, 612, -3),
    },
  },
  friends: {
    size: [1600, 900],
    hour: 10,
    pick: 'c',
    gun: 'Rifle',
    begin: async () => {
      hush()
      const at = off({ x: -170, z: 420 }, 5, 0)
      Object.assign(P, off(at, -3, 0), { yaw: north, pitch: 0 })
      const ids = ['mate12', 'mate1', 'mate2'],
        guns = ['Pistol', 'Shotgun', 'Rifle']
      window.mates = ids.map(
        (id, i) =>
          (s.players[id] = {
            ...structuredClone(P),
            id,
            speed: 0,
            vy: 0,
            reload: 0,
            cooldown: 0,
            aim: false,
            slot: 0,
            hp: 100,
            gear: [{ name: guns[i], ammo: 6, reserve: 20 }],
          })
      )
      const [a, b, c] = mates
      Object.assign(a, off(at, 0, 0), { yaw: 2.6 })
      Object.assign(b, off(at, 0.32, 1.26), { yaw: 4.8 })
      Object.assign(c, off(at, 2.6, -1.3), { yaw: north - 0.62, aim: true })
      const list = [
        [12.5, -3.7, 0],
        [14.5, -2.1, 9],
        [17, -4.6, 2],
        [18, -0.4, 7],
        [21, -3, 16],
        [24, 1.6, 1],
        [27, -1.2, 3],
        [31, 2.4, 21],
      ].map(([u, r, look]) => body(off(at, u, r), look, { yaw: north + Math.PI, alert: 14, speed: 1.1 }))
      cast(list)
      window.idle = (n) => {
        for (let i = 0; i < n; i++) G.draw(sim, P, 1 / 60, [])
      }
      window.group = async (ahead, right, up, fov = 50, toUp = 0.95, toRight = 0.2, toAhead = 0.6) =>
        look(
          { ...off(at, ahead, right), y: at.y + up },
          { ...off(at, toAhead, toRight), y: at.y + toUp },
          { fov, n: 4 }
        )
      for (let i = 0; i < 400 && !G.horde.maker; i++) {
        idle(1)
        await new Promise((r) => setTimeout(r, 50))
      }
      idle(40)
      Object.assign(a, { hp: 0, down: 40 })
      idle(150)
      b.helping = a.id
      idle(90)
    },
    shots: {
      a: () => group(-3.2, -1.5, 1.2, 46),
      b: () => group(-3.4, -1.3, 1.15, 43, 0.95, 0.05),
      c: () => group(-3.3, -1.9, 1.25, 44, 0.95, 0),
      d: () => group(-3.0, -1.2, 1.0, 48, 1, 0),
    },
  },
  phone: {
    size: [1688, 780],
    view: [844, 390],
    touch: true,
    hour: 17.75,
    gun: 'Pistol',
    pick: 'c',
    begin: async () => {
      const yaw = 0.35
      Object.assign(P, off({ x: 60, z: 1950 }, 0, 0), { yaw, pitch: 0 })
      hush()
      for (let i = 0; i < 1500; i++) atx.hud({ touch: true, pad: false }, [])
      window.street = (list, n, ahead = 0, right = 0, turn = 0) => {
        Object.assign(P, off({ x: 60, z: 1950 }, ahead, right, yaw), {
          yaw: yaw + turn,
          pitch: 0,
          hp: 100,
        })
        cast(
          list.map(([a, r, look]) =>
            body(off(P, a, r, yaw), look, { yaw: yaw + Math.PI, alert: 14, speed: 1.1 })
          )
        )
        live(n)
        return P.hp
      }
    },
    shots: {
      a: () =>
        street(
          [
            [2.3, -1.3, 5],
            [3.4, 1.2, 12],
            [4.6, -2.6, 2],
            [5, -0.2, 9],
            [6, 2.4, 17],
            [7, -1.7, 0],
            [8, 1, 20],
            [9.2, -3.8, 7],
            [10, 3.2, 3],
            [11.5, -0.6, 13],
            [13, 1.8, 6],
            [15, -2.6, 18],
            [17, 0.2, 1],
            [20, 3, 21],
            [22, -1, 8],
            [25, 1.4, 16],
          ],
          20
        ),
      b: () => {
        live(10)
        return P.hp
      },
      c: () => {
        live(10)
        return P.hp
      },
    },
  },
  city: {
    size: [1600, 720],
    hour: 17.7,
    pick: 'b',
    begin: async () => {
      hush()
    },
    shots: {
      a: () => look({ x: -1600, y: 38, z: 1050 }, { x: -1550, y: 38, z: 1038 }, { fov: 50, n: 20 }),
      b: () => look({ x: -1640, y: 32, z: 1080 }, { x: -1590, y: 33, z: 1066 }, { fov: 50, n: 20 }),
    },
  },
  // One of the ways a run opens, as it is dealt: nobody is put anywhere.
  opening: {
    size: [1600, 900],
    seed: 12,
    hour: 17 + 2 / 3,
    pick: 'b',
    begin: () => {},
    shots: {
      a: () => {
        live(50)
      },
      b: () => {
        live(180)
      },
    },
  },
  // The district map as a new game shows it.
  map: {
    size: [1600, 1062],
    view: [1280, 800],
    seed: 19,
    hour: 17 + 2 / 3,
    panel: 'm',
    pick: 'a',
    shots: {},
  },
  grackle: {
    size: [1600, 900],
    hour: 17.4,
    pick: 'a',
    begin: async () => {
      window.bird = s.vehicles.find((v) => v.air)
      Object.assign(P, { x: bird.x - 6, z: bird.z, y: bird.y, roof: 'sky' })
      hush()
      window.pilot = (await join(['mate2'], ['Rifle']))[0]
      // Off the roof and over downtown, with somebody else in the seat.
      window.aloft = async (x, z, up, yaw, ahead, right, over, fov) => {
        Object.assign(bird, { x, z, y: sim.ground(x, z) + up, yaw, driver: pilot.id, hp: 100 })
        Object.assign(bird.air, { landed: false, vx: 0, vy: 0, vz: 0, ax: 0, az: 0, base: yaw })
        Object.assign(pilot, { x, z, y: bird.y, yaw, vehicle: bird.id, roof: '' })
        Object.assign(P, off(bird, -20, 0, yaw), { roof: '' })
        window.others = { [pilot.id]: { yaw, pitch: 0, forward: 0.5 } }
        live(50)
        const eye = off(bird, ahead, right, bird.yaw),
          to = off(bird, 0, 0, bird.yaw)
        await look({ ...eye, y: bird.y + over }, { ...to, y: bird.y + 0.9 }, { fov, n: 14 })
        return [bird.x, bird.y, bird.z, bird.air.landed]
      }
    },
    shots: {
      a: () => aloft(-560, 700, 150, 2.6, 4.4, -3.6, 1.7, 56),
      b: () => aloft(-250, 640, 70, 0.345, -5, 3.4, 2.4, 60),
    },
  },
}

// ---- Taking them ----
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.gltf': 'model/gltf+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
}
const server = createServer(async (q, r) => {
  try {
    const u = new URL(q.url, 'http://x').pathname,
      f = join(dist, u === '/' ? 'index.html' : decodeURIComponent(u)),
      d = await readFile(f)
    r.setHeader('content-type', types[extname(f)] || 'application/octet-stream')
    r.end(d)
  } catch {
    r.statusCode = 404
    r.end()
  }
}).listen(0, '127.0.0.1')
await new Promise((r) => server.once('listening', r))
const site = `http://127.0.0.1:${server.address().port}/`
const launch = (card) =>
  chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: card
      ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist']
      : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
const browser = await launch(process.env.ATX_GPU)
const T0 = Date.now(),
  say = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a)
await mkdir(join(out, 'tries'), { recursive: true })

// The cover wears the title of the main menu, in the fonts of the build, on a
// dark side of its own, and a button. All of README.md's first picture is a link.
async function fonts() {
  const all = await readdir(join(dist, 'assets')),
    font = async (start) =>
      'data:font/woff2;base64,' +
      (
        await readFile(
          join(
            dist,
            'assets',
            all.find((f) => f.startsWith(start) && f.endsWith('.woff2'))
          )
        )
      ).toString('base64')
  return { Anton: await font('anton-latin-400'), Barlow: await font('barlow-condensed-latin-700') }
}
async function lettering(fonts) {
  for (const [name, src] of Object.entries(fonts))
    document.fonts.add(await new FontFace(name, `url(${src})`).load())
  const layer = (draw) => {
    const c = Object.assign(document.createElement('canvas'), { width: 1600, height: 580 })
    draw(c.getContext('2d'))
    return c
  }
  // Worn print: specks and scratches taken out of what is there.
  const wear = (g, x, y, w, h, specks, scratches) => {
    let n = 5
    const next = () => (n = (n * 16807) % 2147483647) / 2147483647
    g.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < specks; i++) {
      g.globalAlpha = 0.45 + 0.5 * next()
      g.beginPath()
      g.ellipse(
        x + w * next(),
        y + h * next(),
        0.4 + 1.5 * next() ** 3,
        0.4 + 1.1 * next() ** 3,
        3 * next(),
        0,
        7
      )
      g.fill()
    }
    for (let i = 0; i < scratches; i++) {
      g.globalAlpha = 0.35 + 0.4 * next()
      g.fillRect(x + w * next(), y + h * next(), 12 + 50 * next(), 0.8)
    }
    g.globalAlpha = 1
    g.globalCompositeOperation = 'source-over'
  }
  window.letter = (g) => {
    const dark = g.createLinearGradient(0, 0, 900, 0)
    for (const [at, a] of [
      [0, 0.94],
      [0.42, 0.88],
      [0.66, 0.6],
      [0.85, 0.2],
      [1, 0],
    ])
      dark.addColorStop(at, `rgba(7, 9, 13, ${a})`)
    g.fillStyle = dark
    g.fillRect(0, 0, 900, 580)
    g.textBaseline = 'alphabetic'
    // The name.
    g.drawImage(
      layer((g) => {
        g.font = '236px Anton'
        g.letterSpacing = '-5px'
        g.fillStyle = '#f2edde'
        g.fillText('HORDES', 84, 304)
        wear(g, 78, 92, 660, 226, 6600, 70)
      }),
      0,
      0
    )
    const stamp = (g) => {
      g.translate(682, 284)
      g.rotate((-8 * Math.PI) / 180)
      g.scale(1.12, 1.12)
    }
    g.save()
    stamp(g)
    g.fillStyle = '#180d08'
    g.fillRect(-76, -53, 152, 106)
    g.restore()
    g.drawImage(
      layer((g) => {
        stamp(g)
        g.strokeStyle = g.fillStyle = '#ff5420'
        g.lineWidth = 6
        g.strokeRect(-70, -47, 140, 94)
        g.font = '82px Anton'
        g.letterSpacing = '2px'
        g.textAlign = 'center'
        g.fillText('ATX', 1, 36)
        wear(g, -80, -56, 160, 112, 420, 14)
      }),
      0,
      0
    )
    // The button, large enough to be read on a phone.
    g.fillStyle = '#ff622a'
    g.beginPath()
    for (const [x, y] of [
      [84, 382],
      [698, 382],
      [698, 486],
      [676, 508],
      [84, 508],
    ])
      g.lineTo(x, y)
    g.fill()
    g.fillStyle = '#120f0a'
    g.beginPath()
    for (const [x, y] of [
      [122, 419],
      [168, 445],
      [122, 471],
    ])
      g.lineTo(x, y)
    g.fill()
    g.font = '700 70px Barlow'
    g.letterSpacing = '2px'
    g.fillText('PLAY IN BROWSER', 196, 470)
    g.letterSpacing = '0px'
  }
}

// The darkroom: brought to size, a touch of brightness where a scene asks for
// it, and as good a JPG as fits into 350 KB.
const darkroom = await browser.newPage({ viewport: { width: 1688, height: 960 } })
async function develop(png, { size, bright = 1, cover, most = 350e3 }) {
  if (cover && !darkroom.lettered) await darkroom.evaluate(lettering, await fonts())
  if (cover) darkroom.lettered = true
  const data = await darkroom.evaluate(
    async ([src, w, h, bright, most, cover]) => {
      const img = new Image()
      img.src = src
      await img.decode()
      const c = Object.assign(document.createElement('canvas'), { width: w, height: h }),
        g = c.getContext('2d')
      g.imageSmoothingQuality = 'high'
      if (bright !== 1) g.filter = `brightness(${bright})`
      g.drawImage(img, 0, 0, w, h)
      g.filter = 'none'
      if (cover) letter(g)
      for (let q = 0.88; ; q -= 0.02) {
        const d = c.toDataURL('image/jpeg', q)
        if ((d.length * 3) / 4 < most || q < 0.6) return d
      }
    },
    ['data:image/png;base64,' + png.toString('base64'), ...size, bright, most, !!cover]
  )
  return Buffer.from(data.split(',')[1], 'base64')
}

async function open(scene) {
  const [width, height] = scene.view ?? scene.size,
    phone = !!scene.touch
  // Panels without a graphics card: some of those tile them twice.
  const page = await (scene.panel ? await launch() : browser).newPage({
    viewport: { width, height },
    deviceScaleFactor: scene.film ? 1 : 2,
    ...(phone ? { isMobile: true, hasTouch: true } : {}),
  })
  page.on('pageerror', (e) => say('ERROR', e.message.slice(0, 300)))
  await page.addInitScript(() => {
    localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false, taught: true }))
    let frozen = false
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (frozen ? 1 : raf(f))
    window.freeze = () => (frozen = true)
    // Flames, smoke and splinters fall the same way every time.
    window.dice = (n) =>
      (Math.random = () => {
        n = (n + 0x6d2b79f5) | 0
        let a = Math.imul(n ^ (n >>> 15), 1 | n)
        a = (a + Math.imul(a ^ (a >>> 7), 61 | a)) ^ a
        return ((a ^ (a >>> 14)) >>> 0) / 4294967296
      })
  })
  await page.goto(
    `${site}?debug=1&quality=${phone || scene.panel ? 'Low' : quality}${scene.seed ? '&seed=' + scene.seed : ''}`,
    { waitUntil: 'domcontentloaded', timeout: 120000 }
  )
  await page.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
  if (scene.panel) {
    await page.evaluate(async (hour) => {
      atx.play()
      await atx.game.ready
      atx.sim.state.hours = hour
    }, scene.hour)
    await page.waitForTimeout(6000)
    await page.keyboard.press(scene.panel)
    await page.waitForTimeout(4000)
    return page
  }
  await page.evaluate(tools, {
    hour: scene.hour,
    sky: scene.sky,
    gun: scene.gun,
    ammo: scene.ammo,
    reserve: scene.reserve,
    touch: phone,
  })
  return page
}

for (const name of only ? only.split(',') : Object.keys(scenes)) {
  const scene = scenes[name]
  if (!scene) throw Error('No picture ' + name)
  let page
  try {
    page = await open(scene)
    if (scene.panel) {
      const jpg = await develop(await page.locator('#panel').screenshot({ type: 'png' }), scene)
      await writeFile(join(out, name + '.jpg'), jpg)
      say(name, Math.round(jpg.length / 1000) + ' KB')
      await page.context().browser().close()
      continue
    }
    say(name, JSON.stringify((await page.evaluate(scene.begin)) ?? null))
    if (scene.film) {
      const dir = join(out, name)
      await mkdir(dir, { recursive: true })
      for (let i = 0; i < scene.frames; i++) {
        const said = await page.evaluate(() => film())
        await writeFile(
          join(dir, String(i).padStart(3, '0') + '.png'),
          await page.screenshot({ type: 'png' })
        )
        if (i % 6 === 0) say(name, i, JSON.stringify(said))
      }
      await gif(out)
    }
    for (const [label, shot] of Object.entries(scene.shots)) {
      const said = await page.evaluate(shot),
        chosen = label === scene.pick
      if (!chosen && !tries) continue
      const jpg = await develop(await page.screenshot({ type: 'png' }), scene)
      await writeFile(join(out, 'tries', `${name}-${label}.jpg`), jpg)
      if (chosen) await writeFile(join(out, name + '.jpg'), jpg)
      say(name, label, Math.round(jpg.length / 1000) + ' KB', JSON.stringify(said ?? null))
      if (chosen && !tries) break
    }
  } catch (e) {
    say('FAILED', name, e.message.slice(0, 500))
    process.exitCode = 1
  }
  await page?.close()
}
await browser.close()
server.close()
