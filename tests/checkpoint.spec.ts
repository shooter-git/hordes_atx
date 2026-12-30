import { expect, test, type Page } from '@playwright/test'
import type { Simulation } from '../src/sim'

declare const atx: { sim: Simulation; local: string }

// What a run keeps of itself (src/keeper.ts): after a death, after a page was
// closed, and where there is no room for it. It stands off under test unless
// the address names a seed.
const address = '/?debug=1&quality=Low&seed=7'
const auto = 'atx-auto-1'
const stored = (page: Page, key = auto) => page.evaluate((k) => localStorage.getItem(k) ?? '', key)
const tick = (page: Page) => page.evaluate(() => atx.sim.state.tick)
const playing = (page: Page) => expect(page.locator('#hud')).toBeVisible({ timeout: 120_000 }).then(() => expect(page.locator('#overlay')).toBeHidden({ timeout: 60_000 }))
/** A quiet street, for its pace as well, and so many minutes gone by in it. */
async function later(page: Page, minutes: number) {
  await page.evaluate((n) => {
    const s = atx.sim.state
    s.zombies = []
    s.infiltration = false
    s.tick += n * 3600
    if (s.pace) Object.assign(s.pace, { phase: 'quiet', until: s.tick + 1800 })
  }, minutes)
  // Who is awake is counted in the next step.
  await page.waitForFunction(() => !atx.sim.active.length)
}
async function begin(page: Page) {
  await page.locator('#play').click()
  await playing(page)
  await later(page, 0)
  // It has seen where the run begins.
  await page.waitForTimeout(1500)
}
/** Until the run has kept itself again. */
async function kept(page: Page) {
  const was = await stored(page)
  await later(page, 2)
  await expect.poll(() => stored(page)).not.toBe(was)
}
async function die(page: Page, minutes: number) {
  await later(page, minutes)
  await page.evaluate(() => (atx.sim.state.players[atx.local].hp = 0))
  await expect(page.locator('#panel h2')).toHaveText('Overrun')
  await expect(page.locator('#panel #play')).toBeEnabled()
}
const rows = (page: Page) => page.locator('#panel button').evaluateAll((all) => all.map((b) => b.id))
/** Every row whole and to be pressed, without a scroll. */
const cut = (page: Page) =>
  page.locator('#panel').evaluate((panel) => [
    ...(panel.scrollHeight > panel.clientHeight ? [`${panel.scrollHeight} in ${panel.clientHeight}`] : []),
    ...[...panel.querySelectorAll('button')]
      .filter((b) => {
        const r = b.getBoundingClientRect()
        return r.height < 44 || r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || b.scrollWidth > b.clientWidth
      })
      .map((b) => b.id),
  ])

// The city is loaded several times over.
test.setTimeout(400_000)

test('whoever dies can go back to a little before, by keys, with a pad or by finger', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    const pad = { connected: true, id: 'QA controller', index: 0, mapping: 'standard', buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] }
    Object.defineProperty(navigator, 'getGamepads', { value: () => ((window as unknown as { on?: boolean }).on ? [pad] : []) })
    Object.assign(window, { pad })
  })
  await page.goto(address)
  await begin(page)
  await die(page, 0.2)
  expect(await rows(page), 'nothing kept yet').toEqual(['play', 'quit'])
  await page.locator('#play').click()
  await playing(page)
  await page.waitForTimeout(1500)
  await kept(page)
  const then = await tick(page)
  await die(page, 4)
  expect(await rows(page)).toEqual(['checkpoint', 'play', 'quit'])
  await expect(page.locator('#checkpoint')).toHaveClass('primary')
  await expect(page.locator('#checkpoint small')).toHaveText('4 minutes earlier')
  await expect(page.locator('#checkpoint')).toBeFocused()
  await page.keyboard.press('Enter')
  await playing(page)
  expect(Math.abs((await tick(page)) - then)).toBeLessThan(600)
  expect(await page.evaluate(() => atx.sim.state.players[atx.local].hp)).toBe(100)

  // And again, with a pad.
  await die(page, 0)
  await expect(page.locator('#checkpoint small')).toHaveText('Under a minute earlier')
  await page.evaluate(() => Object.assign(window, { on: true }))
  const press = async (n: number) => {
    for (const down of [true, false]) {
      await page.evaluate(([n, down]) => Object.assign((window as unknown as { pad: { buttons: object[] } }).pad.buttons[n as number], { pressed: down, value: +down }), [n, down] as const)
      await page.evaluate(async () => {
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
      })
    }
  }
  await press(13)
  await expect(page.locator('#play')).toBeFocused()
  await press(12)
  await expect(page.locator('#checkpoint')).toBeFocused()
  await press(0)
  await playing(page)
  await page.evaluate(() => Object.assign(window, { on: false }))

  // A save somebody makes is the later of the two, and is offered in its place.
  await page.keyboard.press('Escape')
  await page.locator('#save').click()
  await expect(page.locator('#toast')).toContainText('Progress saved')
  await expect.poll(() => stored(page)).toBe('')
  await page.locator('#resume').click()
  await playing(page)
  await page.waitForTimeout(1500)
  await die(page, 0.3)
  expect(await rows(page)).toEqual(['load', 'play', 'quit'])
  await expect(page.locator('#load')).toHaveClass('primary')
  await page.locator('#load').click()
  await playing(page)
  await page.waitForTimeout(1500)
  await kept(page)
  await die(page, 75)
  expect(await rows(page)).toEqual(['checkpoint', 'play', 'load', 'quit'])
  await expect(page.locator('#checkpoint small')).toHaveText('1 hour earlier')
  for (const [width, height] of [[844, 390], [390, 844], [667, 375], [568, 320], [320, 568], [1024, 600], [1280, 720]]) {
    await page.setViewportSize({ width, height })
    expect(await cut(page), width + 'x' + height).toEqual([])
    await page.screenshot({ path: info.outputPath(`end-${width}x${height}.png`) })
  }

  // On the menu it is what Continue leads to, and says so.
  await page.locator('#quit').click()
  await expect(page.locator('#menu #load')).toContainText(/Continue.*Checkpoint.*Day 1/)
  await page.locator('#menu #saves').click()
  await expect(page.locator('.runs')).toHaveText(['On your own', 'Last checkpoint'])
  await expect(page.locator(`#panel [data-save="${auto}"] small`)).toContainText('infected left')
  const last = page.locator(`[data-drop="${auto}"]`)
  await last.click()
  await expect(last).toHaveText('Sure?')
  await last.click()
  await expect(page.locator('.runs')).toHaveText(['On your own'])
  await page.locator('#back').click()
  await expect(page.locator('#menu #load')).toHaveAttribute('data-save', 'atx-solo-1')
  await expect(page.locator('#menu #load')).not.toContainText('Checkpoint')
  expect(errors).toEqual([])
})

test('a page that was closed costs minutes, on a phone, and a new run leaves the last one its place', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(address)
  await page.locator('#play').tap()
  await playing(page)
  await later(page, 0)
  await page.waitForTimeout(1500)
  // Half a minute on, long before it is time by itself: the page goes.
  await later(page, 0.5)
  await page.evaluate(() => (atx.sim.state.players[atx.local].kills = 41))
  await page.waitForTimeout(700)
  expect(await stored(page)).toBe('')
  await page.goto('about:blank')
  await page.goto(address)
  await expect(page.locator('#menu #load')).toContainText('Checkpoint')
  await page.locator('#menu #load').tap()
  await playing(page)
  expect(await page.evaluate(() => atx.sim.state.players[atx.local].kills)).toBe(41)

  // From the pause menu to the main menu it is there as well.
  await later(page, 1)
  await page.evaluate(() => (atx.sim.state.players[atx.local].kills = 42))
  await page.waitForTimeout(300)
  await page.locator('#touch .pause').tap()
  await page.locator('#quit').tap()
  await expect(page.locator('#menu #load')).toContainText('Checkpoint')
  await expect.poll(() => stored(page).then((t) => decodeURIComponent(t.split('|')[1] ?? ''))).toContain('"kills":42')
  const evening = await stored(page)

  // A new run: for five minutes what is there stays, and it has its own to go back to all the same.
  await page.locator('#play').tap()
  await playing(page)
  await later(page, 0)
  await page.waitForTimeout(1500)
  await later(page, 2)
  await page.waitForTimeout(6000)
  expect(await stored(page)).toBe(evening)
  await die(page, 1)
  await expect(page.locator('#checkpoint small')).toHaveText('1 minute earlier')
  await page.locator('#checkpoint').tap()
  await playing(page)
  expect(await stored(page)).toBe(evening)
  await later(page, 5)
  await expect.poll(() => stored(page)).not.toBe(evening)

  // One that is spoilt says so once, and makes way.
  await page.goto('about:blank')
  await page.goto(address)
  await page.evaluate((k) => localStorage.setItem(k, localStorage.getItem(k)!.slice(0, 5000)), auto)
  await page.locator('#menu #load').tap()
  await expect(page.locator('#toast')).toHaveText('Could not read this checkpoint', { timeout: 120_000 })
  await expect(page.locator('#menu #load')).toHaveCount(0)
  await expect(page.locator('#menu #play')).toBeEnabled()
  expect(errors).toEqual([])
  await context.close()
})

test('a full browser gives a save the room, and one that keeps nothing still has the way back', async ({ page, browser }) => {
  await page.goto(address)
  await begin(page)
  await kept(page)
  // Filled to the last few letters.
  await page.evaluate(() => {
    for (let size = 1 << 22, n = 0; size > 200; size >>= 1)
      try {
        for (;;) localStorage.setItem('junk' + n++, 'x'.repeat(size))
      } catch {
        /* no room for as much again */
      }
  })
  await page.keyboard.press('Escape')
  await page.locator('#save').click()
  await expect(page.locator('#toast')).toContainText('Progress saved')
  expect(await stored(page)).toBe('')
  expect((await stored(page, 'atx-solo-1')).length).toBeGreaterThan(5000)

  // Nothing may be stored at all.
  const context = await browser.newContext(),
    shut = await context.newPage(),
    errors: string[] = []
  shut.on('pageerror', (e) => errors.push(e.message))
  await shut.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get: () => {
        throw new DOMException('Access is denied', 'SecurityError')
      },
    })
  )
  await shut.goto(address)
  await begin(shut)
  await later(shut, 2)
  // Drawn without a graphics card it is a while in the writing.
  await shut.waitForTimeout(12_000)
  await die(shut, 6)
  await expect(shut.locator('#checkpoint small')).toHaveText('6 minutes earlier')
  await shut.locator('#checkpoint').click()
  await playing(shut)
  expect(errors).toEqual([])
  await context.close()
})

test('a save that takes its time is there in the end, in the menu and in the list, and leaves the next run alone', async ({ page }) => {
  /** The next save is not written until it is let go. */
  const slow = () =>
    page.evaluate(() => {
      const Whole = CompressionStream,
        w = window as unknown as { go(): void; CompressionStream: unknown }
      const wait = new Promise<void>((done) => (w.go = done))
      w.CompressionStream = class {
        constructor(format: CompressionFormat) {
          w.CompressionStream = Whole
          const c = new Whole(format),
            t = new TransformStream({ flush: () => wait })
          void c.readable.pipeTo(t.writable)
          return { readable: t.readable, writable: c.writable }
        }
      }
    })
  const go = () => page.evaluate(() => (window as unknown as { go(): void }).go())
  /** Saved, and off to the menu before that has been written. */
  const leave = async () => {
    // It has seen where the run goes on.
    await page.waitForTimeout(1500)
    await kept(page)
    await page.keyboard.press('Escape')
    await expect(page.locator('#save')).toBeVisible()
    await page.waitForTimeout(1500)
    await slow()
    await page.locator('#save').click()
    await page.locator('#quit').click()
    await expect(page.locator('#menu #load')).toHaveAttribute('data-save', auto)
  }
  const list = () => page.locator('#panel [data-save]').evaluateAll((all) => all.map((b) => (b as HTMLElement).dataset.save))
  const whose = async (key?: string) => JSON.parse(decodeURIComponent((await stored(page, key)).split('|')[1])).run
  await page.goto(address)
  await begin(page)
  await page.keyboard.press('Escape')
  await page.locator('#save').click()
  await expect.poll(() => stored(page, 'atx-solo-1')).not.toBe('')
  await page.locator('#resume').click()
  await playing(page)
  await leave()
  await page.locator('#menu #saves').click()
  expect(await list()).toEqual(['atx-solo-1', auto])
  await page.locator(`#panel [data-save="${auto}"]`).focus()
  await go()
  await expect.poll(list, { message: 'the list says what there is' }).toEqual(['atx-solo-1'])
  expect(await stored(page)).toBe('')
  await page.locator('#panel [data-save]').click()
  await playing(page)
  await leave()
  await go()
  await expect(page.locator('#menu #load')).toHaveAttribute('data-save', 'atx-solo-1')
  await page.locator('#menu #load').click()
  await playing(page)
  await leave()
  const run = await whose('atx-solo-1'),
    before = await stored(page, 'atx-solo-1')
  // They are in another run by the time it is written.
  await begin(page)
  // The last one's stays there for five minutes of it.
  await later(page, 6)
  await page.waitForTimeout(1000)
  await kept(page)
  const next = await whose()
  expect(next).not.toBe(run)
  await go()
  await expect.poll(() => stored(page, 'atx-solo-1')).not.toBe(before)
  await page.waitForTimeout(500)
  expect(await whose()).toBe(next)
  await die(page, 1)
  expect(await rows(page)).toContain('checkpoint')
})
