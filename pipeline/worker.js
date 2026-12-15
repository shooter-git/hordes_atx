/* global version, resources */
// Vite prepends the release hash and [relative path, integrity] pairs.
const scope = self.registration.scope
const prefix = 'hordes-atx:' + encodeURIComponent(scope) + ':'
const cacheName = prefix + version
const files = new Map(resources.map(([path, integrity]) => [new URL(path, scope).href, integrity]))

async function install() {
  const cache = await caches.open(cacheName)
  const entries = Array.from(files)
  try {
    // Fetch static bytes only. An incomplete upload or a full device must
    // fail installation before the current release is eligible for eviction.
    for (let i = 0; i < entries.length; i += 6) {
      const requests = entries.slice(i, i + 6).map(
        ([url, integrity]) =>
          new Request(url, {
            mode: 'same-origin',
            credentials: 'omit',
            cache: 'reload',
            redirect: 'error',
            referrerPolicy: 'no-referrer',
            integrity,
          })
      )
      // A connectivity change can cancel a whole group during installation.
      // Retry only that group, preserving the integrity check on every fetch.
      for (let attempt = 0; ; attempt++) {
        try {
          await cache.addAll(requests)
          break
        } catch (error) {
          if (attempt >= 2 || error?.name !== 'TypeError') throw error
          await new Promise((resolve) => setTimeout(resolve, 350 * (attempt + 1)))
        }
      }
    }
  } catch (error) {
    await caches.delete(cacheName)
    throw error
  }
}

self.addEventListener('install', (event) => event.waitUntil(install()))

// Let running sessions finish with their existing worker and matching files.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (
          key.startsWith(prefix) &&
          key !== cacheName &&
          /^[a-f0-9]{64}$/.test(key.slice(prefix.length))
        )
          await caches.delete(key)
      }
      await self.clients.claim()
    })()
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  const key = request.url === scope ? new URL('index.html', scope).href : request.url
  if (
    request.method !== 'GET' ||
    !files.has(key) ||
    request.headers.has('range') ||
    request.referrer.includes('?')
  )
    return
  event.respondWith(
    caches
      .match(key, { cacheName })
      .then((hit) => hit || fetch(request, { credentials: 'omit', redirect: 'error' }))
  )
})
