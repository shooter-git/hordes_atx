// Run against a production build. ATX_ENGINE=webkit uses Playwright WebKit.
// Emulates an installed shell with a fixed layout 59 CSS pixels too short.
// The real screenshot and screen remain full-height throughout the fault.
import { chromium, webkit, devices } from 'playwright'
import { preview } from 'vite'
import { existsSync } from 'node:fs'
const safari = process.env.ATX_ENGINE === 'webkit'
const portrait = { w: 393, h: 852, insets: [59, 0, 34, 0] }
const landscape = { w: 852, h: 393, insets: [0, 59, 21, 59] }
const browserSize = { w: 393, h: 793, insets: [0, 0, 0, 0] }
const samples = [],
  errors = []
let stage = 'preview'

function setup(initial) {
  window.testLayout = initial
  // On iOS screen dimensions may stay in portrait coordinates.
  for (const [name, value] of Object.entries({ height: 852, width: 393 }))
    Object.defineProperty(screen, name, { configurable: true, value })
  if (initial.installed) {
    Object.defineProperty(navigator, 'standalone', { value: true })
    for (const [target, key] of [
      [window, 'innerHeight'],
      [visualViewport, 'height'],
    ]) {
      Object.defineProperty(target, key, {
        configurable: true,
        get: () => testLayout.h - testLayout.short,
      })
    }
    // Use a low-specificity, transformed containing block as a stand-in for
    // the short fixed layout. No game or HUD element is resized by the test.
    const prepare = () => {
      const style = document.createElement('style')
      style.textContent = ':where(body){transform:translateZ(0);height:var(--test-layout)}'
      document.head.append(style)
      Object.defineProperty(document.documentElement, 'clientHeight', {
        configurable: true,
        get: () => testLayout.h - testLayout.short,
      })
    }
    document.addEventListener('DOMContentLoaded', prepare, { once: true })
  }
  window.updateTestLayout = (next) => {
    window.testLayout = next
    const style = document.documentElement.style
    style.setProperty('--test-layout', next.h - next.short + 'px')
    // Desktop WebKit has no native device cutout API.
    if (next.override)
      ['top', 'right', 'bottom', 'left'].forEach((side, i) =>
        style.setProperty('--test-' + side, next.insets[i] + 'px')
      )
  }
  document.addEventListener('DOMContentLoaded', () => updateTestLayout(initial), { once: true })
}

function inspect(game) {
  const {
    w,
    h,
    insets: [top, right, bottom, left],
  } = testLayout
  const failures = []
  const rect = (s) => document.querySelector(s).getBoundingClientRect()
  const check = (ok, label) => {
    if (!ok) failures.push(label)
  }
  const same = (a, b) => Math.abs(a - b) <= 1
  for (const sel of game ? ['#world', '#hud'] : ['#home']) {
    const box = rect(sel)
    check(same(box.x, 0) && same(box.y, 0) && same(box.width, w) && same(box.height, h), sel + ' bounds')
  }
  if (game) {
    const canvas = document.querySelector('#world')
    check(Math.abs(canvas.width / canvas.height / (w / h) - 1) < 0.01, 'render aspect')
    const cross = rect('#cross')
    check(same(cross.x + cross.width / 2, w / 2) && same(cross.y + cross.height / 2, h / 2), 'HUD center')
    const pad = rect('#touch')
    check(
      same(pad.top, top) &&
        same(pad.bottom, h - bottom) &&
        same(pad.left, left) &&
        same(pad.right, w - right),
      'touch bounds'
    )
  }
  const selectors = game ? '#stick,#touch button,#health,#ammo,#top' : '#play,#sound,#version,#install'
  const targets = []
  for (const el of document.querySelectorAll(selectors)) {
    const b = el.getBoundingClientRect()
    const name = el.id || el.classList[0]
    if (!b.width || !b.height) continue
    check(
      b.top >= top - 1 && b.left >= left - 1 && b.bottom <= h - bottom + 1 && b.right <= w - right + 1,
      name + ' outside safe area'
    )
    if (el.matches('button,#stick')) {
      const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
      check(el.contains(hit), name + ' obscured')
      for (const [id, a] of targets) {
        if (
          Math.min(b.right, a.right) - Math.max(b.left, a.left) > 1 &&
          Math.min(b.bottom, a.bottom) - Math.max(b.top, a.top) > 1
        )
          failures.push(id + ' overlaps ' + name)
      }
      targets.push([name, b])
    }
  }
  check(targets.length >= (game ? 7 : 2), 'missing controls')
  const canvas = document.querySelector('#world')
  return {
    layout: innerHeight,
    extent: rect(game ? '#world' : '#home').bottom,
    buffer: game ? [canvas.width, canvas.height] : undefined,
    failures,
  }
}

async function pixels(data) {
  const image = new Image()
  image.src = 'data:image/png;base64,' + data
  await image.decode()
  const w = image.naturalWidth,
    h = image.naturalHeight
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.drawImage(image, 0, 0)
  // Omit the rounded corners. Check the bottom edge itself, independently
  // from DOM metrics and the nominal render target size.
  const rgb = ctx.getImageData(12, h - 10, w - 24, 10).data
  const shades = new Set()
  let light = 0,
    background = 0
  for (let i = 0; i < rgb.length; i += 4) {
    const color = rgb[i] * 65536 + rgb[i + 1] * 256 + rgb[i + 2]
    if (color === 0x080e0e) background++
    shades.add(color)
    light += 0.2126 * rgb[i] + 0.7152 * rgb[i + 1] + 0.0722 * rgb[i + 2]
  }
  return {
    pixels: [w, h],
    backgroundPct: Math.round((400 * background) / rgb.length),
    shades: shades.size,
    luma: Math.round((4 * light) / rgb.length),
  }
}

async function probe(browser, installed, root) {
  const make = (size, short = 0) => ({ ...size, short, installed, override: safari })
  const cases = installed ? [make(portrait, 59), make(landscape), make(portrait)] : [make(browserSize)]
  const first = cases[0]
  const page = await browser.newPage({
    userAgent: devices['iPhone 13'].userAgent,
    isMobile: true,
    hasTouch: true,
    viewport: { width: first.w, height: first.h },
    deviceScaleFactor: 2,
  })
  try {
    page.setDefaultTimeout(120000)
    page.on('pageerror', () => errors.push(stage + ' exception'))
    await page.route(/^https?:/, (route) =>
      route.request().url().startsWith(root) ? route.continue() : route.abort()
    )
    // Only replace WebKit's missing env() inputs. The app's constraints,
    // rule specificity and safe-area calculations are left intact.
    if (safari)
      await page.route('**/*.css', async (route) => {
        if (!route.request().url().startsWith(root)) return route.abort()
        const response = await route.fetch()
        const body = (await response.text()).replace(
          /env\(safe-area-inset-(top|bottom|left|right)(?:,\s*0(?:px)?)?\)/g,
          'var(--test-$1)'
        )
        await route.fulfill({ response, body })
      })
    await page.addInitScript(setup, first)
    const cdp = safari ? null : await page.context().newCDPSession(page)
    const cutout = async ({ insets: [top, right, bottom, left] }) =>
      cdp?.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, right, bottom, left } })
    stage = installed ? 'standalone' : 'browser'
    await cutout(first)
    await page.goto(root + '?debug=1&quality=Low', { waitUntil: 'domcontentloaded' })
    await page.locator('#play').waitFor()
    await page.evaluate(async () => {
      await document.fonts.ready
    })
    for (const game of [false, true]) {
      if (game) {
        await page.locator('#play').tap()
        await page.waitForFunction(() => window.atx?.stats().frames >= 8)
      }
      for (const size of cases) {
        stage = [
          installed ? 'app' : 'browser',
          game ? 'play' : 'title',
          size.short ? 'stale' : size.w,
        ].join('-')
        await page.evaluate((s) => updateTestLayout(s), size)
        await page.setViewportSize({ width: size.w, height: size.h })
        await cutout(size)
        await page.evaluate(async () => {
          dispatchEvent(new Event('resize'))
          visualViewport.dispatchEvent(new Event('resize'))
          await new Promise(requestAnimationFrame)
          await new Promise(requestAnimationFrame)
        })
        const metrics = await page.evaluate(inspect, game)
        const path = process.env.ATX_CAPTURE ? '.cache/' + stage + '.png' : undefined
        const shot = await page.screenshot({ scale: 'css', type: 'png', path })
        const edge = await page.evaluate(pixels, shot.toString('base64'))
        if (edge.pixels[0] !== size.w || edge.pixels[1] !== size.h)
          metrics.failures.push('screenshot dimensions')
        if (edge.backgroundPct > 80 || edge.shades < 3 || (game && edge.luma < 18))
          metrics.failures.push('flat or unlit bottom')
        samples.push({ stage, ...metrics, ...edge })
        if (process.env.ATX_TRACE) console.error(samples.at(-1))
      }
    }
    await page.locator('#touch .pause').tap()
    await page.locator('#resume').waitFor()
    await page.locator('#resume').tap()
    await page.locator('#touch .pause').waitFor()
  } finally {
    await page.close()
  }
}

let browser, server
try {
  const host = '127.0.0.1',
    port = 4296
  server = await preview({
    configFile: false,
    logLevel: 'silent',
    base: './',
    build: { outDir: process.env.ATX_BUILD_DIR || 'dist' },
    preview: { host, port, strictPort: true },
  })
  browser = safari
    ? await webkit.launch({ executablePath: process.env.PLAYWRIGHT_WEBKIT_EXECUTABLE_PATH })
    : await chromium.launch({
        executablePath:
          process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
          (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')
            ? '/usr/bin/chromium'
            : undefined),
        args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
      })
  for (const installed of [true, false])
    await probe(browser, installed, 'http://' + host + ':' + port + '/')
} catch (error) {
  errors.push(stage + ' ' + error.name)
} finally {
  await browser?.close()
  await server?.close()
}
console.log(JSON.stringify({ engine: safari ? 'webkit' : 'chromium', samples, errors }, null, 2))
if (errors.length || samples.some((sample) => sample.failures.length)) process.exitCode = 1
