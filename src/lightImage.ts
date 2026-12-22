import type { Texture } from 'three'

// Startup can overlap a change from mobile data to Wi-Fi. Keep the uniform
// object alive across attempts so all previously compiled materials see
// the same image. Stop after two retries if the asset stays unavailable.
export async function loadLightImage(
  target: Texture,
  loader: { loadAsync(url: string): Promise<{ image: unknown }> },
  url: string,
  wait: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
) {
  for (let i = 0; i < 3; i++) {
    try {
      const source = await loader.loadAsync(url)
      target.image = source.image
      target.needsUpdate = true
      return
    } catch (error) {
      if (i === 2) throw new Error('Unable to load ' + url, { cause: error })
      await wait(i === 0 ? 250 : 750)
    }
  }
}
