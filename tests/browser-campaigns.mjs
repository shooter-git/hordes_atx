// node tests/browser-campaigns.mjs [mouse|touch|gamepad|mixed ...]
import { readFileSync, existsSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'

const modes = process.argv.length > 2 ? process.argv.slice(2) : ['mouse', 'touch', 'gamepad', 'mixed']
if (!modes.every((m) => ['mouse', 'touch', 'gamepad', 'mixed'].includes(m)))
  throw Error('Expected mouse, touch, gamepad or mixed')
const { outputFiles } = await build({
  entryPoints: ['tests/campaign-client.mjs'],
  platform: 'browser',
  bundle: true,
  format: 'iife',
  write: false,
})
const world = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const bundled = existsSync(chromium.executablePath()) ? undefined : '/usr/bin/chromium'
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || bundled,
  args: ['--disable-gpu'],
})
async function run(mode) {
  const page = await browser.newPage({ hasTouch: mode === 'touch' })
  try {
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'log') console.log(m.text())
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.setContent(
      '<canvas id="world"></canvas><div id="touch"></div><style>#stick{width:106px;height:106px}</style>'
    )
    await page.addScriptTag({ content: outputFiles[0].text })
    if (mode === 'mixed') {
      const checks = await page.evaluate(() => window.mixed())
      console.log({ mode, checks })
      assert.deepEqual(errors, [])
      assert.deepEqual(checks, {
        padActive: true,
        disconnected: true,
        padToMouse: true,
        touchActive: true,
        compatibilityClickIgnored: true,
        touchToMouse: true,
      })
      return
    }
    const result = await page.evaluate(([m, w]) => window.campaign(m, w), [mode, world])
    console.log(JSON.stringify(result))
    assert.deepEqual(errors, [])
    assert.equal(result.start.hour, 10)
    assert.equal(result.start.secondsPerHour, 1800)
    assert.ok(result.start.infected > 0)
    assert.ok(result.hp > 0)
    assert.equal(result.won, true)
    assert.equal(result.remaining, 0)
    assert.equal(result.streak, 24)
    assert.ok(result.kills > result.start.infected, 'Expected the reinforcements to enter play')
    assert.ok(Object.values(result.totals).every((n) => n > 0))
  } finally {
    await page.close()
  }
}
try {
  const outcomes = await Promise.allSettled(modes.map(run))
  for (const outcome of outcomes)
    if (outcome.status === 'rejected') {
      console.error(outcome.reason)
      process.exitCode = 1
    }
} finally {
  await browser.close()
}
