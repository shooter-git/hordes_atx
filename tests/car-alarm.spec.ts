import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import bank from '../src/data/sfx.json' with { type: 'json' }
import sources from '../pipeline/sfx-sources.json' with { type: 'json' }

const key = 'car-alarm'
const spec = sources[key]
const expected = [
  { source: 150981, pulses: 9, period: 0.5002 },
  { source: 54086, pulses: 2, period: 1.54 },
  { source: 51747, pulses: 3, period: 0.66 },
]

for (const ext of ['webm', 'mp3']) {
  test('car alarms retain measured horn timing across the loop seam in ' + ext, async ({ page }) => {
    const downloads = readFileSync('pipeline/sfx-downloads.tsv', 'utf8')
    expect(bank[key]).toBe(expected.length)
    expect(spec.variants).toHaveLength(expected.length)
    expect(spec.loop).toBe(true)
    for (const [i, { source, pulses, period }] of expected.entries()) {
      const v = spec.variants[i]
      expect(v.file).toBe('x/fs-' + source + '.mp3')
      expect(v.sha256).toMatch(/^[\da-f]{64}$/)
      expect(downloads).toContain('\t' + v.file.slice(2) + '\thttps://cdn.freesound.org/previews/')
      const encoded = readFileSync('public/sfx/' + key + '-' + (i + 1) + '.' + ext)
      const audio = await page.evaluate(async (data) => {
        const context = new OfflineAudioContext(1, 48000, 48000)
        const decoded = await context.decodeAudioData(
          Uint8Array.from(atob(data), (c) => c.charCodeAt(0)).buffer
        )
        const wave = decoded.getChannelData(0)
        const onsets: number[] = []
        let sum = 0,
          active = false
        // Detect the attack in 10 ms windows. Use hysteresis to ignore ringing between blasts.
        for (let j = 0; j + 480 <= wave.length; j += 480) {
          const power = wave.subarray(j, j + 480).reduce((s, x) => s + x * x, 0)
          const rms = Math.sqrt(power / 480)
          if (!active && rms > 0.045) onsets.push(j / 48000)
          if (rms > 0.045) active = true
          if (rms < 0.02) active = false
          sum += power
        }
        return { onsets, duration: decoded.duration, rms: 10 * Math.log10(sum / wave.length) }
      }, encoded.toString('base64'))
      expect(audio.onsets).toHaveLength(pulses)
      expect(Math.abs(audio.rms - spec.rms - v.gain)).toBeLessThan(0.65)
      // Some WebKit decoders retain up to two 24 ms MPEG frames of silence.
      // Bound that separately, then check the underlying cadence within two 10 ms windows.
      const edited = v.duration - spec.crossfade
      const padding = audio.duration - edited
      expect(padding).toBeGreaterThan(-0.002)
      expect(padding).toBeLessThan(ext === 'mp3' ? 0.049 : 0.002)
      const next = [...audio.onsets.slice(1), audio.onsets[0] + edited]
      for (const [j, t] of next.entries())
        expect(Math.abs(t - audio.onsets[j] - period)).toBeLessThan(0.021)
    }
  })
}
