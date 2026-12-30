import { expect, test, type Page } from '@playwright/test'
import type { Simulation } from '../src/sim'

declare const atx: { sim: Simulation; pause(): void }

// Runs of one's own and runs with friends, each kept in places of their own
// (src/saves.ts), from the menus.
const stored = (page: Page) => page.evaluate(() => Object.keys(localStorage).filter((k) => /^atx-(save|solo|crew)/.test(k) && localStorage[k]).sort())
const quiet = (page: Page) =>
  page.evaluate(() => {
    atx.sim.state.zombies.length = 0
  })
/** Stops the next run the moment it is on the screen, before its first step. */
const early = (page: Page) =>
  page.evaluate(() => {
    const hud = document.getElementById('hud')!
    new MutationObserver((_, watch) => {
      if (hud.hidden) return
      watch.disconnect()
      atx.pause()
    }).observe(hud, { attributes: true })
  })
async function pause(page: Page) {
  if (await page.locator('#save').isHidden()) await page.keyboard.press('Escape')
  await expect(page.locator('#save')).toBeVisible()
}
async function deploy(page: Page) {
  await page.locator('#play').click()
  await expect(page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  await quiet(page)
}
async function save(page: Page, kills: number) {
  await page.evaluate((n) => (Object.values(atx.sim.state.players)[0].kills = n), kills)
  await pause(page)
  await page.locator('#save').click()
}
const kills = (page: Page) => page.evaluate(() => Object.values(atx.sim.state.players)[0].kills)

// The city is loaded several times over.
test.setTimeout(300_000)

test('three runs are kept, and a fourth asks which it should replace', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/?debug=1')
  await expect(page.locator('#load, #saves')).toHaveCount(0)
  for (const n of [1, 2, 3]) {
    // Whoever is quick, or on a slow computer, keeps one that never took a step.
    // The next is another run all the same, with a place of its own.
    if (n === 2) await early(page)
    await deploy(page)
    if (n === 2) expect(await page.evaluate(() => atx.sim.state.tick), 'not a step').toBe(0)
    await save(page, n)
    await expect(page.locator('#toast')).toContainText('Progress saved')
    // Again: the same place.
    await page.locator('#save').click()
    await expect.poll(() => stored(page)).toHaveLength(n)
    await page.locator('#quit').click()
  }
  await expect(page.locator('#load small')).toContainText('Day 1')
  await page.screenshot({ path: info.outputPath('menu.png') })

  await deploy(page)
  await save(page, 4)
  await expect(page.locator('#panel h2')).toHaveText('Replace a save?')
  await expect(page.locator('[data-over]')).toHaveCount(3)
  await page.screenshot({ path: info.outputPath('replace.png') })
  const before = await page.evaluate(() => JSON.stringify(localStorage))
  await page.locator('#back').click()
  await expect(page.locator('#panel h2')).toHaveText('Paused')
  expect(await page.evaluate(() => JSON.stringify(localStorage)), 'nothing changed').toBe(before)
  // By keys or a pad they arrive on the way back, never on a save to lose.
  await page.keyboard.press('ArrowDown')
  await page.locator('#save').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#panel h2')).toHaveText('Replace a save?')
  await expect(page.locator('#back')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#panel h2')).toHaveText('Paused')
  expect(await page.evaluate(() => JSON.stringify(localStorage)), 'nor by keys').toBe(before)
  await page.locator('#save').click()
  await page.locator('[data-over]').last().click()
  await expect(page.locator('#panel h2')).toHaveText('Paused')
  await expect(page.locator('#toast')).toContainText('Progress saved')
  await page.locator('#quit').click()

  // The oldest made way. Any of the others can be gone on with, or deleted.
  await page.locator('#saves').click()
  await expect(page.locator('#panel [data-save]')).toHaveCount(3)
  await page.locator('#panel [data-save]').nth(2).click()
  await expect(page.locator('#hud')).toBeVisible({ timeout: 60_000 })
  expect(await kills(page)).toBe(2)
  await pause(page)
  await page.locator('#quit').click()
  await page.locator('#saves').click()
  const last = page.locator('[data-drop]').last()
  // Beside the button is not on it.
  const at = (await page.locator('.run').last().boundingBox())!
  await page.mouse.click(at.x + at.width - 2, at.y + at.height / 2)
  await expect(last).toHaveText('Delete')
  // Sideways from a save to its Delete, and up to the one over it.
  await last.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#panel [data-save]').last()).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(last).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(page.locator('[data-drop]').nth(1)).toBeFocused()
  await last.click()
  await expect(last).toHaveText('Sure?')
  expect(await stored(page)).toHaveLength(3)
  await last.click()
  await expect(page.locator('#panel [data-save]')).toHaveCount(2)
  expect(await stored(page)).toHaveLength(2)
  await page.locator('#back').click()
  await page.locator('#load').click()
  await expect(page.locator('#hud')).toBeVisible({ timeout: 60_000 })
  expect(await kills(page), 'the latest').toBe(4)

  // Chosen from the list before the city is in: it waits there, and says so.
  await page.reload()
  await page.locator('#saves').click()
  await page.locator('#panel [data-save]').last().click()
  await expect(page.locator('#panel .awaited')).toContainText('Loading downtown')
  await expect(page.locator('#panel .awaited')).toHaveCount(1)
  await expect(page.locator('#panel .awaited')).toHaveCSS('opacity', '1')
  for (const button of await page.locator('#panel button').all()) await expect(button).toBeDisabled()
  await page.screenshot({ path: info.outputPath('waiting.png') })
  await expect(page.locator('#hud')).toBeVisible({ timeout: 120_000 })
  expect(await kills(page), 'the one chosen').toBe(3)
  expect(errors).toEqual([])
})

test('the save from before the lists is carried over, on a phone', async ({ browser }, info) => {
  const context = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })
  const page = await context.newPage()
  await page.goto('/?debug=1')
  await page.locator('#play').tap()
  await expect(page.locator('#stick')).toBeVisible({ timeout: 120_000 })
  await quiet(page)
  // As the game before this one wrote them: alone, then an evening with friends.
  const old = await page.evaluate(() => {
    const p = Object.values(atx.sim.state.players)[0]
    p.kills = 77
    return atx.sim.save()
  })
  await page.evaluate((text) => localStorage.setItem('atx-save-1', text), old)
  await page.reload()
  await expect.poll(() => stored(page), { timeout: 120_000 }).toEqual(['atx-solo-1'])
  await expect(page.locator('#load small')).toContainText('Day 1')
  await page.evaluate((text) => {
    const whole = JSON.parse(text)
    whole.state.saver = Object.keys(whole.state.players)[0]
    whole.state.guests = [{ who: 'Lucky Heron', id: 'p9', role: 'runner', hp: 80, gear: whole.state.players[whole.state.saver].gear, slot: 0, kills: 4 }]
    localStorage.setItem('atx-save-1', JSON.stringify(whole))
  }, old)
  await page.reload()
  await expect.poll(() => stored(page), { timeout: 120_000 }).toEqual(['atx-crew-1', 'atx-solo-1'])
  await page.screenshot({ path: info.outputPath('menu-phone.png') })
  const over = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('#home nav button, #panel button')]
        .filter((b) => (b as HTMLElement).offsetParent)
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return r.height < 40 || r.left < 0 || r.right > innerWidth + 1 || r.top < 0 || r.bottom > innerHeight + 1
        })
        .map((b) => b.id || b.textContent)
    )
  expect(await over()).toEqual([])
  await page.locator('#saves').tap()
  await expect(page.locator('.runs')).toHaveText(['On your own', 'With friends'])
  await expect(page.locator('[data-save="atx-crew-1"] small')).toContainText('With Lucky Heron')
  await page.screenshot({ path: info.outputPath('saves-phone.png') })
  expect(await over()).toEqual([])
  await page.setViewportSize({ width: 375, height: 667 })
  await page.screenshot({ path: info.outputPath('saves-portrait.png') })
  expect(await over()).toEqual([])
  await page.locator('#back').tap()
  await page.screenshot({ path: info.outputPath('menu-portrait.png') })
  expect(await over()).toEqual([])
  await page.locator('#load').tap()
  await expect(page.locator('#hud')).toBeVisible({ timeout: 60_000 })
  expect(await kills(page)).toBe(77)
  await context.close()
})
