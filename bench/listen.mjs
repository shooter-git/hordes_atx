// The sound of a played stretch, rendered offline with the songs and the wind in
// it, and a log of every clip with where it came from. Needs no graphics:
//   node bench/listen.mjs <out> [--seconds=60] [--hour=22] [--role=runner]
//     [--bot=play|walk|idle|look] [--at=x,z] [--yaw=0] [--seed=n] [--src=folder]
//     [--setup=js] [--each=js] [--solo=wind|songs] [--only=step,breath]
//     [--without=step,breath] [--bare] [--dry]
// `--only` leaves nothing but these calls of the infected (src/throng.ts) and
// `--without` leaves them out, to measure how far they stand out of the rest.
// `--bare` is the game without its music files or its wind.
// `--src` takes another copy of the source, to hear the same stretch before a
// change: the player's choices have random numbers of their own. `--dry` keeps
// only the log, quick enough for ten minutes of play. The player is a bot with
// human limits: it sees what is in view, reacts late, turns slowly and misses.
import { chromium } from '@playwright/test'
import { build } from 'esbuild'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { measure } from './measure.mjs'
const [out, ...flags] = process.argv.slice(2)
const o = Object.fromEntries(flags.map((f) => f.replace(/^--/, '').split(/=(.*)/s)).map(([k, v]) => [k, v ?? true]))
// The player's own breath and heart, where the source has them.
const body = existsSync((o.src ?? '.') + '/src/pulse.ts')
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd() + '/' + (o.src ?? '.'),
    loader: 'ts',
    contents: `
import {Sound} from './src/audio.ts'
import {createSim} from './src/sim.ts'
import {soundscape} from './src/ambience.ts'
${body ? "import {nerves} from './src/nerves.ts'" : 'const nerves=undefined'}
Object.assign(window,{Sound,createSim,soundscape,nerves})`,
  },
  define: { 'import.meta.env': '{}' },
  platform: 'browser',
  bundle: true,
  write: false,
  format: 'iife',
})
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--disable-gpu'] })
const world = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const files = {}
for (const d of ['public/sfx/', 'public/music/'])
  for (const f of readdirSync(d)) if (/webm|json/.test(f)) files[f] = readFileSync(d + f).toString('base64')
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('ERR', e.message))
page.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 200)))
await page.route('http://atx.test/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>x</title>' }))
await page.goto('http://atx.test/')
await page.addScriptTag({ content: outputFiles[0].text })
const { parts, ...log } = await page.evaluate(
  async ({ world, files, o }) => {
    const seconds = +(o.seconds ?? 60)
    const dice = (seed) => () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    const luck = dice(+(o.seed ?? 87931))
    Math.random = dice(5381)
    window.T = 0
    window.fetch = async (url) => {
      const f = files[String(url).split('/').pop().split('?')[0]]
      return f ? new Response(Uint8Array.from(atob(f), (c) => c.charCodeAt(0))) : new Response(null, { status: 404 })
    }
    // A stand-in for the media elements that carry the wind and the lake.
    const blobs = new Map()
    URL.createObjectURL = (b) => {
      const u = 'blob:x' + blobs.size
      blobs.set(u, b)
      return u
    }
    URL.revokeObjectURL = () => {}
    let ctx
    // Nothing sounds until the whole stretch is laid out: what is let go of along
    // the way must stay connected, or it would never have been heard.
    AudioNode.prototype.disconnect = () => {}
    window.Audio = class {
      paused = true
      readyState = 0
      duration = NaN
      t0 = 0
      canPlayType() { return 'probably' }
      removeAttribute() {}
      load() {}
      get currentTime() { return this.buffer && !this.paused ? (T - this.t0) % this.duration : 0 }
      set src(u) {
        this.u = u
        void blobs.get(u)?.arrayBuffer().then((a) => ctx.decodeAudioData(a)).then((d) => {
          this.buffer = d
          this.duration = d.duration
          if (!this.paused) this.go()
        })
      }
      get src() { return this.u }
      go() {
        const n = ctx.createBufferSource()
        n.buffer = this.buffer
        n.loop = true
        n.connect(this.out)
        n.start(T)
        this.node = n
        this.t0 = T
        this.readyState = 4
      }
      async play() {
        if (!this.paused) return
        this.paused = false
        if (this.buffer) this.go()
      }
      pause() {
        this.paused = true
        try { this.node?.stop(T) } catch { /* not begun */ }
      }
    }
    window.AudioContext = class extends OfflineAudioContext {
      constructor() { super(2, seconds * 48000, 48000) }
      get currentTime() { return T }
      get state() { return 'running' }
      createMediaElementSource(el) { return (el.out = this.createGain()) }
    }
    if (o.bare) delete window.AudioContext.prototype.createMediaElementSource
    const sim = await createSim(world, ['me'], o.role ?? 'runner'), s = sim.state, P = s.players.me
    s.hours = +(o.hour ?? 22)
    if (o.at) {
      const [x, z] = o.at.split(',').map(Number)
      Object.assign(P, sim.free(x, z), { inside: '', roof: '', vehicle: '' })
    }
    if (o.yaw) P.yaw = +o.yaw
    let n = 0
    const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), W = (a) => Math.atan2(Math.sin(a), Math.cos(a))
    Object.assign(window, { sim, s, P, D, W })
    if (o.setup) (0, eval)(o.setup)
    const each = o.each ? (0, eval)('(' + o.each + ')') : undefined
    sim.stale = true
    const snd = (window.snd = new Sound())
    snd.start()
    ctx = snd.context
    await snd.loaded
    snd.scene('play')
    const prop = Object.getOwnPropertyDescriptor(AudioParam.prototype, 'value')
    for (const f of ['positionX', 'positionY', 'positionZ', 'forwardX', 'forwardY', 'forwardZ']) {
      const a = ctx.listener[f]
      Object.defineProperty(a, 'value', { get: () => prop.get.call(a), set: (v) => a.setValueAtTime(v, T) })
    }
    if (o.solo) {
      const off = (g) => {
        g.gain.cancelScheduledValues(0)
        g.gain.value = 0
        for (const f of ['setTargetAtTime', 'setValueAtTime', 'linearRampToValueAtTime']) g.gain[f] = () => g.gain
      }
      if (o.solo === 'wind') off(snd.songs)
      if (o.solo === 'songs') off(snd.effects)
    }
    const only = o.only?.split(','), without = o.without?.split(',')
    if (only) {
      snd.songs.gain.value = 0
      snd.songs.gain.setTargetAtTime = () => {}
      snd.ambient = snd.skies = snd.hold = () => {}
    }
    const clips = []
    let from, why
    const say = snd.say?.bind(snd)
    if (say)
      snd.say = (a, b, call, t) => {
        why = call.what
        say(a, b, call, t)
        why = undefined
      }
    const speaker = snd.speaker.bind(snd)
    snd.speaker = (e, ...r) => {
      from = { x: e.x, z: e.z, id: e.id }
      return speaker(e, ...r)
    }
    const event = snd.event.bind(snd)
    snd.event = (...a) => {
      from = undefined
      return event(...a)
    }
    const play = snd.play.bind(snd)
    snd.play = (key, out, t, v = 1, rate = 1, ...r) => {
      const ok = play(key, out, t, (only && !only.includes(why)) || without?.includes(why) ? 0 : v, rate, ...r)
      const d = from ? D(from, P) : 0
      clips.push({ t: +t.toFixed(2), key, v: +v.toFixed(2), rate: +rate.toFixed(2), ok: !!ok, id: from?.id, d: +d.toFixed(1), off: from && d > 0.3 ? Math.round((W(Math.atan2(from.x - P.x, P.z - from.z) - P.yaw) * 180) / Math.PI) : 0, why })
      return ok
    }
    // ---- The bot -------------------------------------------------------------
    const eye = () => ({ x: P.x, y: P.y + 1.62, z: P.z })
    const mid = (m) => ({ x: m.x, y: m.y + (m.kind === 'crawler' ? 0.4 : 1.25), z: m.z })
    let seen = new Map(), target, path = [], stuck = 0, last = { x: P.x, z: P.z }, aimOff = [0, 0], goalId = ''
    function route(to) {
      const step = 2, R = (v) => Math.round(v / step), key = (a, b) => a * 65536 + b
      const open = [[0, R(P.x), R(P.z), undefined, 0]], done = new Set()
      let best, bd = Infinity
      while (open.length && done.size < 6000) {
        let k = 0
        for (let i = 1; i < open.length; i++) if (open[i][0] < open[k][0]) k = i
        const n = open.splice(k, 1)[0], id = key(n[1], n[2])
        if (done.has(id)) continue
        done.add(id)
        const d = Math.hypot(n[1] * step - to.x, n[2] * step - to.z)
        if (d < bd) { bd = d; best = n }
        if (d < 3) break
        for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          const x = n[1] + i, z = n[2] + j
          if (done.has(key(x, z)) || sim.blocked(x * step, z * step, 0.75) || sim.wet?.(x * step, z * step)) continue
          const c = n[4] + Math.hypot(i, j) * step
          open.push([c + 1.5 * Math.hypot(x * step - to.x, z * step - to.z), x, z, n, c])
        }
      }
      const list = []
      for (let n = best; n?.[3]; n = n[3]) list.push({ x: n[1] * step, z: n[2] * step })
      return list
    }
    const bot = () => {
      // What can be seen now, and for how long it has been.
      if (n % 6 === 0) {
        const was = seen
        seen = new Map()
        for (const m of sim.active) {
          if (m.hp <= 0 || m.inside !== P.inside) continue
          const d = D(m, P)
          if (d > 45) continue
          const off = Math.abs(W(Math.atan2(m.x - P.x, P.z - m.z) - P.yaw))
          if ((off < 0.75 || d < 2.2) && sim.visible(eye(), mid(m))) seen.set(m, was.get(m) ?? n)
        }
        const ripe = [...seen].filter(([, t]) => n - t > 20).map(([m]) => m)
        const next = ripe.sort((a, b) => D(a, P) - (a.kind === 'runner' ? 6 : 0) - D(b, P) + (b.kind === 'runner' ? 6 : 0))[0]
        if (next !== target) { target = next; aimOff = [(luck() - 0.5) * 0.09, (luck() - 0.5) * 0.07] }
      }
      if (target && (target.hp <= 0 || target.inside !== P.inside)) target = undefined
      const c = { yaw: P.yaw, pitch: P.pitch }, gun = P.gear[P.slot]
      const close = target ? D(target, P) : Infinity
      // Hurt from behind: turn round.
      if (!target && P.hurt > 3.7) c.yaw = P.yaw + 0.09
      if (target) {
        const q = mid(target), e = eye(), yaw = Math.atan2(q.x - e.x, e.z - q.z) + aimOff[0], pitch = Math.atan2(q.y - e.y, D(q, e)) + aimOff[1]
        const dy = W(yaw - P.yaw), dp = pitch - P.pitch, rate = 0.075
        c.yaw = P.yaw + Math.max(-rate, Math.min(rate, dy * 0.22))
        c.pitch = P.pitch + Math.max(-rate, Math.min(rate, dp * 0.22))
        aimOff[0] *= 0.97; aimOff[1] *= 0.97
        const melee = !gun.reserve && !gun.ammo ? true : /bat|Machete|Crowbar|axe|Shovel|Sledge/.test(gun.name)
        const range = melee ? 2.2 : gun.name === 'Shotgun' ? 17 : 38
        if (Math.abs(dy) < (0.04 + 0.35 / Math.max(1, close)) && close < range && !P.reload && !P.cooldown) { c.fire = true; if (n % 3) c.fire = false }
        // Backs off from what is near, goes on toward what is not.
        if (close < 4.5 && !melee) c.forward = -1
        else if (close > range * 0.7) c.forward = 1
        if (P.hp < 40 && close < 8) { c.forward = -1; c.sprint = true }
      }
      if (gun.ammo === 0 && !P.reload) c[gun.reserve ? 'reload' : 'cycle'] = gun.reserve ? true : 1
      if (!target || close > 20) {
        // On to the nearest of them in the open, as the map would send you.
        if (n % 180 === 0 || !path.length) {
          let near, nd = Infinity
          for (const m of s.zombies) if (m.hp > 0 && !m.inside && !m.roof && m.kind !== 'drowned') { const d = D(m, P); if (d < nd && d > 1) { nd = d; near = m } }
          if (near && near.id !== goalId || !path.length) { goalId = near?.id; path = near ? route(near) : [] }
        }
        const node = path.at(-1)
        if (node) {
          if (D(node, P) < 1.2) path.pop()
          const yaw = Math.atan2(node.x - P.x, P.z - node.z), dy = W(yaw - P.yaw)
          if (!target) { c.yaw = P.yaw + Math.max(-0.05, Math.min(0.05, dy * 0.12)); c.pitch = P.pitch + (-0.04 - P.pitch) * 0.05 }
          if (Math.abs(dy) < 0.8) { c.forward = 1; c.sprint = !target }
        }
        if (n % 60 === 0) {
          if (D(last, P) < 0.6) { stuck++; path = []; c.jump = true } else stuck = 0
          last = { x: P.x, z: P.z }
        }
        if (stuck > 1) c.right = n % 240 < 120 ? 1 : -1
      }
      return c
    }
    const nap = () => new Promise((r) => {
      const m = new MessageChannel()
      m.port1.onmessage = r
      m.port2.postMessage(0)
    })
    const track = [], near = new Map()
    let pending = []
    for (let i = 0; i < seconds * 60; i++) {
      T = i / 60
      n = i
      const mode = o.bot ?? 'play'
      const cmd = mode === 'idle' || mode === 'look' ? { yaw: P.yaw, pitch: P.pitch } : bot()
      if (mode === 'walk') {
        delete cmd.fire
        delete cmd.sprint
      }
      each?.(i, cmd)
      pending.push(...sim.step({ me: cmd }))
      if (!o.mortal && P.hp < 60) P.hp = 100
      if (i % 2) {
        window.nerves?.update(sim, P, pending, 1 / 30)
        snd.update(sim, P, pending)
        pending = []
      }
      if (i % 4 === 0) await nap()
      // Songs and the wind unpack in real time: give them about what they would get.
      if (i % 6 === 0) await new Promise((r) => setTimeout(r, i < 240 ? 60 : o.dry ? 2 : 12))
      if (i % 6 === 0)
        for (const m of sim.active)
          if (m.hp > 0 && m.inside === P.inside) {
            const d = D(m, P)
            if (d > 45) continue
            let a = near.get(m.id)
            if (!a) near.set(m.id, (a = { kind: m.kind, track: [] }))
            a.track.push([+T.toFixed(1), +d.toFixed(1), Math.round((W(Math.atan2(m.x - P.x, P.z - m.z) - P.yaw) * 180) / Math.PI), +(m.speed ?? 0).toFixed(1), m.alert > 0 ? 1 : 0])
          }
      if (i % 30 === 0) {
        const reach = P.vehicle ? 89 : P.speed > 5 ? 48 : 31
        const q = sim.active.filter((m) => m.hp > 0 && m.inside === P.inside), hunts = q.filter((m) => m.alert > 0 || D(m, P) < reach * (m.meal ? 0.5 : 1))
        const mix = soundscape(sim, P), voice = snd.soundtrack?.voices?.at(-1)
        track.push({
          t: T, at: [Math.round(P.x), Math.round(P.z)], kills: P.kills, hour: +s.hours.toFixed(2), wind: +mix.wind.toFixed(3),
          near: [5, 10, 25, 31, 53, 110].map((r) => q.filter((m) => D(m, P) < r).length),
          hunts: [12, 25, 40].map((r) => hunts.filter((m) => D(m, P) < r).length),
          song: voice && (voice.fadeAt === undefined || voice.fadeAt > T) ? voice.piece : '', level: snd.soundtrack?.level, cue: snd.director.cue, voices: snd.voices.length,
        })
      }
    }
    if (o.dry) return { track, clips, near: [...near], parts: [] }
    const wave = await ctx.startRendering(), a = new Float32Array(wave.length * 2)
    for (let c = 0; c < 2; c++) {
      const d = wave.getChannelData(c)
      for (let i = 0; i < d.length; i++) a[2 * i + c] = d[i]
    }
    const b = new Uint8Array(a.buffer), parts = []
    for (let i = 0; i < b.length; i += 24576) parts.push(btoa(String.fromCharCode(...b.subarray(i, i + 24576))))
    return { track, clips, near: [...near], parts }
  },
  { world, files, o }
)
await browser.close()
writeFileSync(out + '.json', JSON.stringify({ ...log, options: o }))
if (parts.length) {
  const data = Buffer.concat(parts.map((x) => Buffer.from(x, 'base64')))
  const { lufs, peak } = measure(data, +(o.seconds ?? 60), out + '.flac')
  console.log(out, lufs, 'LUFS', peak, 'dBTP')
}
const L = log.track
console.log(out, 'kills', L.at(-1).kills, 'songs', [...new Set(L.map((x) => x.song))].join(' '), 'clips', log.clips.length, 'dropped', log.clips.filter((c) => !c.ok).length)
