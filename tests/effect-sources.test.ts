import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import bank from '../src/data/sfx.json'

type Take = { file: string; start?: number; duration?: number; sha256?: string }
const sources = JSON.parse(readFileSync('pipeline/sfx-sources.json', 'utf8')) as Record<
  string,
  { variants: Take[] }
>
const docs = (name: string) => readFileSync('docs/' + name + '.md', 'utf8')

test('All installed effects match the bank and have a reviewed source', () => {
  const bsb = docs('effect-sources')
  const recordings = [
    docs('car-alarm-recordings'),
    docs('music-recordings'),
    docs('paramotor-audio'),
    docs('gorger-recordings'),
    docs('voice-recordings'),
    docs('reload-recordings'),
    docs('district-audio'),
    docs('shot-recordings'),
    docs('vehicle-recordings'),
  ].join('\n')
  const downloads = new Map(
    readFileSync('pipeline/sfx-downloads.tsv', 'utf8')
      .split('\n')
      .filter((line) => line && !line.startsWith('#'))
      .map((line) => {
        const [, file, url] = line.split('\t')
        return [file, url]
      })
  )
  const exported: string[] = []
  const used = new Set<string>()
  for (const [name, n] of Object.entries(bank)) {
    assert.equal(sources[name].variants.length, n, name)
    assert.ok(n >= 3, name)
    for (const [i, take] of sources[name].variants.entries()) {
      const file = name + (n > 1 ? '-' + (i + 1) : '')
      for (const ext of ['webm', 'mp3']) exported.push(file + '.' + ext)
      const path = take.file
      const number = path.match(/^x\/bsb-(\d{4})\.(?:ogg|wav)$/)?.[1]
      const sample = path.match(/^x\/fs-(\d+)\.mp3$/)?.[1]
      const film = /^x\/(sse|usc)-[a-z0-9-]+\.flac$/.test(path)
      if (sample || number || film) used.add(path.slice(2))
      if (number) {
        assert.ok(bsb.includes('-s' + number + '.html)'), path)
        assert.ok(downloads.get(path.slice(2))?.startsWith('https://bigsoundbank.com/'), path)
      } else if (sample) {
        assert.ok(recordings.includes('/sounds/' + sample + '/'), path)
        assert.ok(downloads.get(path.slice(2))?.startsWith('https://cdn.freesound.org/'), path)
        assert.match(take.sha256 ?? '', /^[0-9a-f]{64}$/)
      } else if (film) {
        const item = downloads.get(path.slice(2))?.match(/^https:\/\/archive\.org\/download\/(\w+)\//)?.[1]
        assert.ok(item && docs('impact-recordings').includes('https://archive.org/details/' + item + ')'), path)
        assert.match(take.sha256 ?? '', /^[0-9a-f]{64}$/)
      } else if (/^x\/sfx100v2_\w+\.ogg$/.test(path)) {
        // From a pack, which docs/sound.md names.
        assert.ok(bsb.includes(path.slice(2, -4)), path)
        assert.match(take.sha256 ?? '', /^[0-9a-f]{64}$/)
      } else {
        assert.match(path, /^x\/firearms\/Prepared SFX Library\//)
      }
    }
  }
  assert.deepEqual([...downloads.keys()].sort(), [...used].sort())
  assert.deepEqual(readdirSync('public/sfx').sort(), exported.sort())
})

test('Saw loops use separate cuts of one pinned recording', () => {
  for (const key of ['chainsaw']) {
    const variants = sources[key].variants
    assert.equal(variants.length, 3)
    let end = 0
    for (const take of variants.slice().sort((a, b) => a.start! - b.start!)) {
      assert.ok(take.duration && take.duration >= 4)
      assert.ok(take.start && take.start >= end)
      assert.match(take.sha256 ?? '', /^[0-9a-f]{64}$/)
      assert.equal(take.sha256, variants[0].sha256)
      end = take.start + take.duration
    }
  }
})

test('A sustained burn never loops the ignition transient', () => {
  const flashes = sources.fire.variants
  const beds = sources['fire-loop'].variants
  assert.equal(beds.length, 3)
  assert.equal(new Set(beds.map((v) => v.file)).size, 3)
  for (const bed of beds) {
    const start = flashes.find((v) => v.file === bed.file)
    assert.ok(start?.duration && bed.start && bed.duration)
    assert.ok(bed.start >= (start.start ?? 0) + start.duration)
    assert.ok(bed.duration >= 4)
    assert.match(bed.sha256 ?? '', /^[0-9a-f]{64}$/)
    assert.equal(bed.sha256, start.sha256)
  }
})

test('Every take has its own source interval, including across sound groups', () => {
  const used = new Map<string, { start: number; end: number; name: string }[]>()
  for (const key of Object.keys(bank)) {
    // One brook of nine seconds makes all three of the creek's takes.
    if (key === 'ambience-creek') continue
    for (const [index, take] of sources[key].variants.entries()) {
      const start = take.start ?? 0
      const end = start + (take.duration ?? Infinity)
      const name = key + '-' + (index + 1)
      assert.ok(start >= 0 && end > start)
      const prior = used.get(take.file) ?? []
      for (const other of prior) {
        assert.ok(
          other.end <= start + 1e-6 || end <= other.start + 1e-6,
          name + ' overlaps ' + other.name
        )
      }
      prior.push({ start, end, name })
      used.set(take.file, prior)
    }
  }
})
