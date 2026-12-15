// Render original vector artwork into the browser and OS icon formats.
import { readFileSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
})
try {
  const page = await browser.newPage()
  for (const [name, size, scale] of [
    ['apple-touch-icon', 180, 1],
    ['icon-192', 192, 1],
    ['icon-512', 512, 1],
    ['maskable-512', 512, 0.8],
    ['favicon', 32, 1],
  ]) {
    const svg = readFileSync(name === 'favicon' ? 'public/favicon.svg' : 'pipeline/icon.svg', 'utf8')
      .replace('id="mark"', `id="mark" transform="translate(256 256) scale(${scale}) translate(-256 -256)"`)
    await page.setViewportSize({ width: size, height: size })
    await page.setContent('<style>body{margin:0}svg{width:100%;height:100%}</style>' + svg)
    const bytes = await page.screenshot({ omitBackground: name === 'favicon' })
    writeFileSync('public/' + name + '.png', bytes)
  }
} finally {
  await browser.close()
}
