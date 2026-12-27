/* global version, resources */
// Vite prepends the release hash and [relative path, integrity] pairs.
const scope = self.registration.scope
const prefix = 'hordes-atx:' + encodeURIComponent(scope) + ':'
const cacheName = prefix + version
const files = new Map(resources.map(([path, integrity]) => [new URL(path, scope).href, integrity]))

// What the menu needs. Installation saves only this, so an update is ready
// within seconds even on a phone that can't hold the old build open for long.
// It takes over once every page of the old one is closed, or sooner, when a
// page on its main menu asks. The other 100 MB follow a few files at a time.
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

const older = async () =>
  (await caches.keys()).filter(
    (key) => key.startsWith(prefix) && key !== cacheName && /^[a-f0-9]{64}$/.test(key.slice(prefix.length))
  )

// Most of a release is the same as the one before: a file this device has
// already, byte for byte, is not downloaded again.
async function reuse(cache, [url, integrity]) {
  for (const cacheName of await older()) {
    const hit = await caches.match(url, { cacheName })
    if (!hit) continue
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await hit.clone().arrayBuffer()))
    if ('sha256-' + btoa(String.fromCharCode(...digest)) !== integrity) continue
    await cache.put(url, hit.clone())
    return hit
  }
}

async function save(cache, wanted, size) {
  const entries = []
  for (const entry of wanted) if (!(await reuse(cache, entry))) entries.push(entry)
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

// Every page of the game that is open, whichever release it runs.
const pages = async () =>
  (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).filter((page) =>
    page.url.startsWith(scope)
  )

// A page that was open when this release took over may still need the old one.
async function clear() {
  if ((await pages()).length > 1) return
  for (const key of await older()) await caches.delete(key)
}

// A page on its main menu asks for this release now. Not while another is in
// view: somebody may be playing there, in front of the one that asks. One left
// in the background goes on with the files of its own release.
async function take(asking) {
  if ((await pages()).some((page) => page.id !== asking && page.visibilityState === 'visible')) return false
  await self.skipWaiting()
  return true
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
  const [port] = event.ports
  if (event.data === 'take')
    return event.waitUntil(
      take(event.source.id).then(
        (taken) => port.postMessage({ taken }),
        () => port.postMessage({ failed: true })
      )
    )
  if (event.data !== 'save') return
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
    (async () => {
      const hit = await caches.match(key, { cacheName })
      if (hit) return hit
      const same = await reuse(await caches.open(cacheName), [key, files.get(key)]).catch(() => undefined)
      return same || fetch(request, { credentials: 'omit', redirect: 'error' })
    })()
  )
})
