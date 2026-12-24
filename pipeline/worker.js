/* global version, resources */
// Vite prepends the release hash and [relative path, integrity] pairs.
const scope = self.registration.scope
const prefix = 'hordes-atx:' + encodeURIComponent(scope) + ':'
const cacheName = prefix + version
const files = new Map(resources.map(([path, integrity]) => [new URL(path, scope).href, integrity]))

// What the menu needs. Installation saves only this, so an update is ready
// within seconds even on a phone that can't hold the old build open for long,
// and takes over once every page of the old one is closed. The other 100 MB
// follow a few files at a time, when the page asks.
const shell = /^(?:index\.html|manifest\.webmanifest|assets\/.+)$/
const checked = ([url, integrity]) =>
  new Request(url, {
    mode: 'same-origin',
    credentials: 'omit',
    cache: 'reload',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
    integrity,
  })

async function save(cache, entries, size) {
  for (let i = 0; i < entries.length; i += size) {
    const requests = entries.slice(i, i + size).map(checked)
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
}

async function install() {
  const cache = await caches.open(cacheName)
  try {
    // An incomplete upload or a full device must fail installation, and leave
    // the current release as it was.
    await save(cache, Array.from(files).filter(([url]) => shell.test(url.slice(scope.length))), 6)
  } catch (error) {
    await caches.delete(cacheName)
    throw error
  }
}

const older = async () =>
  (await caches.keys()).filter(
    (key) => key.startsWith(prefix) && key !== cacheName && /^[a-f0-9]{64}$/.test(key.slice(prefix.length))
  )

async function clear() {
  for (const key of await older()) await caches.delete(key)
}

// Save the next few files the cache lacks. The previous release goes only
// when this one is complete and no page still runs on it. Returns how many
// are left.
async function more() {
  const cache = await caches.open(cacheName)
  const kept = new Set((await cache.keys()).map((r) => r.url))
  const missing = Array.from(files).filter(([url]) => !kept.has(url))
  await save(cache, missing.slice(0, 4), 2)
  if (missing.length <= 4 && !self.registration.waiting) await clear()
  return Math.max(0, missing.length - 4)
}

self.addEventListener('install', (event) => event.waitUntil(install()))
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName)
      if ((await cache.keys()).length >= files.size) await clear()
      await self.clients.claim()
    })()
  )
)
self.addEventListener('message', (event) => {
  if (event.data !== 'save') return
  const [port] = event.ports
  event.waitUntil(
    more().then(
      (left) => port.postMessage({ left }),
      () => port.postMessage({ failed: true })
    )
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  // An invitation's room code follows a #: the page is the same one.
  const [url] = request.url.split('#')
  const key = url === scope ? new URL('index.html', scope).href : url
  // A page of the previous release, still open, asks for its own code.
  if (request.method === 'GET' && !files.has(key) && key.startsWith(scope + 'assets/'))
    return event.respondWith(
      older().then(async (keys) => {
        for (const cacheName of keys) {
          const hit = await caches.match(key, { cacheName })
          if (hit) return hit
        }
        return fetch(request)
      })
    )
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
