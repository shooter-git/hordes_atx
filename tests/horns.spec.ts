import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { cycles, stretch } from '../src/horns'

// The game loops a horn from inside its clip (src/audio.ts): whatever an
// encoder did to the ends, the note there has to meet itself in step.
for (const ext of ['webm', 'mp3'])
  test('a held horn comes round without a seam in ' + ext, async ({ page }) => {
    for (const [i, cycle] of cycles.entries()) {
      const data = readFileSync('public/sfx/horn-' + (i + 1) + '.' + ext).toString('base64')
      const seconds = await page.evaluate(async (data) => {
        const context = new OfflineAudioContext(1, 48000, 48000)
        return (await context.decodeAudioData(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer)).duration
      }, data)
      const [start, end] = stretch(seconds, cycle)
      const { alike, uneven } = await page.evaluate(
        async ({ data, start, end }) => {
          const context = new OfflineAudioContext(1, 48000, 48000)
          const decoded = await context.decodeAudioData(Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer)
          const wave = decoded.getChannelData(0),
            from = Math.round(start * 48000),
            on = Math.round((end - start) * 48000)
          // The 30 ms after the loop begins against the 30 ms after it ends.
          let ab = 0,
            aa = 0,
            bb = 0
          for (let j = 0; j < 1440; j++) {
            const a = wave[from + j],
              b = wave[from + on + j]
            ab += a * b
            aa += a * a
            bb += b * b
          }
          // How far the level strays through the loop, in 20 ms windows.
          const levels: number[] = []
          for (let j = from; j + 960 <= from + on; j += 960)
            levels.push(10 * Math.log10(wave.subarray(j, j + 960).reduce((s, x) => s + x * x, 0) / 960))
          return { alike: ab / Math.sqrt(aa * bb), uneven: Math.max(...levels) - Math.min(...levels) }
        },
        { data, start, end }
      )
      expect(end - start).toBeGreaterThan(0.4)
      expect(end).toBeLessThan(seconds - 0.05)
      // Opus itself changes about a fiftieth of what the two have in common.
      expect(alike).toBeGreaterThan(0.97)
      expect(uneven).toBeLessThan(2)
    }
  })
