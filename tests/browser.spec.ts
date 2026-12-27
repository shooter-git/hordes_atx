import { test as base, expect, type BrowserContext, type Page, type TestInfo } from '@playwright/test'
import { readFileSync, writeFileSync } from 'node:fs'
import type { Simulation } from '../src/sim'
import baseline from './baselines/swiftshader-low.json' with { type: 'json' }
import views from './views.json' with { type: 'json' }

declare const atx: {
  sim: Simulation
  local: string
  bind(id: string): void
  play(): void
  pause(): void
  view(x: number, y: number, z: number, yaw: number, pitch: number, hour: number, fov?: number): void
  skyline(): Promise<{visible:number; pending:number; wanted:number; failed:number; resident:number; triangles:number}>
  projection(): {fov:number; hands:boolean; scale:number}
  stats(): {calls: number, triangles: number, frames: number}
}

// Keep per-page error collection active through navigation, play and capture.
const test = base.extend({
  page: async ({page}, use) => {
    const problems: string[] = []
    page.on('pageerror', error => problems.push(error.message))
    page.on('console', message => {
      if (message.type() === 'error') problems.push(message.text())
    })
    await use(page)
    expect(problems).toEqual([])
  }
})

async function boot(page: Page, quality = 'Low', players = 1, profile = players === 2) {
  await page.goto('/?debug=1&quality=' + quality + '&players=' + players + (profile ? '&profile=1' : ''))
  await page.waitForFunction(() => typeof atx !== 'undefined' && atx.sim?.state.players.p1, undefined, {timeout: 60_000})
  await expect(page.locator('#play')).toBeVisible()
}

async function frames(page: Page, count: number) {
  await page.evaluate(async n => {
    for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame)
  }, count)
}

async function capture(page: Page, info: TestInfo, file: string) {
  await page.screenshot({path: info.outputPath(file)})
}

async function checkProfile(page: Page) {
  const [download] = await Promise.all([page.waitForEvent('download'),page.locator('#profile').click()])
  expect(download.suggestedFilename()).toBe('hordes-performance.json')
  const report = JSON.parse(readFileSync(await download.path(),'utf8'))
  expect(Object.keys(report).some(k => k.startsWith('Low '))).toBe(true)
}

// Isolate the final encounter. The long command-only city run lives in sweep.mjs.
async function finishEncounter(page: Page, mode: 'touch'|'pad'|'keyboard') {
  const kills = await page.evaluate(() => {
    const {sim, local} = atx
    const p = sim.state.players[local]
    sim.state.secondsPerHour = .04
    sim.state.infiltration = false
    sim.state.zombies = []
    const last = sim.spawn({x:p.x+Math.sin(p.yaw)*4, y:p.y, z:p.z-Math.cos(p.yaw)*4})
    // Facing the player: heads lean out over the feet, and it stands as it was put.
    Object.assign(last, {kind:'shambler', hp:1, climb:4, yaw:p.yaw+Math.PI})
    return p.kills
  })
  if (mode === 'touch') await page.locator('#touch .fire').tap()
  if (mode === 'pad') await page.evaluate(() => document.dispatchEvent(new Event('qa-fire')))
  if (mode === 'keyboard') await page.keyboard.press('f')
  await page.waitForFunction(() => atx.sim.state.won, undefined, {timeout: 30_000})
  await expect(page.locator('#panel h2')).toHaveText('Austin is clear')
  const final = await page.evaluate(() => {
    const s = atx.sim.state
    return {streak:s.streak, remaining:s.remaining, kills:s.players[atx.local].kills}
  })
  if (mode !== 'keyboard') await expect(page.locator('#profile')).toHaveCount(0)
  expect(final).toEqual({streak:24, remaining:0, kills:kills+1})
}

test('deploy, route input and HUD by ID, inspect map, save and restore', async ({page}, info) => {
  await boot(page, 'Low', 2)
  await capture(page, info, 'title.png')
  await page.locator('#menu #settings').click()
  await expect(page.locator('#quality option')).toHaveText(['Low', 'Medium', 'High', 'Ultra'])
  await expect(page.locator('#hour')).toHaveValue('2× · 30 min')
  const resolution=page.locator('#adaptive')
  await expect(resolution).toHaveValue('Adaptive')
  await resolution.selectOption({index:1})
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('atx-prefs')!).adaptive)).toBe(false)
  await resolution.selectOption({index:0})
  await page.locator('#hour').selectOption({index: 2})
  await page.locator('#back').click()
  await page.locator('#menu #controls').click()
  const forward = page.locator('[data-bind=forward]')
  await forward.click()
  await page.keyboard.press('i')
  await expect(forward).toHaveText('I')
  await page.locator('#back').click()
  await page.locator('#menu #roles').click()
  await page.locator('[data-role=clearer]').click()
  await page.locator('#play').click()
  const hud = page.locator('#hud')
  await expect(hud).toBeVisible()
  await expect(hud).toHaveAttribute('data-player', 'p1')
  await page.evaluate(() => atx.bind('p2'))
  await expect(hud).toHaveAttribute('data-player', 'p2')
  const before = await page.evaluate(() => atx.sim.state.players)
  expect(before.p2.role).toBe('clearer')
  expect(await page.evaluate(() => atx.sim.state.secondsPerHour)).toBe(30)
  await page.keyboard.down('i')
  await page.waitForFunction(z => Math.abs(atx.sim.state.players.p2.z - z) > .25, before.p2.z)
  await page.keyboard.up('i')
  await expect.poll(() => page.evaluate(() => atx.sim.state.players.p1.z)).toBeCloseTo(before.p1.z, 3)
  await capture(page, info, 'hud.png')
  await page.keyboard.press('m')
  await expect(page.locator('.atlas svg').first()).toBeVisible()
  await expect(page.locator('.atlas .list button')).toHaveCount(await page.evaluate(() => atx.sim.state.sectors.length))
  await capture(page, info, 'map.png')
  await expect(page.locator('#atlas .zone')).toHaveCount(22)
  const atlasWidth=()=>page.locator('#atlas').evaluate(el=>(el as SVGSVGElement).viewBox.baseVal.width)
  const originalWidth=await atlasWidth()
  await page.locator('#mapNear').click()
  expect(await atlasWidth()).toBe(originalWidth/2)
  await page.locator('.list button').last().focus()
  await expect(page.locator('[data-zone="21"]')).toHaveClass(/focused/)
  await expect(page.locator('#shown')).toContainText('22 / 22')
  await page.locator('#mapFar').click()
  expect(await atlasWidth()).toBe(originalWidth)
  await page.keyboard.press('m')
  await expect(page.locator('#overlay')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('#save')).toBeVisible()
  await checkProfile(page)
  const pausedAt = await page.evaluate(() => atx.sim.state.hours)
  await page.locator('#settings').click()
  await page.locator('#hour').selectOption({label: '2× · 30 min'})
  await page.locator('#back').click()
  expect(await page.evaluate(() => atx.sim.state.hours)).toBe(pausedAt)
  expect(await page.evaluate(() => atx.sim.state.secondsPerHour)).toBe(1800)
  await page.locator('#save').click()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('atx-save-1'))).toBeTruthy()
  const snapshot = await page.evaluate(() => {
    const original = Object.values(atx.sim.state.players).map(p => p.x)
    for (const p of Object.values(atx.sim.state.players)) p.x += 9
    return original
  })
  await page.locator('#load').click()
  await expect.poll(() => page.evaluate(() => Object.values(atx.sim.state.players).map(p => p.x))).toEqual(snapshot)
})

test.describe('touch', () => {
  test.use({viewport: {width: 844, height: 390}, hasTouch: true, isMobile: true})
  test('phone layout, two-thumb input, rotation and map navigation', async ({page}, info) => {
    await page.goto('/?debug=1')
    await page.locator('#play').tap()
    await expect(page.locator('#stick')).toBeVisible({timeout: 90_000})
    const session = await page.context().newCDPSession(page)
    const initial = await page.evaluate(() => {
      // Keep this layout test in play even on a slow software renderer.
      atx.sim.state.zombies = []
      atx.sim.state.infiltration = false
      const {players} = atx.sim.state
      return {yaw: players.p1.yaw, z: players.p1.z}
    })
    const stick = await page.locator('#stick').boundingBox()
    if (!stick) throw Error('Stick missing')
    const thumb = {x:stick.x + stick.width/2, y:stick.y + 15, id:1}
    await session.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[thumb]})
    await session.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[thumb,{x:445,y:190,id:2}]})
    await session.send('Input.dispatchTouchEvent', {type:'touchMove',touchPoints:[thumb,{x:505,y:185,id:2}]})
    await page.waitForFunction(({yaw,z}) => {
      const p = atx.sim.state.players.p1
      return Math.abs(p.yaw-yaw) > .1 && Math.abs(p.z-z) > .1
    },initial)
    await session.send('Input.dispatchTouchEvent', {type:'touchCancel',touchPoints:[]})
    await page.locator('#touch .map').tap()
    await expect(page.locator('.list button')).toHaveCount(22)
    await page.locator('.list button').first().tap()
    await expect(page.locator('#stick')).toBeVisible()
    for (const [width,height] of [[320,568],[390,844],[768,1024],[568,320],[740,360],[844,390]]) {
      await page.setViewportSize({width,height})
      await frames(page,2)
      const errors = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll<HTMLElement>('#touch button,#stick,#top,#health,#ammo,#heading')]
          .filter(el => el.offsetWidth)
        const bad:string[] = []
        for (const [i,a] of nodes.entries()) {
          const r=a.getBoundingClientRect()
          if (r.top<0 || r.left<0 || r.bottom>innerHeight+.1 || r.right>innerWidth+.1) bad.push(a.id||a.className)
          for (const b of nodes.slice(i+1)) {
            const v=b.getBoundingClientRect()
            if (r.top<v.bottom && r.bottom>v.top && r.left<v.right && r.right>v.left)
              bad.push([a.id||a.className,b.id||b.className].join(' / '))
          }
        }
        return bad
      })
      expect(errors, width + ' × ' + height).toEqual([])
      if (width===390) await capture(page, info, 'portrait.png')
    }
    await page.locator('#touch .pause').tap()
    await page.locator('#save').tap()
    await page.locator('#resume').tap()
    await expect(page.locator('#stick')).toBeVisible()
  })
  test('two taps turn a player around, and a driver has a horn', async ({page}, info) => {
    await boot(page)
    await page.locator('#play').tap()
    await expect(page.locator('#stick')).toBeVisible()
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchEnd', x = 0, y = 0) =>
      session.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y, id: 1}]})
    const yaw = await page.evaluate(() => {
      atx.sim.state.zombies = []
      atx.sim.state.infiltration = false
      return atx.sim.state.players.p1.yaw
    })
    // Both taps in one go: a slow renderer must not stretch the time between them.
    await Promise.all([touch('touchStart', 430, 150), touch('touchEnd'), touch('touchStart', 432, 152), touch('touchEnd')])
    await page.waitForFunction(was => Math.abs(Math.abs(atx.sim.state.players.p1.yaw - was) - Math.PI) < .01, yaw)
    await expect(page.locator('#touch .horn')).toBeHidden()
    await page.evaluate(() => {
      const {players, vehicles} = atx.sim.state, p = players.p1
      const car = vehicles.find(v => v.name === 'City bus')!
      Object.assign(car, {driver: 'p1', hp: 100, speed: 0})
      Object.assign(p, {vehicle: car.id, x: car.x, y: car.y, z: car.z, inside: '', roof: ''})
    })
    const horn = page.locator('#touch .horn')
    await expect(horn).toBeVisible()
    // The hint waits for the opening notice to have its four seconds, and a
    // frame is a tenth of one at most: without a graphics card that is long.
    const full = page.viewportSize()!
    await page.setViewportSize({width: 320, height: 240})
    await expect(page.locator('#notice')).toContainText('Hold Horn', {timeout: 90_000})
    await page.setViewportSize(full)
    await frames(page, 2)
    await capture(page, info, 'driving.png')
    const button = (await horn.boundingBox())!
    await touch('touchStart', button.x + button.width / 2, button.y + button.height / 2)
    const honked = () => page.evaluate(() => atx.sim.state.tick - (atx.sim.state.vehicles.find(v => v.name === 'City bus')!.honk ?? -999))
    await expect.poll(honked).toBeLessThan(2)
    await touch('touchEnd')
    await expect.poll(honked).toBeGreaterThan(5)
    // Fire is there for a kit it works, named after it, and gone without one.
    const fire = page.locator('#touch .fire')
    await expect(fire).toBeHidden()
    const fit = (kits: object, mode: string) => page.evaluate(([kits, mode]) => {
      Object.assign(atx.sim.state.vehicles.find(v => v.name === 'City bus')!, {kits, mode, water: 30, lights: false})
    }, [kits, mode] as const)
    const press = async () => {
      const b = (await fire.boundingBox())!
      await touch('touchStart', b.x + b.width / 2, b.y + b.height / 2)
    }
    await fit({lights: 1}, 'lights')
    await expect(fire).toHaveText('Lights')
    await press()
    await page.waitForFunction(() => atx.sim.state.vehicles.find(v => v.name === 'City bus')!.lights)
    await touch('touchEnd')
    await fit({lights: 1, hose: 1}, 'hose')
    await expect(fire).toHaveText('Spray')
    await press()
    await page.waitForFunction(() => atx.sim.state.vehicles.find(v => v.name === 'City bus')!.water! < 29.5)
    await touch('touchEnd')
    await expect(page.locator('#touch .use')).toBeVisible()
    await capture(page, info, 'driving-kit.png')
    for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [568, 320], [740, 360], [844, 390]]) {
      await page.setViewportSize({width, height})
      await frames(page, 2)
      const errors = await page.evaluate(() => {
        const nodes = [...document.querySelectorAll<HTMLElement>('#touch button,#stick,#top,#health,#ammo,#heading')]
          .filter(el => el.offsetWidth)
        const bad: string[] = []
        for (const [i, a] of nodes.entries()) {
          const r = a.getBoundingClientRect()
          if (r.top < 0 || r.left < 0 || r.bottom > innerHeight + .1 || r.right > innerWidth + .1) bad.push(a.id || a.className)
          for (const b of nodes.slice(i + 1)) {
            const v = b.getBoundingClientRect()
            if (r.top < v.bottom && r.bottom > v.top && r.left < v.right && r.right > v.left)
              bad.push([a.id || a.className, b.id || b.className].join(' / '))
          }
        }
        return bad
      })
      expect(errors, width + ' × ' + height).toEqual([])
      if (width === 390) await capture(page, info, 'driving-portrait.png')
    }
    await fit({}, '')
    await expect(fire).toBeHidden()
  })
  test('deploy on phone and walk with virtual stick', async ({page}, info) => {
    await boot(page)
    await page.locator('#play').tap()
    const stick = page.locator('#stick')
    await expect(stick).toBeVisible()
    await capture(page, info, 'phone.png')
    const box = await stick.boundingBox()
    if (!box) throw new Error('Missing virtual stick bounds')
    const session = await page.context().newCDPSession(page)
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    const z = await page.evaluate(() => atx.sim.state.players.p1.z)
    await session.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y}]})
    await session.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints: [{x, y: y - 40}]})
    await page.waitForFunction(z => Math.abs(atx.sim.state.players.p1.z - z) > .2, z)
    await session.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []})
    await frames(page, 2)
    await finishEncounter(page, 'touch')
  })
})

test('gamepad polling accepts movement outside deadzone', async ({page}) => {
  await page.addInitScript(() => {
    const pad = {connected: true, id: 'QA controller', index: 0, mapping: 'standard',
      buttons: Array.from({length: 18}, () => ({pressed: false, value: 0})), axes: [0, .03, 0, 0]}
    Object.defineProperty(navigator, 'getGamepads', {value: () => [pad]})
    document.addEventListener('qa-move', () => { pad.axes[1] = -1 })
    document.addEventListener('qa-fire', () => { pad.axes[1] = 0; pad.buttons[7].pressed = true })
  })
  await boot(page)
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible()
  const z = await page.evaluate(() => atx.sim.state.players.p1.z)
  await frames(page, 4)
  expect(await page.evaluate(() => atx.sim.state.players.p1.z)).toBeCloseTo(z, 3)
  await page.evaluate(() => document.dispatchEvent(new Event('qa-move')))
  await page.waitForFunction(z => Math.abs(atx.sim.state.players.p1.z - z) > .2, z)
  await finishEncounter(page, 'pad')
})

test('inverted controller look is chosen with the controller and lasts', async ({page}) => {
  await page.addInitScript(() => {
    const pad = {connected: true, id: 'QA controller', index: 0, mapping: 'standard',
      buttons: Array.from({length: 18}, () => ({pressed: false, value: 0})), axes: [0, 0, 0, 0]}
    Object.defineProperty(navigator, 'getGamepads', {value: () => [pad]})
    Object.assign(window, {pad})
  })
  await boot(page)
  const press = async (n: number) => {
    for (const down of [true, false]) {
      await page.evaluate(([n, down]) => {
        const {buttons} = (window as unknown as {pad: {buttons: {pressed: boolean; value: number}[]}}).pad
        Object.assign(buttons[n as number], {pressed: down, value: down ? 1 : 0})
      }, [n, down] as const)
      await frames(page, 3)
    }
  }
  const to = async (selector: string) => {
    const there = () => page.locator(selector).evaluate(e => e === document.activeElement)
    for (let i = 0; i < 20 && !(await there()); i++) await press(13)
    expect(await there()).toBe(true)
  }
  await to('#menu #settings')
  await press(0)
  await to('#invertPad')
  await press(15)
  await expect(page.locator('#invertPad')).toHaveValue('On')
  await expect(page.locator('#invertMouse')).toHaveValue('Off')
  // Kept for the next visit, and in force on it.
  await boot(page)
  await page.locator('#menu #play').click()
  await expect(page.locator('#hud')).toBeVisible()
  const pitch = await page.evaluate(() => atx.sim.state.players[atx.local].pitch)
  await page.evaluate(() => { (window as unknown as {pad: {axes: number[]}}).pad.axes[3] = 1 })
  await page.waitForFunction(was => atx.sim.state.players[atx.local].pitch > was + .1, pitch)
})

test('keyboard can complete the final encounter', async ({page}) => {
  await boot(page, 'Low', 1, true)
  await page.keyboard.press('Enter')
  await expect(page.locator('#hud')).toBeVisible()
  await frames(page, 2)
  await finishEncounter(page, 'keyboard')
  await checkProfile(page)
  await page.locator('#panel #play').click()
  // The HUD never left. The finished game stays until the new one is built.
  await page.waitForFunction(() => !atx.sim.state.won)
  await expect(page.locator('#panel h2')).toHaveCount(0)
  await expect(page.locator('#hud')).toBeVisible()
  await page.evaluate(() => { atx.sim.state.players[atx.local].hp = 0 })
  await expect(page.locator('#panel h2')).toHaveText('Overrun')
  await checkProfile(page)
  await expect(page.locator('#panel h2')).toHaveText('Overrun')
})

// How long this machine takes over one fixed picture that has nothing of the
// game in it, in milliseconds. The hosted runners come in two kinds, one about
// half as fast as the other.
async function pace(context: BrowserContext) {
  const page = await context.newPage()
  const ms = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 466
    canvas.height = 262
    const gl = canvas.getContext('webgl2')!
    const program = gl.createProgram()!
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, `#version 300 es
        void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`],
      [gl.FRAGMENT_SHADER, `#version 300 es
        precision highp float;
        out vec4 color;
        void main() {
          vec3 p = vec3(gl_FragCoord.xy * .01, 1.);
          for (int i = 0; i < 80; i++) p = fract(p.yzx * 1.7 + sin(p.zxy) * .5) + inversesqrt(p.xyz * p.xyz + 1.);
          color = vec4(p, 1.);
        }`]
    ] as const) {
      const shader = gl.createShader(kind)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('The pace picture did not compile')
    gl.useProgram(program)
    const times: number[] = []
    for (let i = 0; i < 40; i++) {
      const start = performance.now()
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      times.push(performance.now() - start)
    }
    return times.slice(8).sort((a, b) => a - b)[16]
  })
  await page.close()
  return ms
}

for (const quality of ['Low', 'Medium']) {
  test('frame timing at ' + quality, async ({page}, info) => {
    const cpuRate = Number(process.env.ATX_CPU_RATE ?? 1)
    if (cpuRate > 1) {
      const session = await page.context().newCDPSession(page)
      await session.send('Emulation.setCPUThrottlingRate', {rate: cpuRate})
    }
    const paceMs = await pace(page.context())
    // Match bench/traverse's six simulation ticks per browser frame.
    // Slow software renderers must not advance the horde to the result
    // screen mid-sample. performance.now() and the RAF cadence stay real.
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame.bind(window)
      let clock = 0, last = -1
      window.requestAnimationFrame = callback => raf(timestamp => {
        const hud = document.getElementById('hud')
        if (!hud || hud.hidden) {
          clock = 0
          return callback(timestamp)
        }
        if (timestamp !== last) {
          clock = clock ? clock + 100 : performance.now()
          last = timestamp
        }
        callback(clock)
      })
    })
    await boot(page, quality)
    await page.locator('#play').click()
    await expect(page.locator('#hud')).toBeVisible()
    await frames(page, 8)
    const result = await page.evaluate(async () => {
      const canvas = document.querySelector<HTMLCanvasElement>('#world')!
      const gl = canvas.getContext('webgl2')
      const debug = gl?.getExtension('WEBGL_debug_renderer_info')
      const renderer = debug && gl ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'unknown'
      if (!gl || gl.isContextLost()) throw Error('WebGL unavailable during frame timing')
      // RAF can get well ahead of the GPU during shader compilation. Wait
      // for the eight submitted warmup frames before timing steady play.
      // Read one pixel once, never inside the measured loop.
      const submitted = performance.now()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      const warmupDrainMs = performance.now() - submitted
      if (gl.isContextLost()) throw Error('Lost WebGL during warmup')
      const start = atx.stats().frames
      const initialTick = atx.sim.state.tick
      const deltas: number[] = [], calls: number[] = [], counts: number[] = []
      let last = performance.now()
      for (let i = 0; i < 45; i++) {
        await new Promise(requestAnimationFrame)
        const now = performance.now()
        deltas.push(now - last)
        calls.push(atx.stats().calls)
        counts.push(atx.stats().triangles)
        last = now
      }
      const sorted = deltas.slice().sort((a,b) => a-b)
      return {renderer, warmupDrainMs, dimensions: [canvas.width, canvas.height],
        draws: Math.max(...calls), triangles:Math.max(...counts), frameCount: atx.stats().frames - start,
        simulationTicks: atx.sim.state.tick - initialTick,
        p50: sorted[22], p90: sorted[40], fps: 1000 * deltas.length / deltas.reduce((a,b) => a+b),
        intervalsMs: deltas}
    })
    const report = {quality, cpuRate, paceMs, ...result}
    console.log(JSON.stringify(report))
    writeFileSync(info.outputPath('frames.json'), JSON.stringify(report, null, 2))
    expect(result.frameCount).toBe(45)
    expect(result.simulationTicks).toBe(270)
    expect(result.draws).toBeGreaterThan(0)
    if (quality === 'Medium') expect(result.draws).toBeLessThan(800)
    // Compare against the original Low software rasterizer trace. The median
    // guards sustained work. The slow tail keeps its stricter 450 ms cap on a
    // machine that draws the fixed picture in 12 ms; a slower one gets as much
    // longer, up to double.
    if (quality === 'Low' && cpuRate === 1) {
      expect(result.p50).toBeLessThan(baseline.p50 * 1.35)
      expect(result.p90).toBeLessThan(Math.min(450 * Math.min(2, Math.max(1, paceMs / 12)), baseline.p90 * 1.35))
    }
  })
}

async function reference(page: Page, info: TestInfo, i: number) {
  const view = views[i]
  await page.evaluate(v => {
    const x = (v.lon + 97.74) * 96200, z = (30.2747 - v.lat) * 110980
    atx.view(x, v.elevation || atx.sim.ground(x,z) + 1.7, z, v.yaw * Math.PI / 180, v.pitch * Math.PI / 180, v.hour, v.fov)
  }, view)
  const tiles=await page.evaluate(()=>atx.skyline())
  expect(tiles.failed).toBe(0)
  expect(tiles.pending).toBe(0)
  expect(tiles.visible).toBe(tiles.wanted)
  await frames(page, 5)
  const image = 'reference-' + i + '.png'
  await capture(page, info, image)
  return `<h2>${view.name}</h2><div><img alt="Game" src="${image}"><img alt="Reference" src="${view.image}"></div>
  <p>Game at left · <a href="${view.source}">${view.author}, ${view.year}</a> · <a href="${view.href}">${view.license}</a> · ${view.method}</p>`
}

test('fixed camera and optional full city review', async ({page}, info) => {
  test.setTimeout(900_000)
  const review = process.env.ATX_REVIEW === '1'
  await boot(page, review ? 'High' : 'Low')
  const parts = [`<!doctype html><meta charset="utf-8"><title>Austin comparisons</title>
    <style>body{background:#151515;color:#eee;font:16px system-ui}a{color:#ffb884}div{display:flex;gap:8px}img{width:49%;object-fit:contain}</style>
    <h1>Austin comparison sheet</h1><p>Reference years vary. Check camera alignment and construction dates before scoring.</p>`]
  for (const i of review ? views.keys() : [0]) parts.push(await reference(page, info, i))
  if (review) {
    const sectors = await page.evaluate(() => atx.sim.state.sectors)
    for (const s of sectors) {
      parts.push('<h2>' + s.name + '</h2><div>')
      for (const hour of [12, 22]) {
        await page.evaluate(({s, hour}) => atx.view(s.x, s.y+1.7, s.z, s.yaw, .06, hour), {s, hour})
        await page.evaluate(()=>atx.skyline())
        await frames(page, 5)
        const file = s.id + '-' + hour + '.png'
        await capture(page, info, file)
        parts.push('<img alt="' + hour + 'h" src="' + file + '">')
      }
      parts.push('</div>')
    }
  }
  writeFileSync(info.outputPath('index.html'), parts.join('\n'))
})

// This exercises the rendered projection as well as the HUD. A static
// overlay or a scaled canvas cannot pass the field-of-view check.
test('live zoom uses the selected local camera and restores the street view', async ({ page }, info) => {
  await boot(page, 'Low', 2, false)
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible()
  await page.evaluate(() => {
    // The camera sequence spans multiple screenshots. A player killed
    // while a software renderer drains its queue has no first-person view.
    atx.sim.state.zombies = []
    atx.sim.state.infiltration = false
    const p = atx.sim.state.players[atx.local]
    p.gear[0].name = 'Rifle'
    p.gear[1].name = 'Scoped rifle'
    p.slot = 0
  })
  const expectZoom = async (scale: number) => {
    await page.waitForFunction((x) => atx.projection().scale === x, scale)
    const row = await page.evaluate(() => atx.projection())
    expect(Math.tan((35 * Math.PI) / 180) / Math.tan((row.fov * Math.PI) / 360)).toBeCloseTo(scale, 5)
    // Iron sights stay in the hands; a scope's picture takes their place.
    expect(row.hands).toBe(scale < 5)
    const overlay = page.locator('#scope')
    if (scale === 1) {
      await expect(overlay).toBeHidden()
      await expect(page.locator('#cross')).toBeVisible()
      return
    }
    await expect(overlay).toBeVisible()
    await expect(page.locator('#cross')).toBeHidden()
    await expect(page.locator('#power')).toHaveText(scale + '×')
    const centered = await page.locator('.focus-point').evaluate((el) => {
      const r = el.getBoundingClientRect()
      return Math.hypot(r.x + r.width / 2 - innerWidth / 2, r.y + r.height / 2 - innerHeight / 2)
    })
    expect(centered).toBeLessThan(0.2)
  }
  await page.mouse.down({ button: 'right' })
  await expectZoom(2)
  await capture(page, info, 'wide.png')
  await page.mouse.wheel(0, -120)
  await expectZoom(3)
  await page.keyboard.press('Minus')
  await expectZoom(2)
  await page.mouse.up({ button: 'right' })
  await expectZoom(1)
  await page.keyboard.press('Digit2')
  await page.keyboard.down('c')
  await expectZoom(5)
  await capture(page, info, 'round.png')
  await page.keyboard.press('Equal')
  await expectZoom(7)
  await page.keyboard.up('c')
  await expectZoom(1)
})
