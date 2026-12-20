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
    docs('paramotor-audio'),
    docs('gorger-recordings'),
    docs('voice-recordings'),
    docs('reload-recordings'),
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
    for (const [i, take] of sources[name].variants.entries()) {
      const file = name + (n > 1 ? '-' + (i + 1) : '')
      for (const ext of ['webm', 'mp3']) exported.push(file + '.' + ext)
      const path = take.file
      const number = path.match(/^x\/bsb-(\d{4})\.ogg$/)?.[1]
      const sample = path.match(/^x\/fs-(\d+)\.mp3$/)?.[1]
      if (sample || number) used.add(path.slice(2))
      if (number) {
        assert.ok(bsb.includes('-s' + number + '.html)'), path)
        assert.ok(downloads.get(path.slice(2))?.startsWith('https://bigsoundbank.com/'), path)
      } else if (sample) {
        assert.ok(recordings.includes('/sounds/' + sample + '/'), path)
        assert.ok(downloads.get(path.slice(2))?.startsWith('https://cdn.freesound.org/'), path)
        assert.match(take.sha256 ?? '', /^[0-9a-f]{64}$/)
      } else {
        assert.match(path, /^x\/firearms\/Prepared SFX Library\//)
      }
    }
  }
  assert.deepEqual(
    [...downloads.keys()].sort(),
    [...used].sort()
  )
  assert.deepEqual(readdirSync('public/sfx').sort(), exported.sort())
})

test('Gasoline, heavy engine, wheel and saw loops use separate cuts of each pinned recording', () => {
  for (const key of ['engine', 'engine-heavy', 'bike', 'chainsaw']) {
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
