import test from 'node:test'
import assert from 'node:assert/strict'
import { Texture } from 'three'
import { loadLightImage } from '../src/lightImage'
test('a failed lighting request recovers into the existing texture and preserves its orientation', async () => {
  const target = new Texture()
  target.flipY = false
  const source = new Texture()
  source.image = { width: 2048, height: 2048 }
  const waits: number[] = []
  let count = 0
  await loadLightImage(
    target,
    {
      async loadAsync(url) {
        assert.equal(url, 'surfaces/lighting0.png')
        if (++count < 3) throw Error('interrupted')
        return source
      },
    },
    'surfaces/lighting0.png',
    async (ms) => {
      waits.push(ms)
    }
  )
  assert.equal(target.image, source.image)
  assert.equal(target.version, 1)
  assert.equal(target.flipY, false)
  assert.deepEqual(waits, [250, 750])
})
test('an absent lighting atlas fails after three attempts without uploading empty data', async () => {
  const target = new Texture()
  let count = 0
  await assert.rejects(
    loadLightImage(
      target,
      {
        async loadAsync() {
          count++
          throw Error('missing')
        },
      },
      'absent.png',
      async () => {}
    ),
    /Unable to load absent.png/
  )
  assert.equal(count, 3)
  assert.equal(target.version, 0)
})
