// What a play session costs a phone in memory, by owner, over time:
//   node bench/phone-memory.mjs <dist> [seconds=300] [--webkit] [--formats=etc|astc|none] [--query=music=0] [--mates=3] [--json=file]
// Counts every graphics buffer, texture and render target the page allocates,
// the script heap, array buffers, WebAssembly memory and decoded audio, while a
// touch player walks, fights and then crosses the city at driving speed.
// --formats leaves the page only those compressed texture formats, as a phone would.
// --mates puts that many other players beside them.
// This is not iOS: it measures what the game asks for, not what Safari adds.
// ATX_GPU=1 draws on a real graphics card.
import { chromium, webkit } from 'playwright'
import { createServer } from 'node:http'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { pathToFileURL } from 'node:url'

export function instrument(formats) {
  const live = new Map() // id -> { kind, label, bytes }
  const ids = new WeakMap(),
    contexts = new WeakMap()
  let next = 1
  const totals = { buffers: 0, textures: 0, targets: 0, canvas: 0 }
  const peak = { gpu: 0, audio: 0, compiled: 0 }
  const gpuNow = () => totals.buffers + totals.textures + totals.targets + totals.canvas
  function set(resource, kind, bytes, label) {
    if (!resource) return
    let id = ids.get(resource)
    if (!id) ids.set(resource, (id = next++))
    const old = live.get(id)
    if (old) totals[old.kind] -= old.bytes
    if (bytes) live.set(id, { kind, bytes, label })
    else live.delete(id)
    totals[kind] += bytes
    peak.gpu = Math.max(peak.gpu, gpuNow())
  }
  const blocks = (w, h, bytes) => Math.ceil(w / 4) * Math.ceil(h / 4) * bytes
  function size(f, w, h) {
    if ([0x83f0, 0x83f1, 0x8c4c, 0x8c4d, 0x9274, 0x9275, 0x9276, 0x9277, 0x8d64].includes(f)) return blocks(w, h, 8)
    if ([0x83f2, 0x83f3, 0x8c4e, 0x8c4f, 0x8e8c, 0x8e8d, 0x9278, 0x9279, 0x93b0, 0x93d0].includes(f)) return blocks(w, h, 16)
    const bpp = { 33321: 1, 33323: 2, 33325: 2, 33326: 4, 33327: 4, 32849: 4, 35905: 4, 32856: 4, 35907: 4, 34842: 8, 34836: 16, 33189: 2, 33190: 4, 35056: 4, 36012: 4, 6402: 4, 34041: 4, 6408: 4, 6407: 4, 6403: 1, 35898: 4 }[f]
    return w * h * (bpp ?? 4)
  }
  const name = (f) =>
    ({ 0x83f0: 'BC1', 0x83f1: 'BC1', 0x8c4c: 'BC1', 0x83f3: 'BC3', 0x8c4f: 'BC3', 0x8e8c: 'BC7', 0x8e8d: 'BC7', 0x93b0: 'ASTC', 0x93d0: 'ASTC', 0x9274: 'ETC2', 0x9275: 'ETC2', 0x9278: 'ETC2a', 0x9279: 'ETC2a', 0x8d64: 'ETC1', 33321: 'R8', 32856: 'RGBA8', 35907: 'SRGBA8', 34842: 'RGBA16F', 34836: 'RGBA32F' })[f] ?? 'x' + f.toString(16)
  const gl = WebGL2RenderingContext.prototype
  const state = (c) => {
    let s = contexts.get(c)
    if (!s) contexts.set(c, (s = { unit: 0, textures: {} }))
    return s
  }
  function hook(method, record) {
    const orig = gl[method]
    gl[method] = function (...args) {
      const result = orig.apply(this, args)
      record(state(this), ...args)
      return result
    }
  }
  hook('bindBuffer', (c, t, r) => (c[t] = r))
  hook('bindVertexArray', (c) => (c[0x8893] = null))
  hook('bufferData', (c, t, b, _u, offset = 0, length = 0) => {
    const bytes = typeof b === 'number' ? b : length ? length * b.BYTES_PER_ELEMENT : (b?.byteLength ?? 0) - offset * (b?.BYTES_PER_ELEMENT || 1)
    set(c[t] ?? undefined, 'buffers', bytes, t === 0x8893 ? 'index' : 'vertex')
  })
  hook('activeTexture', (c, unit) => (c.unit = unit - 0x84c0))
  hook('bindTexture', (c, t, r) => ((c.textures[c.unit] ??= {})[t] = r))
  const bound = (c, t) => c.textures[c.unit]?.[t >= 0x8515 && t <= 0x851a ? 0x8513 : t]
  function storage(c, t, n, f, w, h, depth = 1) {
    let bytes = 0
    for (let i = 0; i < n; i++)
      bytes += size(f, Math.max(1, w >> i), Math.max(1, h >> i)) * (t === 0x806f ? Math.max(1, depth >> i) : depth)
    set(bound(c, t), 'textures', bytes * (t === 0x8513 ? 6 : 1), `${w}x${h}${depth > 1 ? 'x' + depth : ''} ${name(f)}`)
  }
  hook('texStorage2D', storage)
  hook('texStorage3D', storage)
  hook('texImage2D', (c, t, level, f, ...rest) => {
    if (level) return
    const [w, h] = rest.length >= 5 ? rest : [rest[2]?.width ?? 0, rest[2]?.height ?? 0]
    set(bound(c, t), 'textures', size(f, w, h) * (t === 0x0de1 ? 1 : 6), `${w}x${h} image ${name(f)}`)
  })
  hook('generateMipmap', () => {})
  hook('bindRenderbuffer', (c, t, r) => (c[t] = r))
  hook('renderbufferStorage', (c, t, f, w, h) => set(c[t], 'targets', size(f, w, h), `${w}x${h}`))
  hook('renderbufferStorageMultisample', (c, t, n, f, w, h) =>
    set(c[t], 'targets', size(f, w, h) * Math.max(n, 1), `${w}x${h} x${n}`)
  )
  for (const m of ['deleteBuffer', 'deleteTexture', 'deleteRenderbuffer'])
    hook(m, (_, r) => {
      const old = r && live.get(ids.get(r))
      if (old) set(r, old.kind, 0)
    })
  // The canvas itself: front, back and depth, with its samples.
  const make = HTMLCanvasElement.prototype.getContext
  let world
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const c = make.call(this, type, ...rest)
    if (c && type === 'webgl2' && this.id === 'world') world = c
    return c
  }
  function canvas() {
    if (!world) return
    const { width: w, height: h } = world.canvas,
      samples = world.getContextAttributes()?.antialias ? 4 : 1
    set(world, 'canvas', w * h * 4 * (2 + samples * 2), `canvas ${w}x${h} x${samples}`)
  }
  if (formats) {
    const allowed = { etc: ['etc'], astc: ['astc', 'etc'], none: [] }[formats]
    const compressed = /compressed_texture_(\w+)/i
    const ok = (n) => !compressed.test(n) || allowed.some((a) => n.toLowerCase().includes('texture_' + a))
    for (const proto of [WebGL2RenderingContext.prototype, globalThis.WebGLRenderingContext?.prototype]) {
      if (!proto) continue
      const get = proto.getExtension,
        list = proto.getSupportedExtensions
      proto.getExtension = function (n) {
        return ok(n) ? get.call(this, n) : null
      }
      proto.getSupportedExtensions = function () {
        return list.call(this).filter(ok)
      }
    }
  }

  // Decoded audio, for as long as anything can still reach it. A channel the
  // page has asked for is an array like any other from then on, and counted
  // there: it was counted twice here once, and after it had been freed.
  const audio = new Map()
  let clips = 0
  const taken = new WeakMap() // buffer -> { id, channels }
  const gone = new FinalizationRegistry((id) => audio.delete(id))
  const track = (b) => {
    const id = ++clips
    audio.set(id, { bytes: b.length * b.numberOfChannels * 4, seconds: b.duration })
    gone.register(b, id)
    taken.set(b, { id, channels: new Map() })
    peak.audio = Math.max(peak.audio, audioNow())
    return b
  }
  const audioNow = () => [...audio.values()].reduce((a, b) => a + b.bytes, 0)
  const channel = AudioBuffer.prototype.getChannelData
  AudioBuffer.prototype.getChannelData = function (n) {
    const data = channel.call(this, n),
      own = taken.get(this)
    if (own && !own.channels.has(n)) {
      own.channels.set(n, new WeakRef(data))
      const clip = audio.get(own.id)
      clip.bytes -= data.byteLength
      clip.taken = own.channels
    }
    return data
  }
  // Where the arrays can't be counted (WebKit), the channels are, until freed.
  const takenNow = () => [...audio.values()].flatMap((a) => [...(a.taken?.values() ?? [])]).reduce((a, r) => a + (r.deref()?.byteLength ?? 0), 0)
  const decode = BaseAudioContext.prototype.decodeAudioData
  BaseAudioContext.prototype.decodeAudioData = function (...args) {
    return decode.apply(this, args).then(track)
  }
  const create = BaseAudioContext.prototype.createBuffer
  BaseAudioContext.prototype.createBuffer = function (...args) {
    return track(create.apply(this, args))
  }

  // Canvases that something still holds, but the game's own: a drawn one keeps
  // its pixels until it's collected or given no size.
  const drawings = []
  const element = Document.prototype.createElement
  Document.prototype.createElement = function (...args) {
    const e = element.apply(this, args)
    if (e instanceof HTMLCanvasElement) drawings.push(new WeakRef(e))
    return e
  }
  const drawn = () => drawings.reduce((a, r) => a + (((c) => (c && c.width * c.height > 1 ? c.width * c.height * 4 : 0))(r.deref())), 0)

  // WebAssembly memories of the page (the physics).
  const wasm = new Set()
  const keep = (r) => {
    for (const e of Object.values((r.instance ?? r).exports)) if (e instanceof WebAssembly.Memory) wasm.add(e)
    return r
  }
  for (const m of ['instantiate', 'instantiateStreaming']) {
    const orig = WebAssembly[m]
    if (orig) WebAssembly[m] = (...args) => orig.apply(WebAssembly, args).then(keep)
  }

  window.memoryProbe = {
    peak,
    read(arrays = true) {
      canvas()
      const by = {}
      for (const { kind, label, bytes } of live.values()) {
        const row = (by[kind + ' ' + label] ??= { bytes: 0, count: 0 })
        row.bytes += bytes
        row.count++
      }
      return {
        gpu: { ...totals },
        audio: audioNow() + (arrays ? 0 : takenNow()),
        songs: [...audio.values()].filter((a) => a.seconds > 20.8).map((a) => [Math.round(a.seconds), Math.round(a.bytes / 1e6)]),
        drawn: drawn(),
        wasm: [...wasm].reduce((a, m) => a + m.buffer.byteLength, 0),
        peakGpu: peak.gpu,
        peakAudio: peak.audio,
        owners: Object.entries(by)
          .map(([k, v]) => [k, v.count, v.bytes])
          .sort((a, b) => b[2] - a[2])
          .slice(0, 40),
      }
    },
  }
}

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.webm': 'audio/webm', '.mp3': 'audio/mpeg' }
export function serve(dist) {
  const server = createServer(async (q, r) => {
    try {
      const path = new URL(q.url, 'http://x').pathname
      const file = join(dist, path === '/' ? 'index.html' : decodeURIComponent(path))
      const data = await readFile(file)
      r.setHeader('content-type', types[extname(file)] || 'application/octet-stream')
      const range = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range ?? '')
      if (range) {
        const from = +range[1],
          to = range[2] ? +range[2] : data.length - 1
        r.writeHead(206, { 'content-range': `bytes ${from}-${to}/${data.length}`, 'accept-ranges': 'bytes' })
        return r.end(data.subarray(from, to + 1))
      }
      r.end(data)
    } catch {
      if (process.env.ATX_TRACE) console.error('404', q.url)
      r.statusCode = 404
      r.end()
    }
  })
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)))
}

// Resident memory of the browser's own page and graphics processes, and their highest.
async function processes(root) {
  const out = {}
  const parents = new Map(),
    info = new Map()
  for (const pid of (await readdir('/proc')).filter((n) => /^\d+$/.test(n))) {
    const status = await readFile(`/proc/${pid}/status`, 'utf8').catch(() => '')
    const cmd = await readFile(`/proc/${pid}/cmdline`, 'utf8').catch(() => '')
    const get = (k) => Number(new RegExp(k + ':\\s+(\\d+)').exec(status)?.[1] ?? 0)
    parents.set(+pid, get('PPid'))
    info.set(+pid, { cmd, rss: get('VmRSS') * 1024, high: get('VmHWM') * 1024 })
  }
  const mine = (pid) => {
    for (let p = pid; p > 1; p = parents.get(p) ?? 0) if (p === root) return true
    return false
  }
  for (const [pid, { cmd, rss, high }] of info) {
    if (!mine(pid)) continue
    const kind = /--type=renderer|WebProcess/.test(cmd) ? 'page' : /--type=gpu-process|WPEGPU|GPUProcess/.test(cmd) ? 'graphics' : ''
    if (!kind) continue
    out[kind] = Math.max(out[kind] ?? 0, rss)
    out[kind + 'Peak'] = Math.max(out[kind + 'Peak'] ?? 0, high)
  }
  return out
}

export async function session({ dist, seconds = 300, engine = chromium, formats = '', query = '', mates = 0, log = () => {} }) {
  const server = await serve(dist)
  const isChromium = engine === chromium
  const own = await engine.launchServer({
    executablePath: (isChromium ? process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH : process.env.ATX_WEBKIT) || undefined,
    args: isChromium
      ? [
          '--autoplay-policy=no-user-gesture-required',
          '--enable-precise-memory-info',
          ...(process.env.ATX_GPU ? ['--use-angle=vulkan', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']),
        ]
      : [],
  })
  const browser = await engine.connect(own.wsEndpoint())
  const errors = []
  try {
    const context = await browser.newContext({
      viewport: { width: 852, height: 393 },
      deviceScaleFactor: 3,
      hasTouch: true,
      isMobile: true,
      serviceWorkers: 'block',
    })
    const page = await context.newPage()
    page.setDefaultTimeout(180000)
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
    page.on('crash', () => errors.push('PAGE CRASHED'))
    await page.addInitScript(instrument, formats)
    const cdp = isChromium ? await context.newCDPSession(page) : undefined
    const peaks = {}
    let peak = 0,
      peakAt = '',
      stage = 'load',
      busy = false
    const usage = async () => {
      const probe = await page.evaluate((arrays) => window.memoryProbe.read(arrays), isChromium)
      const h = cdp ? await cdp.send('Runtime.getHeapUsage') : undefined
      const gpu = Object.values(probe.gpu).reduce((a, b) => a + b, 0)
      const js = h?.usedSize ?? 0,
        arrays = h?.backingStorageSize ?? 0
      const total = gpu + js + arrays + probe.audio + probe.wasm
      return { ...probe, gpuTotal: gpu, js, arrays, total }
    }
    const watch = setInterval(async () => {
      if (busy) return
      busy = true
      try {
        const u = await usage()
        const at = `gpu ${mb(u.gpuTotal)} js ${mb(u.js)} arrays ${mb(u.arrays)} audio ${mb(u.audio)}`
        if (u.total > (peaks[stage]?.[0] ?? 0)) peaks[stage] = [u.total, at]
        if (u.total > peak) {
          peak = u.total
          peakAt = stage + ': ' + at
        }
      } catch {
        /* between pages */
      }
      busy = false
    }, 250)
    const rows = []
    const sample = async (name) => {
      // Collect first, so only what is held is counted; the peak watcher sees the rest.
      if (cdp) await cdp.send('HeapProfiler.collectGarbage')
      await page.waitForTimeout(300)
      const row = { name, ...(await usage()), process: await processes(own.process().pid) }
      rows.push(row)
      log(line(row))
      return row
    }
    await page.goto(`http://127.0.0.1:${server.address().port}/?debug=1&${query}`, { waitUntil: 'domcontentloaded' })
    await page.locator('#play').tap()
    await page.waitForFunction(() => window.atx && !document.querySelector('#hud').hidden && atx.stats().frames > 3)
    stage = 'start'
    await sample('first frames')
    log('started at ' + (await page.evaluate(() => Math.round(performance.now()))) + ' ms')
    await page.evaluate((mates) => {
      // A player who does not die, moved along the city's own sector points.
      const start = performance.now()
      let last = start,
        leg = 0
      const player = () => atx.sim.state.players[atx.local]
      const walk = 6,
        drive = 16
      window.tour = { speed: 0, metres: 0 }
      setInterval(() => {
        const now = performance.now(),
          dt = Math.min(0.5, (now - last) / 1000),
          p = player()
        last = now
        p.hp = 100
        for (let i = 0; i < mates; i++) {
          const id = 'mate' + [12, 1, 2, 7, 0, 10][i % 6],
            m = (atx.sim.state.players[id] ??= { ...structuredClone(p), id })
          Object.assign(m, { x: p.x + Math.sin(p.yaw + i - 1) * 4, z: p.z - Math.cos(p.yaw + i - 1) * 4, y: p.y, hp: 100, yaw: p.yaw + 3, inside: '', vehicle: '' })
        }
        const s = atx.sim.state.sectors
        if (!window.tour.speed || !s.length) return
        const to = s[(leg * 7) % s.length],
          d = Math.hypot(to.x - p.x, to.z - p.z)
        if (d < 12) return void leg++
        const step = Math.min(d, dt * (window.tour.speed === 1 ? walk : drive))
        p.x += ((to.x - p.x) / d) * step
        p.z += ((to.z - p.z) / d) * step
        p.y = atx.sim.support?.(p.x, p.z, 400).y ?? atx.sim.ground(p.x, p.z)
        p.yaw = Math.atan2(to.x - p.x, -(to.z - p.z))
        p.inside = ''
        window.tour.metres += step
      }, 50)
    }, mates)
    const began = Date.now()
    const until = async (s) => {
      while (Date.now() - began < Math.min(s, seconds) * 1000) await page.waitForTimeout(500)
    }
    // A stand-up fight where the run begins, then on foot, then at driving speed.
    stage = 'fight'
    await until(30)
    await sample('30 s')
    if (seconds > 30) {
      stage = 'walk'
      await page.evaluate(() => (window.tour.speed = 1))
      await until(120)
      await sample('2 min')
    }
    if (seconds > 120) {
      stage = 'drive'
      await page.evaluate(() => (window.tour.speed = 2))
      await until(300)
      await sample('5 min')
    }
    clearInterval(watch)
    const extra = await page.evaluate(() => {
      const gl = document.querySelector('#world').getContext('webgl2')
      const info = gl.getExtension('WEBGL_debug_renderer_info')
      return {
        renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '',
        compressed: gl.getSupportedExtensions().filter((n) => /compressed/.test(n)),
        frames: atx.stats().frames,
        metres: Math.round(window.tour.metres),
        sizes: [gl.canvas.width, gl.canvas.height],
      }
    })
    return { rows, peak, peakAt, peaks, errors, ...extra }
  } catch (e) {
    errors.push(String(e).slice(0, 300))
    return { rows: [], peak: 0, peakAt: '', errors }
  } finally {
    await browser.close().catch(() => {})
    await own.close().catch(() => {})
    server.close()
  }
}

const mb = (n) => Math.round((n ?? 0) / 1e6)
function line(r) {
  return `${r.name.padEnd(13)} total ${mb(r.total)}  gpu ${mb(r.gpuTotal)} (tex ${mb(r.gpu.textures)} buf ${mb(r.gpu.buffers)} rt ${mb(r.gpu.targets)} canvas ${mb(r.gpu.canvas)})  js ${mb(r.js)}  arrays ${mb(r.arrays)}  wasm ${mb(r.wasm)}  audio ${mb(r.audio)} songs ${JSON.stringify(r.songs)}  (beside it, canvases ${mb(r.drawn ?? 0)})  rss page ${mb(r.process.page)}/${mb(r.process.pagePeak)} gfx ${mb(r.process.graphics)}/${mb(r.process.graphicsPeak)}`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const flags = process.argv.slice(2).filter((a) => a.startsWith('--')),
    [dist, seconds] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
  const flag = (n) => flags.find((f) => f.startsWith('--' + n))?.split('=').slice(1).join('=')
  const result = await session({
    dist,
    seconds: Number(seconds ?? 300),
    engine: flags.includes('--webkit') ? webkit : chromium,
    formats: flag('formats') ?? '',
    query: flag('query') ?? '',
    mates: Number(flag('mates') ?? 0),
    log: console.log,
  })
  const { rows, peaks, ...rest } = result
  for (const [stage, [total, at]] of Object.entries(peaks ?? {})) console.log(`peak ${stage.padEnd(6)} ${mb(total)} MB (${at})`)
  console.log(`PEAK ${mb(result.peak)} MB (${result.peakAt})`)
  if (flags.includes('--owners')) for (const [k, n, b] of rows.at(-1)?.owners ?? []) console.log(`  ${mb(b)} MB  x${n}  ${k}`)
  console.log(JSON.stringify(rest))
  if (flag('json')) await writeFile(flag('json'), JSON.stringify(result, null, 1))
}
