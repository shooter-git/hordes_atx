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
  hud(from: object, events: unknown[]): void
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

// Which of a touch screen's buttons and words lie over each other or off its edge, and whether `must` is among them.
const overlaps = (page: Page, must: string) => page.evaluate(must => {
  const nodes = [...document.querySelectorAll<HTMLElement>('#touch button,#stick,#top,#health,#ammo,#heading,#prompt,#lesson,#bearing')]
    .filter(el => el.offsetWidth)
  const bad:string[] = nodes.some(el => el.matches(must)) ? [] : ['no ' + must]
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
}, must)

async function frames(page: Page, count: number) {
  await page.evaluate(async n => {
    for (let i = 0; i < n; i++) await new Promise(requestAnimationFrame)
  }, count)
}

// After dark, and only then, one more button is up: the lamp's, in its longest words.
async function lampUp(page: Page) {
  await page.evaluate(() => { atx.sim.state.hours = 12 })
  await expect(page.locator('#touch .lamp')).toBeHidden()
  await page.evaluate(() => { atx.sim.state.hours = 22 })
  await expect(page.locator('#touch .lamp')).toHaveText('Lamp out')
  await expect(page.locator('#touch .lamp')).toBeVisible()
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
  await expect(page.locator('#hour')).toHaveValue('15× · 4 min')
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
  // Held as a keyboard sends it, again and again, Tab shows everything and
  // leaves the run on: it once walked out of the page, which pauses.
  for (let i = 0; i < 40; i++) await page.keyboard.down('Tab')
  await expect(hud).not.toHaveClass(/quiet/)
  await expect(page.locator('#overlay')).toBeHidden()
  await expect(page.locator('body')).toBeFocused()
  await page.keyboard.up('Tab')
  await expect(hud).toHaveClass(/quiet/)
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
  // Closed in the moment its list still scrolls to the player's own district.
  await page.keyboard.press('m')
  await page.evaluate(() => {
    document.querySelector('.atlas .list')!.scrollTop += 60
    document.getElementById('back')!.click()
  })
  await expect(page.locator('#overlay')).toBeHidden()
  // Opened and shut before the browser has said that the pointer is free, which
  // once brought up the pause menu.
  await expect.poll(() => page.evaluate(() => !!document.pointerLockElement)).toBe(true)
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM' }))
  })
  await expect.poll(() => page.evaluate(() => !!document.pointerLockElement)).toBe(true)
  await page.waitForTimeout(500)
  await expect(page.locator('#overlay')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('#save')).toBeVisible()
  await checkProfile(page)
  const pausedAt = await page.evaluate(() => atx.sim.state.hours)
  await page.locator('#settings').click()
  // The menu steps aside for the street while Brightness is moved, by keys as well.
  expect(await page.evaluate(() => {
    document.getElementById('brightness')!.dispatchEvent(new Event('input'))
    return ['brightness', 'hour'].map(id => getComputedStyle(document.getElementById(id)!).visibility)
  })).toEqual(['visible', 'hidden'])
  await page.locator('#hour').selectOption({label: '2× · 30 min'})
  await page.locator('#back').click()
  expect(await page.evaluate(() => atx.sim.state.hours)).toBe(pausedAt)
  expect(await page.evaluate(() => atx.sim.state.secondsPerHour)).toBe(1800)
  await page.locator('#save').click()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('atx-solo-1'))).toBeTruthy()
  await expect(page.locator('#load')).toBeVisible()
  const snapshot = await page.evaluate(() => {
    const original = Object.values(atx.sim.state.players).map(p => p.x)
    for (const p of Object.values(atx.sim.state.players)) p.x += 9
    return original
  })
  await page.locator('#load').click()
  await expect.poll(() => page.evaluate(() => Object.values(atx.sim.state.players).map(p => p.x))).toEqual(snapshot)
})

test('a save brings its own clock, and gives the player theirs back when it is left', async ({page}) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('atx-prefs')) localStorage.setItem('atx-prefs', JSON.stringify({hour: 120, quickened: true, learnt: {quiet: true}}))
  })
  await boot(page)
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible()
  // As it was saved in the days of the slow clock.
  await page.evaluate(() => { atx.sim.state.secondsPerHour = 1800 })
  await page.keyboard.press('Escape')
  await page.locator('#save').click()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('atx-solo-1'))).toBeTruthy()
  await page.reload()
  await page.waitForFunction(() => typeof atx !== 'undefined' && atx.sim?.state.players.p1, undefined, {timeout: 60_000})
  const clock = () => page.locator('#hour').evaluate((e: HTMLSelectElement) => e.selectedOptions[0].text),
    kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('atx-prefs')!).hour)
  await page.locator('#menu #load').click()
  await expect(page.locator('#hud')).toBeVisible({timeout: 60_000})
  expect(await page.evaluate(() => atx.sim.state.secondsPerHour)).toBe(1800)
  await page.keyboard.press('Escape')
  await page.locator('#settings').click()
  expect(await clock()).toBe('2× · 30 min')
  // Something else chosen meanwhile writes down their own clock, not the save's.
  await page.locator('#shake').selectOption('Off')
  expect(await kept()).toBe(120)
  await page.locator('#back').click()
  await page.locator('#quit').click()
  await page.locator('#menu #settings').click()
  expect(await clock()).toBe('30× · 2 min')
  expect(await kept()).toBe(120)
})

test('menus by keyboard alone: the fold opens, cards go by row, and a waiting key can be left', async ({page}) => {
  // Before the city is there: these are up at once.
  await page.route('**/data/**', () => {})
  await page.goto('/')
  await page.locator('#menu #controls').press('Enter')
  const fold = page.locator('#panel details')
  await page.locator('#panel summary').press('Enter')
  await expect(fold).toHaveAttribute('open', '')
  await expect(page.locator('.bound', {hasText: 'Press'})).toHaveCount(0)
  // Its paragraphs are stops of their own, so that all of it can be read.
  await page.keyboard.press('ArrowDown')
  await expect(fold.locator('p').first()).toBeFocused()
  await page.locator('[data-bind=fire]').press('Enter')
  await page.keyboard.press('Escape')
  await expect(page.locator('#panel h2')).toHaveText('Controls')
  await expect(page.locator('[data-bind=fire]')).toHaveText('F')
  await page.keyboard.press('Escape')
  await page.locator('#menu #roles').press('Enter')
  await page.locator('[data-role=runner]').focus()
  const card = () => page.evaluate(() => (document.activeElement as HTMLElement).dataset.role ?? document.activeElement!.id)
  const top = (role: string) => page.locator('[data-role=' + role + ']').evaluate(e => (e as HTMLElement).offsetTop)
  await page.keyboard.press('ArrowRight')
  const beside = await card()
  expect(await top(beside)).toBe(await top('runner'))
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('ArrowDown')
  const under = await card()
  expect(await top(under)).toBeGreaterThan(await top('runner'))
  await page.keyboard.press('ArrowUp')
  expect(await card()).toBe('runner')
})

test('a second press on a page that has just opened chooses nothing, and Back leaves them where they were', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('atx-prefs', JSON.stringify({role: 'medic', start: 'tower', horde: 'apocalypse', taught: true})))
  await page.route('**/data/**', () => {})
  await page.goto('/')
  const kept = () => page.evaluate(() => {
    const {role, start, horde, keys} = JSON.parse(localStorage.getItem('atx-prefs')!)
    return [role, start, horde, keys?.forward ?? 'KeyW']
  })
  const chosen = await kept()
  for (const [id, what] of [['roles', '[data-role=medic]'], ['starts', '[data-start=tower]'], ['outbreak', '[data-horde=apocalypse]']]) {
    await page.locator('#menu #' + id).press('Enter')
    // Pressed again, it is what was chosen already.
    await expect(page.locator(what)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#menu #' + id)).toBeFocused()
    expect(await kept()).toEqual(chosen)
  }
  // The controls open at their top, and a press only shows the first of them.
  await page.locator('#menu #controls').press('Enter')
  await expect(page.locator('#how dd').first()).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-bind=forward]')).toBeFocused()
  await expect(page.locator('.waiting')).toHaveCount(0)
  // By mouse nothing is marked until a key is pressed.
  await page.locator('#back').click()
  await page.locator('#menu #roles').click()
  await expect(page.locator('#panel :focus')).toHaveCount(0)
  await page.keyboard.press('ArrowDown')
  await expect(page.locator('[data-role=medic]')).toBeFocused()
})

test('changing keys: the place in the list is kept, the action that lost its key is named, and one waits at a time', async ({page}) => {
  // Reload was on T before there was a turn-around.
  await page.addInitScript(() => localStorage.setItem('atx-prefs', JSON.stringify({keys: {reload: 'KeyT'}, taught: true})))
  await page.route('**/data/**', () => {})
  await page.goto('/')
  await page.locator('#menu #controls').click()
  const key = (action: string) => page.locator('[data-bind=' + action + ']'),
    told = page.locator('#toast'),
    ways = page.locator('#how')
  // The keys are named where they are explained.
  await expect(ways).toContainText('No key yet')
  await expect(ways).toContainText('H, held while driving')
  await key('turn').press('Enter')
  await page.keyboard.press('w')
  await expect(told).toHaveText('Forward has no key now')
  await expect(ways).toContainText('W, to the side you are moving')
  await expect(key('turn')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(key('horn')).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('e')
  await expect(told).toHaveText('Use is on H now')
  // The whole row can be pressed, and the one that waited before no longer does.
  const row = (action: string) => page.locator('#panel .row', {has: key(action)})
  await row('fire').click({position: {x: 40, y: 20}})
  await expect(key('fire')).toHaveText('Press key')
  await row('aim').click({position: {x: 40, y: 20}})
  await expect(key('aim')).toHaveText('Press key')
  await expect(key('fire')).toHaveText('F')
  await page.keyboard.press('Escape')
  await page.locator('#reset').press('Enter')
  await expect(page.locator('#reset')).toBeFocused()
  await expect(key('forward')).toHaveText('W')
})

test('where a menu stands in two columns, arrows go sideways as well as up and down', async ({page}) => {
  await page.setViewportSize({width: 844, height: 390})
  await page.route('**/data/**', () => {})
  await page.goto('/')
  await page.locator('#menu #roles').focus()
  const at = () => page.evaluate(() => {
    const {id} = document.activeElement!, {left, top} = document.activeElement!.getBoundingClientRect()
    return {id, left: Math.round(left), top: Math.round(top)}
  })
  const from = await at()
  const go = async (key: string) => {
    await page.keyboard.press(key)
    return at()
  }
  const under = await go('ArrowDown')
  expect(under.left).toBe(from.left)
  expect(under.top).toBeGreaterThan(from.top)
  const beside = [await go('ArrowRight'), await go('ArrowLeft')].find(a => a.left !== under.left)!
  expect(beside.top).toBe(under.top)
  // Off the top there is the last of the page, as ever.
  await page.locator('#play').focus()
  expect((await go('ArrowUp')).id).toBe('full')
  expect((await go('ArrowDown')).id).toBe('play')
})

test('settings stand in groups with their explanations, and all of them fit a laptop', async ({page}) => {
  await page.route('**/data/**', () => {})
  await page.goto('/')
  await page.locator('#menu #settings').press('Enter')
  const panel = page.locator('#panel')
  const groups = {
    Picture: ['quality', 'adaptive', 'brightness', 'shake', 'interface'],
    Controls: ['sensitivity', 'deadzone', 'invertPad', 'invertMouse'],
    Game: ['hour'],
    Sound: ['mute', 'sfx', 'music', 'steady', 'speakers'],
  }
  await expect(panel.getByRole('heading', {level: 3})).toHaveText(Object.keys(groups))
  const all = Object.values(groups).flat()
  for (const [name, ids] of Object.entries(groups))
    expect(await panel.getByRole('group', {name}).locator('select, input, button').evaluateAll(els => els.map(e => e.id))).toEqual(ids)
  // Each explanation belongs to its own row, for those who listen as well.
  for (const [id, words] of [['interface', /^Quiet shows/], ['hour', /^Each duration/], ['steady', /^At moments/]] as const) {
    await expect(page.locator('#' + id)).toHaveAccessibleDescription(words)
    expect(await page.locator('#' + id).evaluate(e => e.closest('label')!.nextElementSibling!.id)).toBe(id + '-note')
  }
  const fits = () => panel.evaluate(e => e.scrollHeight <= e.clientHeight + 1)
  const columns = () => page.locator('.group').evaluateAll(els => new Set(els.map(e => Math.round(e.getBoundingClientRect().left))).size)
  for (const [width, height] of [[1024, 600], [1280, 720], [1366, 768], [1920, 1080]]) {
    await page.setViewportSize({width, height})
    expect([await fits(), await columns()], width + 'x' + height).toEqual([true, 2])
  }
  for (const [width, height] of [[844, 390], [390, 844], [320, 568]]) {
    await page.setViewportSize({width, height})
    expect(await columns(), width + 'x' + height).toBe(1)
    const rows = await panel.locator('.row').evaluateAll(els => els.map(e => e.getBoundingClientRect()).map(r => [r.height, r.right]))
    expect(Math.min(...rows.map(r => r[0]))).toBeGreaterThanOrEqual(44)
    expect(Math.max(...rows.map(r => r[1]))).toBeLessThanOrEqual(width)
  }
  // By keyboard in the order they are read, whichever column they stand in.
  await page.setViewportSize({width: 1280, height: 720})
  await page.locator('#quality').focus()
  const at = () => page.evaluate(() => document.activeElement!.id)
  const seen = [await at()]
  for (let i = 1; i < all.length; i++) {
    await page.keyboard.press('ArrowDown')
    seen.push(await at())
  }
  expect(seen).toEqual(all)
  // What a slider is set to can be read, and is kept.
  await page.locator('#music').focus()
  await expect(page.locator('#music')).toHaveAttribute('aria-valuetext', '60%')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#music + .value')).toHaveText('65%')
  await expect(page.locator('#music')).toHaveAttribute('aria-valuetext', '65%')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('atx-prefs')!).music)).toBe(.65)
  // Sound goes on and off where it stands, and the focus with it: a press goes on to a list's next.
  await page.setViewportSize({width: 390, height: 844})
  await page.locator('#mute').focus()
  const top = await panel.evaluate(e => e.scrollTop)
  expect(top).toBeGreaterThan(0)
  await page.keyboard.press('Enter')
  await expect(page.locator('#mute')).toHaveValue('Off')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('atx-prefs')!).volume)).toBe(false)
  await expect(page.locator('#mute')).toBeFocused()
  expect(await panel.evaluate(e => e.scrollTop)).toBe(top)
})

test('no class runs out of its card on a small phone held sideways', async ({page}) => {
  await page.route('**/data/**', () => {})
  await page.goto('/')
  await page.locator('#menu #roles').press('Enter')
  for (const [width, height] of [[568, 320], [640, 480], [667, 375], [700, 500]]) {
    await page.setViewportSize({width, height})
    expect(await page.locator('.card').evaluateAll(cards => cards.flatMap(card => {
      const edge = card.getBoundingClientRect().right - parseFloat(getComputedStyle(card).paddingRight)
      return [...card.querySelectorAll('strong, b, small')].filter(e => {
        const words = document.createRange()
        words.selectNodeContents(e)
        return words.getBoundingClientRect().right > edge + 1
      }).map(e => e.textContent)
    })), width + 'x' + height).toEqual([])
  }
})

test('a save that cannot be read gives the menu back', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('atx-save-1', '{"tick":'))
  await boot(page)
  await page.locator('#load').click()
  await expect(page.locator('#toast')).toHaveText('Could not read this save')
  await expect(page.locator('#load')).toHaveText(/Continue/)
  await expect(page.locator('#load')).toBeEnabled()
  await expect(page.locator('#play')).toBeEnabled()
})

test('with everything on show the goal stands still, and quiet shows it while all is held up', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('atx-prefs', JSON.stringify({quiet: false, taught: true})))
  await boot(page)
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible()
  // Every frame of the first seconds of a run, as the page draws them.
  const gaps = await page.evaluate(() => {
    atx.pause()
    atx.sim.state.zombies = []
    let seen = 0, gone = 0
    for (let i = 0; i < 90; i++) {
      atx.hud({}, [])
      const said = document.getElementById('notice')!.textContent
      if (said) seen++
      else if (seen) gone++
    }
    return {seen, gone}
  })
  expect(gaps.seen).toBeGreaterThan(0)
  expect(gaps.gone).toBe(0)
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
    // On the smallest phones too the way back is in sight as the map opens.
    for (const [width, height] of [[568, 320], [667, 375], [844, 390]]) {
      await page.setViewportSize({width, height})
      await expect(page.locator('#panel #back')).toBeInViewport({ratio: 1})
    }
    await page.locator('.list button').first().tap()
    await expect(page.locator('#stick')).toBeVisible()
    await lampUp(page)
    for (const [width,height] of [[320,568],[390,844],[768,1024],[568,320],[740,360],[844,390]]) {
      await page.setViewportSize({width,height})
      await frames(page,2)
      expect(await overlaps(page, '.lamp'), width + ' × ' + height).toEqual([])
      if (width===390 || width===568) await capture(page, info, width===390 ? 'portrait.png' : 'landscape.png')
    }
    await page.locator('#touch .pause').tap()
    await page.locator('#save').tap()
    await page.locator('#resume').tap()
    await expect(page.locator('#stick')).toBeVisible()
  })
  test('with the thermal imager at the eye no button lies over another', async ({page}, info) => {
    await boot(page, 'Low', 1, false)
    await page.locator('#play').tap()
    await expect(page.locator('#stick')).toBeVisible({timeout: 90_000})
    await page.evaluate(() => {
      const s = atx.sim.state, p = s.players[atx.local]
      s.zombies = []
      s.infiltration = false
      p.gear[1] = {name:'Thermal imager',ammo:100,reserve:0}
      p.slot = 1
    })
    await expect(page.locator('#ammo')).toContainText('100%')
    await page.locator('#touch .aim').tap()
    await expect(page.locator('#zoom-step')).toBeVisible()
    await lampUp(page)
    // Where the buttons lie is the page's own doing: spare it drawing the street again.
    await page.evaluate(() => { window.requestAnimationFrame = () => 0 })
    for (const [width,height] of [[844,390],[740,360],[568,320],[390,844],[320,568]]) {
      await page.setViewportSize({width,height})
      expect(await overlaps(page, '.lamp'), width + ' × ' + height).toEqual([])
      if (height<=390) await capture(page, info, 'imager-' + width + '.png')
    }
  })
  test('two taps turn a player around, and a driver has a horn', async ({page}, info) => {
    // Two to three minutes on GitHub's machines, which draw all of it in software.
    test.setTimeout(300_000)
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
    // The hint waits for the first goal to have its eight seconds, and a frame
    // is a tenth of one at most: without a graphics card that is long.
    const full = page.viewportSize()!
    await page.setViewportSize({width: 320, height: 240})
    await expect(page.locator('#lesson')).toHaveText('Hold Horn to draw the infected to you', {timeout: 90_000})
    await expect(page.locator('#notice')).toBeEmpty()
    await page.setViewportSize(full)
    await frames(page, 2)
    await capture(page, info, 'driving.png')
    const button = (await horn.boundingBox())!
    await touch('touchStart', button.x + button.width / 2, button.y + button.height / 2)
    const honked = () => page.evaluate(() => atx.sim.state.tick - (atx.sim.state.vehicles.find(v => v.name === 'City bus')!.honk ?? -999))
    await expect.poll(honked).toBeLessThan(2)
    await touch('touchEnd')
    await expect.poll(honked).toBeGreaterThan(5)
    // Done once, it is not told of again.
    await expect(page.locator('#lesson')).toBeEmpty()
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('atx-prefs')!).learnt)).toEqual({turn: true, horn: true})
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
    await lampUp(page)
    for (const [width, height] of [[320, 568], [390, 844], [768, 1024], [568, 320], [740, 360], [844, 390]]) {
      await page.setViewportSize({width, height})
      await frames(page, 2)
      expect(await overlaps(page, '.lamp'), width + ' × ' + height).toEqual([])
      if (width === 390 || width === 568) await capture(page, info, width === 390 ? 'driving-portrait.png' : 'driving-landscape.png')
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
    document.addEventListener('qa-right', () => { pad.buttons[15].pressed = true })
    document.addEventListener('qa-let-go', () => { pad.buttons[15].pressed = false })
  })
  await boot(page)
  // A choice made with the pad reaches the game, not only the row.
  await page.locator('#settings').click()
  await page.locator('#hour').focus()
  const clock = () => page.evaluate(() => atx.sim.state.secondsPerHour)
  const was = await clock()
  await page.evaluate(() => document.dispatchEvent(new Event('qa-right')))
  await expect.poll(clock).not.toBe(was)
  await page.evaluate(() => document.dispatchEvent(new Event('qa-let-go')))
  await page.locator('#back').click()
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

test('what was being pressed in the fight does not answer the end of a run', async ({page}) => {
  await boot(page)
  await page.keyboard.press('Enter')
  await expect(page.locator('#hud')).toBeVisible()
  // In one go, as slow as a frame may be here: they fall, and jump and back are pressed.
  const after = await page.evaluate(async () => {
    atx.sim.state.players[atx.local].hp = 0
    const title = () => document.querySelector('#panel h2')?.textContent ?? ''
    while (title() !== 'Overrun') await new Promise(requestAnimationFrame)
    for (const code of ['Space', 'Enter', 'Escape']) dispatchEvent(new KeyboardEvent('keydown', {code, bubbles: true}))
    return [title(), document.querySelector<HTMLButtonElement>('#panel #play')!.disabled]
  })
  expect(after).toEqual(['Overrun', true])
  // A second later it can be, and shows where they are.
  await expect(page.locator('#panel #play')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('#menu #play')).toBeVisible()
})

test('in play the rounds stand together, and a name tag keeps clear of the goal', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('atx-prefs', JSON.stringify({taught: true, learnt: {quiet: true}})))
  await page.setViewportSize({width: 1280, height: 720})
  await boot(page)
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible()
  // The panels of a menu have styles of their own, and none of them for this.
  const ammo = page.locator('#ammo')
  await expect(ammo).toHaveClass(/foot/)
  expect(await ammo.evaluate(e => [getComputedStyle(e).display, e.getBoundingClientRect().width < 200])).toEqual(['block', true])
  // Beside a car, turned until its name would stand on the goal's line.
  const tag = await page.evaluate(async () => {
    const s = atx.sim.state, p = s.players[atx.local], seen = {under: 0, over: [] as string[]}
    s.infiltration = false
    s.zombies = s.zombies.filter(m => Math.hypot(m.x - p.x, m.z - p.z) > 150)
    const v = s.vehicles.filter(v => v.hp > 0 && !v.air && !v.wing && !v.bag).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0]
    const at = atx.sim.free(v.x + 5, v.z)
    Object.assign(p, {x: at.x, y: at.y, z: at.z, yaw: Math.atan2(v.x - at.x, at.z - v.z), pitch: -.1})
    for (let i = 0; i < 25 && !seen.under; i++) {
      p.hp = 100
      atx.bind(atx.local)
      // The words are written every 80 ms.
      for (const until = performance.now() + 250; performance.now() < until;) await new Promise(requestAnimationFrame)
      const line = document.querySelector('#heading')!, box = line.getBoundingClientRect(),
        pin = [...document.querySelectorAll('.pin')].find(e => e.textContent === v.name)
      if (line.classList.contains('off') || !line.textContent) { p.kills++; continue }
      if (!pin) { p.pitch -= .05; continue }
      const r = pin.getBoundingClientRect()
      if (r.left < box.right && r.right > box.left && r.top < box.bottom && r.bottom > box.top) seen.over.push([p.yaw - v.yaw, p.pitch, r.top, box.bottom].join(' '))
      if (Math.abs(r.top - box.bottom - 4) < 4 && r.left < box.right) seen.under++
      p.yaw += ((r.left + r.right) / 2 - (box.left + box.right) / 2) / 900
      p.pitch += (r.bottom - box.bottom) / -900
    }
    return seen
  })
  expect(tag.over).toEqual([])
  expect(tag.under).toBe(1)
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
    // Steady play is timed, standing still. The first walkers arrive during the
    // sample, and each of their blows throws the view, which draws the street
    // anew as a step to the side would. How many land differs from run to run.
    await page.addInitScript(() => localStorage.setItem('atx-prefs', JSON.stringify({shake: 0, quickened: true})))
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
    // guards sustained work. The slow tail keeps its stricter 520 ms cap on a
    // machine that draws the fixed picture in 12 ms; a slower one gets as much
    // longer, up to double. It was 450 before the headlamp and the dark inside
    // the parking decks were worked out on every pixel: in turns with the game
    // before them, a whole street took 1.15 times as long to draw in software.
    if (quality === 'Low' && cpuRate === 1) {
      expect(result.p50).toBeLessThan(baseline.p50 * 1.35)
      expect(result.p90).toBeLessThan(Math.min(520 * Math.min(2, Math.max(1, paceMs / 12)), baseline.p90 * 1.35))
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

test('the thermal imager takes the place of the street, goes dark with its battery and gives the street back', async ({ page }, info) => {
  await boot(page, 'Low', 1, false)
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible()
  await page.evaluate(() => {
    const s = atx.sim.state,
      p = s.players[atx.local]
    s.zombies = []
    s.infiltration = false
    p.gear[1] = { name: 'Thermal imager', ammo: 100, reserve: 0 }
    p.slot = 1
  })
  const overlay = page.locator('#scope'),
    seen = () => page.evaluate(() => (atx as unknown as { game: { thermal?: { kind: string; black: boolean } } }).game.thermal)
  await expect(page.locator('#ammo')).toContainText('100%')
  await page.mouse.down({ button: 'right' })
  await expect.poll(seen).toEqual({ kind: 'imager', black: false })
  await expect(overlay).toHaveAttribute('data-shape', 'imager')
  await expect(page.locator('#power')).toHaveText('1×')
  await expect(page.locator('#scope .greys')).toHaveText('White hot')
  await expect(overlay).toHaveAttribute('data-live', '')
  await capture(page, info, 'imager.png')
  // At dusk the street is as warm as it gets, and a black sky takes most of the
  // picture. Even so nothing in an empty city may have the colours of a body.
  const share = await page.evaluate(() => {
    const { game, sim, local } = atx as typeof atx & { game: { draw(sim: Simulation, p: object, dt: number, events: []): void } },
      p = sim.state.players[local]
    sim.state.hours = 17.9
    p.pitch = 0.5
    const k = Object.assign(document.createElement('canvas'), { width: 480, height: 270 }),
      g = k.getContext('2d')!
    for (let i = 0; i < 4; i++) game.draw(sim, p, 0.1, [])
    g.drawImage(document.querySelector<HTMLCanvasElement>('#world')!, 0, 0, 480, 270)
    const d = g.getImageData(0, 0, 480, 270).data
    let lit = 0,
      warm = 0
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 2] > 40) lit++
      if (d[i] - d[i + 2] > 12) warm++
    }
    return { lit: (4 * lit) / d.length, warm: (4 * warm) / d.length }
  })
  expect(share.lit).toBeGreaterThan(0.2)
  expect(share.warm).toBeLessThan(0.015)
  await page.mouse.down()
  await expect.poll(seen).toEqual({ kind: 'imager', black: true })
  await page.mouse.up()
  await expect(page.locator('#scope .greys')).toHaveText('Black hot')
  await page.mouse.wheel(0, -120)
  await expect(page.locator('#power')).toHaveText('2×')
  // Nothing left in it: the glass stays before the eye, and is dark.
  await page.evaluate(() => (atx.sim.state.players[atx.local].gear[1].ammo = 0))
  await expect(overlay).toHaveAttribute('data-cells', '0')
  await expect.poll(seen).toBeUndefined()
  await expect(overlay).toBeVisible()
  await capture(page, info, 'flat.png')
  await page.mouse.up({ button: 'right' })
  await expect(overlay).toBeHidden()
  await page.waitForFunction(() => atx.projection().hands && atx.projection().scale === 1)
  // It comes before the goggles, which are back over the eyes as it is lowered.
  const goggled = () => page.evaluate(() => (atx as unknown as { game: { goggled: boolean } }).game.goggled)
  await page.evaluate(() => {
    const p = atx.sim.state.players[atx.local]
    p.gear[1].ammo = 100
    p.goggles = 'down'
  })
  await expect.poll(goggled).toBe(true)
  await page.mouse.down({ button: 'right' })
  await expect.poll(seen).toMatchObject({ kind: 'imager' })
  expect(await goggled()).toBe(false)
  await page.mouse.up({ button: 'right' })
  await expect.poll(goggled).toBe(true)
})

test('the headlamp goes out by its key, and the goggles take the place of the street and give it back', async ({ page }, info) => {
  await boot(page, 'Low', 1, false)
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible()
  // The second night: the power is gone.
  await page.evaluate(() => {
    const s = atx.sim.state
    s.zombies = []
    s.infiltration = false
    s.hours = 45
  })
  // One press within 0.35 s of another is left out, so that nobody can make the picture flicker.
  const press = async (key: string) => {
    await page.waitForTimeout(400)
    await page.keyboard.press(key)
  }
  const mine = () => page.evaluate(() => {
    const { unlit, goggles } = atx.sim.state.players[atx.local]
    return { unlit, goggles, goggled: (atx as unknown as { game: { goggled: boolean } }).game.goggled }
  })
  // How much of the picture is green light and nothing else, and how much any other.
  const light = () => page.evaluate(() => {
    const { game, sim, local } = atx as typeof atx & { game: { draw(sim: Simulation, p: object, dt: number, events: []): void } },
      k = Object.assign(document.createElement('canvas'), { width: 480, height: 270 }),
      g = k.getContext('2d')!
    game.draw(sim, sim.state.players[local], 0.05, [])
    g.drawImage(document.querySelector<HTMLCanvasElement>('#world')!, 0, 0, 480, 270)
    const d = g.getImageData(0, 0, 480, 270).data
    let green = 0,
      other = 0
    for (let i = 0; i < d.length; i += 4) {
      const [r, y, b] = d.subarray(i, i + 3)
      if (y > 30 && y > 1.5 * Math.max(r, b)) green++
      else if (Math.max(r, y, b) > 30) other++
    }
    return { green: (4 * green) / d.length, other: (4 * other) / d.length }
  })
  const street = await light()
  expect(street.green).toBeLessThan(0.1)
  await press('g')
  await expect.poll(mine).toEqual({ unlit: true, goggles: undefined, goggled: false })
  await press('g')
  await expect.poll(mine).toEqual({ unlit: undefined, goggles: undefined, goggled: false })
  // Without a pair the key does nothing.
  await press('n')
  await frames(page, 4)
  expect(await mine()).toEqual({ unlit: undefined, goggles: undefined, goggled: false })
  await page.evaluate(() => (atx.sim.state.players[atx.local].goggles = 'up'))
  await press('n')
  await expect.poll(mine).toMatchObject({ goggles: 'down', goggled: true })
  await expect.poll(async () => (await light()).green).toBeGreaterThan(0.12)
  expect((await light()).other).toBeLessThan(0.01)
  await capture(page, info, 'goggles.png')
  await press('n')
  await expect.poll(mine).toMatchObject({ goggles: 'up', goggled: false })
  await expect.poll(async () => (await light()).other).toBeGreaterThan(street.other * 0.5)
  expect((await light()).green).toBeLessThan(0.1)
})

test('what the goggles and the dark do to the eyes, the lights and the words', async ({ page }) => {
  await boot(page, 'Low', 1, false)
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible()
  await page.evaluate(() => {
    const s = atx.sim.state
    s.zombies = []
    s.infiltration = false
    s.hours = 45
  })
  // Frames drawn one after another, with none of the game's own between them.
  const found = await page.evaluate(() => {
    type Light = { intensity: number }
    const { game, sim, local } = atx as unknown as {
        sim: Simulation
        local: string
        game: {
          draw(sim: Simulation, p: object, dt: number, events: object[]): void
          goggled: boolean
          eyes: { keen: number }
          hands: { dim: number }
          effects: { burst: Light; hearth?: object }
          lamps: { pairs: { real: Light; stand: Light }[] }
          props: Map<string, { visible: boolean; position: { x: number; z: number } }>
        }
      },
      s = sim.state,
      p = s.players[local],
      go = (n: number, dt: number, events: object[] = []) => {
        for (let i = 0; i < n; i++) game.draw(sim, p, dt, i ? [] : events)
      },
      out: Record<string, unknown> = {}
    // Eyes get used to the dark with no lamp on, their own or a car's.
    go(4, 0.3)
    out.lit = game.eyes.keen
    p.unlit = true
    go(40, 0.5)
    out.unlit = game.eyes.keen
    const v = s.vehicles.find((v) => v.name === 'Sedan' && !v.inside && v.hp > 0)!,
      was = { x: p.x, y: p.y, z: p.z }
    s.players.q = { ...structuredClone(p), id: 'q', vehicle: v.id }
    delete s.players.q.unlit
    v.driver = 'q'
    Object.assign(p, { x: v.x, y: v.y, z: v.z, seat: v.id })
    go(4, 0.3)
    out.beams = game.eyes.keen
    s.players.q.unlit = true
    go(40, 0.5)
    out.dark = game.eyes.keen
    v.driver = ''
    delete s.players.q
    Object.assign(p, was)
    delete p.seat
    delete p.unlit
    // The flash of a shot is dimmed in the goggles, and lights nothing else up.
    const flash = () => {
      go(1, 0.01, [{ type: 'blast', id: 'x', name: 'Pipe bomb', x: p.x, y: p.y + 1, z: p.z - 12 }])
      return [game.effects.burst.intensity > 1, game.lamps.pairs.find((a) => a.real === game.effects.burst)!.stand.intensity > 1, game.hands.dim]
    }
    out.eye = flash()
    go(8, 0.5)
    p.goggles = 'down'
    go(8, 0.2)
    out.down = game.goggled
    out.tubes = flash()
    go(8, 0.5)
    // Whoever goes down sees the street at once.
    p.hp = 0
    go(1, 0.001)
    out.fallen = game.goggled
    p.hp = 100
    // The open case lies in the lobby where the goggles are.
    const box = sim.crewCase!
    Object.assign(p, { x: box.x, y: box.y, z: box.z + 2, inside: box.inside, goggles: undefined })
    go(2, 0.1)
    const drawn = game.props.get('crew case')
    out.box = !!drawn?.visible && Math.hypot(drawn.position.x - box.x, drawn.position.z - box.z) < 0.5
    Object.assign(p, was, { inside: '' })
    delete p.goggles
    return out
  })
  expect(found).toEqual({ lit: 0, unlit: 1, beams: 0, dark: 1, eye: [true, true, 1], down: true, tubes: [true, false, 0.04], fallen: false, box: true })
  // On the map only once the power is gone, and for who has none.
  const mark = page.locator('#atlas path[fill="#8be04e"], #atlas polygon[fill="#8be04e"]')
  for (const [hours, goggles, count] of [[45, undefined, 1], [45, 'up', 0], [20, undefined, 0]] as const) {
    await page.evaluate(([hours, goggles]) => {
      atx.sim.state.hours = hours
      atx.sim.state.players[atx.local].goggles = goggles
    }, [hours, goggles] as const)
    await page.keyboard.press('m')
    await expect(page.locator('#atlas .zone')).toHaveCount(22)
    await expect(mark).toHaveCount(count)
    await page.keyboard.press('m')
    await expect(page.locator('#hud')).toBeVisible()
    await expect(page.locator('#atlas')).toHaveCount(0)
  }
  // By day they show little but light. That is said once somebody goes on looking at it.
  const wait = await page.evaluate(async () => {
    const { game } = atx as unknown as { game: { washed: boolean; draw?: () => void } },
      s = atx.sim.state,
      p = s.players[atx.local]
    s.hours = 37
    Object.assign(p, { goggles: 'down', hp: 100 })
    let since = 0
    for (;;) {
      await new Promise(requestAnimationFrame)
      // The game counts a tenth of a second at most for each picture, so two
      // seconds are twenty of them, and a slow machine draws one by day in
      // three. Once they are blinded no more are drawn.
      if (!since && game.washed) {
        since = performance.now()
        game.draw = () => {}
      }
      const said = document.querySelector('#notice')!.textContent!.startsWith('Too bright for the goggles')
      if (!said && !(since && performance.now() - since > 60_000)) continue
      delete game.draw
      return said ? since && performance.now() - since : Infinity
    }
  })
  // Not at the first glance. The picture that blinded them counts already, so it is a little less than two seconds.
  expect(wait).toBeGreaterThan(1500)
  expect(wait).toBeLessThan(60_000)
})
