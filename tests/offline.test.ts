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
  'data/world.json',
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
function worker(source: string, stored: Set<string>, fail: boolean | 'transient' | 'persistent' = false) {
  const batches: Request[][] = []
  const listeners: Record<string, (event: unknown) => void> = {}
  let claimed = false
  runInNewContext(source, {
    URL,
    Request,
    setTimeout: (callback: () => void) => callback(),
    self: {
      registration: { scope },
      clients: {
        claim() {
          claimed = true
        },
      },
      addEventListener(name: string, callback: (event: unknown) => void) {
        listeners[name] = callback
      },
    },
    caches: {
      open(key: string) {
        stored.add(key)
        return {
          async addAll(batch: Request[]) {
            batches.push(batch)
            if (
              (fail === 'persistent' && batches.length >= 2) ||
              (fail === 'transient' && batches.length === 2)
            )
              throw new TypeError('Network request failed')
            if (fail === true && batches.length === 2) throw Error('quota exceeded')
          },
        }
      },
      keys: () => [...stored],
      delete: (key: string) => stored.delete(key),
      match: async (url: string, options: { cacheName: string }) => {
        assert.ok(stored.has(options.cacheName))
        return url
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
    let result: Promise<string> | undefined
    listeners.fetch({
      request: new Request(new URL(path, scope), init),
      respondWith(p: Promise<string>) {
        result = p
      },
    })
    return result
  }
  return { batches, phase, load, claimed: () => claimed }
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
  const stored = new Set<string>()
  const first = worker(source, stored)
  await first.phase('install')
  assert.ok(first.batches.every((batch) => batch.length <= 6))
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
  assert.equal(await first.load('skyline/tile.glb'), scope + 'skyline/tile.glb')
  for (const path of [
    '?debug=1',
    '?profile=1',
    'data/world.json?fresh',
    'other/index.html',
    '../index.html',
    'https://other.invalid/index.html',
  ])
    assert.equal(first.load(path), undefined)
  assert.equal(first.load('index.html', { method: 'POST' }), undefined)
  assert.equal(first.load('index.html', { headers: { Range: 'bytes=0-1' } }), undefined)
  assert.equal(first.load('data/world.json', { referrer: scope + '?debug=1' }), undefined)

  for (const path of files.filter((path) => path.startsWith('sfx/')))
    assert.equal(await first.load(path), scope + path)

  const [active] = stored
  const sibling = active.replace(encodeURIComponent(scope), encodeURIComponent(scope + 'other/'))
  stored.add(sibling)
  stored.add('unrelated')
  writeFileSync(join(dir, 'skyline/tile.glb'), 'v2')
  const updated = build()
  assert.notEqual(updated, source)
  await assert.rejects(worker(updated, stored, true).phase('install'), /quota/)
  assert.deepEqual([...stored], [active, sibling, 'unrelated'])
  const interrupted = worker(updated, stored, 'persistent')
  await assert.rejects(interrupted.phase('install'), /Network request failed/)
  assert.equal(interrupted.batches.length, 4)
  assert.deepEqual([...stored], [active, sibling, 'unrelated'])
  const next = worker(updated, stored, 'transient')
  await next.phase('install')
  assert.equal(next.batches.length, Math.ceil(files.length / 6) + 1)
  assert.deepEqual(
    next.batches[1].map((r) => [r.url, r.integrity]),
    next.batches[2].map((r) => [r.url, r.integrity])
  )
  assert.equal(stored.size, 4)
  assert.equal(next.claimed(), false)
  assert.equal(await first.load(''), scope + 'index.html')
  await next.phase('activate')
  assert.equal(stored.size, 3)
  assert.ok(!stored.has(active) && stored.has(sibling) && stored.has('unrelated'))
})
