import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import bank from '../src/data/sfx.json'
import { writeWorker } from '../vite.config'

const scope = 'https://games.invalid/austin/'
const files = [
  'index.html',
  'manifest.webmanifest',
  'icon-192.png',
  'favicon.svg',
  'assets/main.js',
  'assets/text.woff2',
  'assets/main.css',
  'basis/basis_transcoder.wasm',
  'data/world.bin',
  'skyline/manifest.json',
  'skyline/tile.glb',
  'surfaces/walls.ktx2',
  'credits.txt',
  ...Object.entries(bank).flatMap(([key, count]) =>
    Array.from({ length: count }, (_, i) => (count > 1 ? key + '-' + (i + 1) : key)).flatMap((name) =>
      ['webm', 'mp3'].map((ext) => 'sfx/' + name + '.' + ext)
    )
  ),
]

// Run the built classic worker against isolated CacheStorage doubles.
// `stored`: each cache's files by address. `disk`: what the server has.
type Stored = Map<string, Map<string, string>>
const hit = (url: string, body: string) => ({
  url,
  clone: () => hit(url, body),
  arrayBuffer: async () => new TextEncoder().encode(body).buffer,
})
function worker(source: string, stored: Stored, fail: boolean | 'transient' | 'persistent' = false, disk: (url: string) => string = () => 'v1') {
  const batches: Request[][] = []
  // The first one does the asking.
  const open = [{ id: 'a', url: scope, visibilityState: 'visible' }]
  let skipped = false
  const registration: { scope: string; waiting?: object } = { scope }
  const listeners: Record<string, (event: unknown) => void> = {}
  let claimed = false
  runInNewContext(source, {
    URL,
    Request,
    crypto: globalThis.crypto,
    btoa,
    Uint8Array,
    setTimeout: (callback: () => void) => callback(),
    self: {
      async skipWaiting() {
        skipped = true
      },
      registration,
      clients: {
        claim() {
          claimed = true
        },
        matchAll: async () => open,
      },
      addEventListener(name: string, callback: (event: unknown) => void) {
        listeners[name] = callback
      },
    },
    caches: {
      open(key: string) {
        if (!stored.has(key)) stored.set(key, new Map())
        const urls = stored.get(key)!
        return {
          keys: async () => [...urls.keys()].map((url) => ({ url })),
          async put(url: string, a: ReturnType<typeof hit>) {
            urls.set(url, new TextDecoder().decode(await a.arrayBuffer()))
          },
          async addAll(batch: Request[]) {
            batches.push(batch)
            if (
              (fail === 'persistent' && batches.length >= 1) ||
              (fail === 'transient' && batches.length === 1)
            )
              throw new TypeError('Network request failed')
            if (fail === true && batches.length === 1) throw Error('quota exceeded')
            for (const req of batch) urls.set(req.url, disk(req.url))
          },
        }
      },
      keys: () => [...stored.keys()],
      delete: (key: string) => stored.delete(key),
      match: async (url: string, options: { cacheName: string }) => {
        const body = stored.get(options.cacheName)!.get(url)
        return body === undefined ? undefined : hit(url, body)
      },
    },
  })
  function phase(name: string) {
    let done: Promise<void> | undefined
    listeners[name]({
      waitUntil(value: Promise<void>) {
        done = value
      },
    })
    assert.ok(done)
    return done
  }
  function load(path: string, init?: RequestInit) {
    let result: Promise<{ url: string }> | undefined
    listeners.fetch({
      request: new Request(new URL(path, scope), init),
      respondWith(p: Promise<{ url: string }>) {
        result = p
      },
    })
    return result?.then((a) => a.url)
  }
  // One message, as src/install.ts sends them.
  async function ask(data: string) {
    let answer: { left?: number; failed?: boolean; taken?: boolean } | undefined, done: Promise<void> | undefined
    listeners.message({
      data,
      source: open[0],
      ports: [{ postMessage: (m: typeof answer) => (answer = m) }],
      waitUntil: (value: Promise<void>) => (done = value),
    })
    await done
    return answer!
  }
  const save = () => ask('save')
  return { batches, open, phase, load, save, take: () => ask('take'), claimed: () => claimed, skipped: () => skipped, registration }
}

test('standalone worker installs exact project assets and preserves the last complete build', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'atx-worker-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const file of [
    ...files,
    'debug.html',
    'sfx/unused.raw',
    'assets/main.js.map',
    'other/index.html',
    '.private.png',
  ]) {
    mkdirSync(join(dir, file, '..'), { recursive: true })
    writeFileSync(join(dir, file), 'v1')
  }
  function build() {
    writeWorker(dir)
    return readFileSync(join(dir, 'sw.js'), 'utf8')
  }
  const source = build()
  assert.equal(build(), source)
  const stored: Stored = new Map()
  const first = worker(source, stored)
  await first.phase('install')
  // Installing takes only what the menu needs, so an update is ready in
  // seconds. It never takes over a page still open on the previous release.
  const menu = files.filter((file) => /^(index\.html|manifest\.webmanifest|assets\/)/.test(file))
  assert.deepEqual(first.batches.flat().map((r) => r.url).sort(), menu.map((file) => scope + file).sort())
  assert.equal(first.skipped(), false)
  // The rest follows two files at a time, four for each message.
  let left = files.length - menu.length
  while (left) {
    const answer = await first.save()
    assert.equal(answer.left, Math.max(0, left - 4))
    left = answer.left!
  }
  assert.ok(first.batches.slice(1).every((batch) => batch.length <= 2))
  const requests = first.batches.flat()
  assert.deepEqual(requests.map((r) => r.url).sort(), files.map((file) => scope + file).sort())
  for (const req of requests) {
    assert.equal(req.credentials, 'omit')
    assert.equal(req.mode, 'same-origin')
    assert.equal(req.redirect, 'error')
    assert.match(req.integrity, /^sha256-/)
  }
  await first.phase('activate')
  assert.ok(first.claimed())
  assert.equal(await first.load(''), scope + 'index.html')
  assert.equal(await first.load('#join=ABCD2345'), scope + 'index.html')
  assert.equal(await first.load('skyline/tile.glb'), scope + 'skyline/tile.glb')
  for (const path of [
    '?debug=1',
    '?profile=1',
    'data/world.bin?fresh',
    'other/index.html',
    '../index.html',
    'https://other.invalid/index.html',
  ])
    assert.equal(first.load(path), undefined)
  assert.equal(first.load('index.html', { method: 'POST' }), undefined)
  assert.equal(first.load('index.html', { headers: { Range: 'bytes=0-1' } }), undefined)
  assert.equal(first.load('data/world.bin', { referrer: scope + '?debug=1' }), undefined)

  for (const path of files.filter((path) => path.startsWith('sfx/')))
    assert.equal(await first.load(path), scope + path)

  const [active] = stored.keys()
  const sibling = active.replace(encodeURIComponent(scope), encodeURIComponent(scope + 'other/'))
  stored.set(sibling, new Map())
  stored.set('unrelated', new Map())
  for (const file of ['index.html', 'skyline/tile.glb']) writeFileSync(join(dir, file), 'v2')
  const disk = (url: string) => readFileSync(join(dir, url.slice(scope.length)), 'utf8')
  const updated = build()
  assert.notEqual(updated, source)
  await assert.rejects(worker(updated, stored, true).phase('install'), /quota/)
  assert.deepEqual([...stored.keys()], [active, sibling, 'unrelated'])
  const interrupted = worker(updated, stored, 'persistent')
  await assert.rejects(interrupted.phase('install'), /Network request failed/)
  assert.equal(interrupted.batches.length, 3)
  assert.deepEqual([...stored.keys()], [active, sibling, 'unrelated'])
  const next = worker(updated, stored, 'transient', disk)
  await next.phase('install')
  assert.equal(next.batches.length, 2)
  assert.deepEqual(
    next.batches[0].map((r) => [r.url, r.integrity]),
    next.batches[1].map((r) => [r.url, r.integrity])
  )
  assert.equal(stored.size, 4)
  assert.equal(next.claimed(), false)
  assert.equal(await first.load(''), scope + 'index.html')
  // The previous release stays whole while a page is still open on it, even
  // once this one is complete.
  next.registration.waiting = {}
  while ((await next.save()).left);
  assert.equal(stored.size, 4)
  // Only what changed was downloaded: the page once cut off, then the tile.
  assert.equal(next.batches.map((b) => b.map((r) => r.url.slice(scope.length)).join()).join(' '), 'index.html index.html skyline/tile.glb')
  assert.equal(stored.get([...stored.keys()].at(-1)!)!.size, files.length)
  // It takes over when the only page in view asks, not over another one.
  next.open.push({ id: 'b', url: scope + 'index.html', visibilityState: 'visible' })
  assert.deepEqual({ ...(await next.take()) }, { taken: false })
  // Nor from behind it, where the one asking is not in view itself.
  next.open[0].visibilityState = 'hidden'
  assert.deepEqual({ ...(await next.take()) }, { taken: false })
  assert.equal(next.skipped(), false)
  next.open[1].visibilityState = 'hidden'
  assert.deepEqual({ ...(await next.take()) }, { taken: true })
  assert.ok(next.skipped())
  delete next.registration.waiting
  // The page left in the background still has the files of its own release.
  await next.phase('activate')
  assert.equal(stored.size, 4)
  next.open.pop()
  await next.phase('activate')
  assert.equal(stored.size, 3)
  assert.ok(!stored.has(active) && stored.has(sibling) && stored.has('unrelated'))
})

test('A new release that took over before it was complete keeps the previous one until it is', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'atx-worker-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  for (const file of files) {
    mkdirSync(join(dir, file, '..'), { recursive: true })
    writeFileSync(join(dir, file), 'v1')
  }
  writeWorker(dir)
  const stored: Stored = new Map()
  const next = worker(readFileSync(join(dir, 'sw.js'), 'utf8'), stored)
  await next.phase('install')
  const [own] = stored.keys(),
    previous = own.slice(0, -64) + 'a'.repeat(64)
  stored.set(previous, new Map([[scope + 'assets/previous.js', 'old']]))
  await next.phase('activate')
  assert.ok(stored.has(previous))
  assert.equal(await next.load('assets/previous.js'), scope + 'assets/previous.js')
  while ((await next.save()).left);
  assert.deepEqual([...stored.keys()], [own])
})
