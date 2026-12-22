import { expect, test } from '@playwright/test'
import { buildSync } from 'esbuild'
import { readFileSync } from 'node:fs'
import type { Sound } from '../src/audio'
const bank: Record<string, number> = JSON.parse(readFileSync('src/data/sfx.json', 'utf8'))

test('recorded effects decode in both formats and play every variant in rotation', async ({ page }) => {
  const client = buildSync({
    entryPoints: ['src/audio.ts'],
    define: { 'import.meta.env': '{}' },
    bundle: true,
    write: false,
    format: 'iife',
    globalName: 'client',
  })
  await page.addScriptTag({ content: client.outputFiles[0].text })
  for (const ext of ['webm', 'mp3']) {
    const files: Record<string, string> = {}
    for (const [key, n] of Object.entries(bank)) {
      if (key.startsWith('ambience-')) continue
      for (let i = 1; i <= n; i++) {
        const file = key + (n > 1 ? '-' + i : '') + '.' + ext
        files[file] = readFileSync('public/sfx/' + file).toString('base64')
      }
    }
    const result = await page.evaluate(
      async ({ ext, files }) => {
        type Mixer = {
          clips: Map<string, AudioBuffer[]>
          pick(key: string): AudioBuffer
        }
        const { Sound } = (
          window as unknown as { client: { Sound: typeof import('../src/audio').Sound } }
        ).client
        const requests: string[] = []
        HTMLMediaElement.prototype.canPlayType = () => (ext === 'webm' ? 'probably' : '')
        window.fetch = async (url) => {
          const file = String(url).split('/').pop()!
          requests.push(file)
          const bytes = files[file]
          if (!bytes) return new Response(null, { status: 404 })
          return new Response(
            Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0)),
            { headers: { 'Content-Type': file.endsWith('mp3') ? 'audio/mpeg' : 'audio/webm' } }
          )
        }
        const sound: Sound = new Sound()
        sound.mute(true)
        sound.prefetch()
        sound.start()
        await sound.loaded
        const mixer = sound as unknown as Mixer
        const c = sound.context!
        // A successful decode can still yield an empty take or a bad edit.
        const decoded: Record<string, number> = {}
        let bytes = 0
        for (const [name, buffers] of mixer.clips) {
          decoded[name] = buffers.length
          // Exercise the runtime picker from a random starting position.
          const cycle = Array.from(buffers, () => mixer.pick(name))
          if (new Set(cycle).size !== buffers.length || mixer.pick(name) !== cycle[0]) {
            throw Error('Missing or repeated variant in ' + name)
          }
          for (const [take, buffer] of buffers.entries()) {
            const samples = buffer.getChannelData(0)
            bytes += samples.byteLength
            let energy = 0
            for (const value of samples) energy += value * value
            if (
              buffer.numberOfChannels !== 1 ||
              !Number.isFinite(energy) ||
              energy <= samples.length * 1e-8
            ) {
              throw Error('Invalid or silent ' + name + ' take ' + (take + 1) + ' in ' + ext)
            }
          }
        }
        await c.close()
        return { decoded, requests, bytes, sampleRate: c.sampleRate }
      },
      { ext, files }
    )
    const clips = Object.fromEntries(Object.entries(bank).filter(([k]) => !k.startsWith('ambience-')))
    console.log({ codec: ext, decodedBytes: result.bytes, sampleRate: result.sampleRate })
    expect(result.decoded).toEqual(clips)
    // The soundtrack asks for its list of songs too, and for no song when there's no list.
    expect(result.requests.sort()).toEqual([...Object.keys(files), 'music.json'].sort())
  }
})
