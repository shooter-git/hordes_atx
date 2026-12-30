import { expect, test } from '@playwright/test'
import type { Simulation } from '../src/sim'

declare const atx: { sim: Simulation; local: string }

// The other browser tests clear the street first. This one leaves everyone in it
// and plays the first minute of a dealt run: walking, looking about and firing,
// so that what the street opens with, what the shots bring and the first crowd
// are all drawn and heard at least once.
test.setTimeout(400_000)

for (const [seed, what] of [[6, 'fire'], [3, 'alarm']] as const)
  test(`the first minute with everybody still in the street, beside ${what === 'fire' ? 'a burning wreck' : 'a car that sounds'}`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.goto(`/?debug=1&quality=Low&seed=${seed}`)
    await page.locator('#play').click()
    await expect(page.locator('#hud')).toBeVisible({ timeout: 120_000 })
    await expect(page.locator('#overlay')).toBeHidden({ timeout: 60_000 })
    const about = () =>
      page.evaluate(() => {
        const s = atx.sim.state,
          p = s.players[atx.local]
        return { tick: s.tick, near: s.zombies.filter((m) => m.hp > 0 && Math.hypot(m.x - p.x, m.z - p.z) < 40).length, all: s.zombies.length, phase: s.pace?.phase }
      })
    const first = await about()
    expect(first.near, 'somebody in the street').toBeGreaterThan(8)
    // Not to be killed, whatever comes: the test is of the minute, not the player.
    const whole = () => page.evaluate(() => void (atx.sim.state.players[atx.local].hp = 100))
    // A slow machine gets through a third of a second in one.
    const late = Date.now() + 280_000
    for (let i = 0; Date.now() < late && (await about()).tick < first.tick + 3600; i++) {
      await whole()
      const key = 'wdsa'[i % 4]
      await page.keyboard.down(key)
      if (i % 3 === 0) await page.mouse.down()
      await page.waitForTimeout(250)
      await page.mouse.up()
      await page.keyboard.up(key)
    }
    const last = await about()
    expect(last.tick - first.tick).toBeGreaterThanOrEqual(3600)
    expect(last.phase).toBeTruthy()
    expect(errors).toEqual([])
  })
