// ATX_BUILD_DIR=dist node bench/phone.mjs   (or ATX_BASE_URL=http://127.0.0.1:4173/)
// Real-time touch workload. Chromium mobile emulation does not measure phone RAM or native GPU speed.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { preview } from 'vite'

function instrument() {
  // Count explicitly allocated buffer, immutable texture and renderbuffer storage.
  // Excludes shaders, default framebuffer, mutable images, driver padding and copies.
  const gpu = { buffers: 0, textures: 0, targets: 0, peak: 0, assumedFormats: [] }
  const sizes = new WeakMap(),
    contexts = new WeakMap()
  function allocate(resource, kind, bytes) {
    if (!resource) return
    gpu[kind] += bytes - (sizes.get(resource) || 0)
    sizes.set(resource, bytes)
    gpu.peak = Math.max(gpu.peak, gpu.buffers + gpu.textures + gpu.targets)
  }
  const gl = WebGL2RenderingContext.prototype
  function hook(method, record) {
    const orig = gl[method]
    gl[method] = function (...args) {
      const result = orig.apply(this, args)
      if (!contexts.has(this)) contexts.set(this, { textures: [], unit: 0 })
      record(contexts.get(this), ...args)
      return result
    }
  }
  function size(format, w, h) {
    if ([0x83f0, 0x83f1, 0x8c4c, 0x8c4d, 0x9274, 0x9275].includes(format))
      return Math.ceil(w / 4) * Math.ceil(h / 4) * 8
    if ([0x83f2, 0x83f3, 0x8c4e, 0x8c4f, 0x8e8c, 0x8e8d, 0x9278, 0x9279, 0x93b0, 0x93d0].includes(format))
      return Math.ceil(w / 4) * Math.ceil(h / 4) * 16
    const bpp = {
      33321: 1,
      33323: 2,
      33326: 4,
      33327: 4,
      32849: 3,
      32856: 4,
      35907: 4,
      34842: 8,
      34836: 16,
      33189: 2,
      33190: 4,
      35056: 4,
    }[format]
    if (!bpp && !gpu.assumedFormats.includes(format)) gpu.assumedFormats.push(format)
    return w * h * (bpp ?? 4)
  }
  hook('bindBuffer', (c, t, r) => (c[t] = r))
  hook('bufferData', (c, t, b, _usage, offset = 0, length = 0) => {
    const bytes =
      typeof b === 'number'
        ? b
        : length
          ? length * b.BYTES_PER_ELEMENT
          : b?.byteLength - offset * (b?.BYTES_PER_ELEMENT || 1)
    allocate(c[t], 'buffers', bytes || 0)
  })
  hook('activeTexture', (c, unit) => (c.unit = unit - 0x84c0))
  hook('bindTexture', (c, t, r) => ((c.textures[c.unit] ??= {})[t] = r))
  function storage(c, t, n, f, w, h, depth = 1) {
    let bytes = 0
    for (let i = 0; i < n; i++) {
      bytes +=
        size(f, Math.max(1, w >> i), Math.max(1, h >> i)) *
        (t === 0x806f ? Math.max(1, depth >> i) : depth)
    }
    allocate(c.textures[c.unit]?.[t], 'textures', bytes * (t === 0x8513 ? 6 : 1))
  }
  hook('texStorage2D', storage)
  hook('texStorage3D', storage)
  hook('bindRenderbuffer', (c, t, r) => (c[t] = r))
  hook('renderbufferStorage', (c, t, f, w, h) => allocate(c[t], 'targets', size(f, w, h)))
  hook('renderbufferStorageMultisample', (c, t, n, f, w, h) =>
    allocate(c[t], 'targets', size(f, w, h) * Math.max(n, 1))
  )
  hook('deleteBuffer', (_, r) => allocate(r, 'buffers', 0))
  hook('deleteTexture', (_, r) => allocate(r, 'textures', 0))
  hook('deleteRenderbuffer', (_, r) => allocate(r, 'targets', 0))

  // Record only game draws. Do not alter timestamps or simulation time.
  const frames = []
  const player = () => atx.sim.state.players[atx.local]
  window.phone = { frames, player }
  for (const type of ['pointerdown', 'pointermove'])
    document.addEventListener(
      type,
      (e) => {
        if (e.pointerType !== 'touch' || type !== phone.expect) return
        phone.expect = null
        phone.input = performance.now()
        phone.start = phone.frames.length
      },
      true
    )
  document.addEventListener(
    'click',
    (e) => {
      if (e.target.closest('#play')) window.phone.tap = performance.now()
    },
    true
  )
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (fn) =>
    raf((t) => {
      fn(t)
      if (!window.atx) return
      const stats = atx.stats()
      if (
        !stats.frames ||
        stats.frames === frames.at(-1)?.frames ||
        document.querySelector('#hud').hidden
      )
        return
      // Restore health between draws so long performance runs survive the live horde.
      player().hp = 100
      const { x, y, z, yaw } = player()
      const canvas = document.querySelector('#world')
      frames.push({
        ...stats,
        x,
        y,
        z,
        yaw,
        t: performance.now(),
        w: canvas.width,
        h: canvas.height,
        gpu: { ...gpu, assumedFormats: [...gpu.assumedFormats] },
      })
    })
}

const round = (n) => Math.round(n * 100) / 100
function timings(rows) {
  const times = rows
    .slice(1)
    .map((r, i) => r.t - rows[i].t)
    .sort((a, b) => a - b)
  const mean = times.reduce((a, b) => a + b, 0) / times.length
  const percentile = (q) => round(times[Math.ceil(times.length * q) - 1])
  const last = rows.at(-1)
  return {
    frames: times.length,
    meanMs: round(mean),
    p50Ms: percentile(0.5),
    p95Ms: percentile(0.95),
    worstMs: percentile(1),
    fps: round(1000 / mean),
    resolution: [last.w, last.h],
    calls: last.calls,
    triangles: last.triangles,
  }
}

let stage = 'startup'
async function run() {
  const host = '127.0.0.1',
    port = 4299
  const { ATX_BASE_URL, ATX_BUILD_DIR, ATX_NATIVE, ATX_CPU_RATE, PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } =
    process.env
  const url = new URL(ATX_BASE_URL || 'http://' + host + ':' + port + '/')
  if (
    !['localhost', host, '[::1]'].includes(url.hostname) ||
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw Error('Loopback required')
  url.search = '?debug=1&quality=Low'
  const rate = Number(ATX_CPU_RATE || 1),
    software = ATX_NATIVE !== '1'
  const viewport = { width: 844, height: 390 },
    deviceScaleFactor = 2
  let server, browser, timer, pending
  try {
    if (!ATX_BASE_URL)
      server = await preview({
        configFile: false,
        base: './',
        logLevel: 'silent',
        build: { outDir: ATX_BUILD_DIR || 'dist' },
        preview: { host, port, strictPort: true },
      })
    browser = await chromium.launch({
      executablePath:
        PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
        (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')
          ? '/usr/bin/chromium'
          : undefined),
      args: software ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : [],
    })
    const page = await browser.newPage({
      viewport,
      deviceScaleFactor,
      isMobile: true,
      hasTouch: true,
      serviceWorkers: 'block',
    })
    page.setDefaultTimeout(120000)
    const cdp = await page.context().newCDPSession(page)
    const errors = { console: 0, exceptions: 0, failed: 0, http: 0, blocked: 0, crash: 0 }
    page.on('console', (m) => {
      if (m.type() === 'error') errors.console++
    })
    page.on('pageerror', () => errors.exceptions++)
    page.on('requestfailed', () => errors.failed++)
    page.on('response', (r) => {
      if (r.status() >= 400) errors.http++
    })
    page.on('crash', () => errors.crash++)
    await page.route(/^https?:/, (route) => {
      if (new URL(route.request().url()).origin === url.origin) return route.continue()
      errors.blocked++
      return route.abort()
    })
    await cdp.send('Network.enable')
    if (rate !== 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate })
    const requests = new Set()
    const bytes = { requests: 0, encoded: 0, decoded: 0 }
    cdp.on('Network.requestWillBeSent', (e) => {
      if (e.request.url.startsWith(url.origin + '/')) requests.add(e.requestId)
    })
    cdp.on('Network.dataReceived', (e) => {
      if (requests.has(e.requestId)) bytes.decoded += e.dataLength
    })
    cdp.on('Network.loadingFinished', (e) => {
      if (requests.delete(e.requestId)) {
        bytes.requests++
        bytes.encoded += e.encodedDataLength
      }
    })

    // Page isolate only. V8 backing storage includes ArrayBuffers and external strings.
    const samples = []
    async function sample() {
      const { usedSize: js, backingStorageSize: backing } = await cdp.send('Runtime.getHeapUsage')
      if (!Number.isFinite(backing)) throw Error('Missing backing storage')
      const values = { js, backing, total: js + backing }
      samples.push(values)
      return values
    }
    let badSample = false
    timer = setInterval(() => {
      if (!pending)
        pending = sample()
          .catch(() => (badSample = true))
          .finally(() => (pending = null))
    }, 150)
    await page.addInitScript(instrument)
    await page.goto(url.href, { waitUntil: 'domcontentloaded' })
    stage = 'tap'
    await page.locator('#play').tap()
    const waitFrames = (n) => page.waitForFunction((n) => phone.frames.length >= n, n)
    stage = 'first frame'
    if (process.env.ATX_TRACE) console.error(stage, errors)
    await waitFrames(1)
    const startupBytes = { ...bytes },
      startupHeap = await sample()
    const startup = await page.evaluate(() => {
      const first = phone.frames[0]
      const { x, y, z, yaw } = first
      phone.spawn = { x, y, z, yaw }
      return {
        paintMs: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
        domMs: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
        tapMs: phone.tap,
        firstDrawMs: first.t,
        playToDrawMs: first.t - phone.tap,
        resolution: [first.w, first.h],
        gpu: first.gpu,
      }
    })
    const phases = []
    const districts = await page.evaluate(() =>
      Object.fromEntries(atx.sim.state.sectors.map((s) => [s.id, s.name]))
    )
    const touch = (type, x, y) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: x === undefined ? [] : [{ x, y, id: 1 }],
      })
    const stop = () => touch('touchEnd')
    const box = await page.locator('#stick').boundingBox()
    const walk = () => touch('touchStart', box.x + box.width / 2, box.y + box.height * 0.15)
    async function record(name, n, input, kind) {
      stage = name
      if (process.env.ATX_TRACE) console.error(stage, errors)
      if (kind) {
        await page.evaluate((k) => {
          phone.expect = k === 'look' ? 'pointermove' : 'pointerdown'
          phone.start = null
        }, kind)
        await input()
      } else if (input) await input()
      else
        await page.evaluate(() => {
          phone.start = phone.frames.length
          phone.input = performance.now()
        })
      const [start, before] = await page.evaluate(() => [phone.start, phone.input])
      if (start === null) throw Error('Touch missed')
      await waitFrames(start + n)
      if (kind) await stop()
      const rows = await page.evaluate((start) => phone.frames.slice(start - 1), start)
      const first = rows[0],
        last = rows.at(-1)
      const moved = (r) => Math.hypot(r.x - first.x, r.z - first.z)
      const turned = (r) => Math.abs(Math.atan2(Math.sin(r.yaw - first.yaw), Math.cos(r.yaw - first.yaw)))
      const response = kind && rows.find((r) => (kind === 'look' ? turned(r) : moved(r)) > 0.01)
      if (kind && !response) throw Error('Touch had no effect')
      phases.push({
        name: districts[name] ?? name,
        ...timings(rows),
        firstMs: round(rows[1].t - before),
        touchToDrawMs: response ? round(response.t - before) : undefined,
        metres: round(moved(last)),
        yawRad: round(turned(last)),
        heap: await sample(),
        gpu: last.gpu,
      })
    }
    // Include adaptive resizing and the first shader stalls in warmup, not idle.
    await record('warmup', 10)
    await record('idle', 14)
    await record('walk', 14, walk, 'walk')
    await record(
      'look',
      10,
      async () => {
        await touch('touchStart', 450, 165)
        for (let i = 1; i <= 6; i++) await touch('touchMove', 450 + 18 * i, 165)
      },
      'look'
    )
    for (const sector of ['s0', 's5', 's11', 's15', 's17', 's20', 'return']) {
      await record(sector, 10, () =>
        page.evaluate((id) => {
          const a = id === 'return' ? phone.spawn : atx.sim.state.sectors.find((s) => s.id === id)
          const { x, y, z, yaw } = a
          if (![x, y, z, yaw].every(Number.isFinite)) throw Error('Invalid sector')
          Object.assign(phone.player(), { x, y, z, yaw, pitch: 0, vy: 0 })
          atx.bind(atx.local)
          phone.start = phone.frames.length
          phone.input = performance.now()
        }, sector)
      )
    }
    const finalSample = samples.length
    await record('steady', 14)
    stage = 'retained'
    clearInterval(timer)
    await pending
    if (badSample) throw Error('Sampling failure')
    // Report the simultaneous peak separately from maxima in each category.
    const peak = samples.reduce((a, b) => (a.total > b.total ? a : b))
    const peaks = {
      js: Math.max(...samples.map((s) => s.js)),
      backing: Math.max(...samples.map((s) => s.backing)),
    }
    const sampleCount = samples.length
    const tail = samples.slice(finalSample).sort((a, b) => a.total - b.total)
    const steady = tail[Math.floor(tail.length / 2)]
    await cdp.send('HeapProfiler.collectGarbage')
    const retained = await sample()
    console.log(
      JSON.stringify(
        {
          chromium: browser.version(),
          software,
          rate,
          viewport,
          deviceScaleFactor,
          quality: 'Low',
          startup: { ...startup, bytes: startupBytes, heap: startupHeap },
          phases,
          walkCostMs: round(phases[2].meanMs - phases[1].meanMs),
          sampleCount,
          peak,
          peaks,
          steady,
          retained,
          bytes,
          errors,
        },
        null,
        2
      )
    )
    if (Object.values(errors).some(Boolean)) process.exitCode = 1
  } finally {
    clearInterval(timer)
    await browser?.close()
    await server?.close()
  }
}
run().catch((error) => {
  console.error(stage, error.name)
  process.exitCode = 1
})
