import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import bank from '../src/data/sfx.json'
type Entry = { variants: { file: string; sha256?: string; start?: number; duration?: number }[] }
const sources: Record<string, string | Entry> = JSON.parse(
  readFileSync('pipeline/sfx-sources.json', 'utf8')
)

test('The runtime sound bank matches the recording inventory and ships both codecs', () => {
  const downloads = new Set(
    readFileSync('pipeline/sfx-downloads.tsv', 'utf8')
      .split('\n')
      .map((line) => line.split('\t')[1])
  )
  const distinct = new Set<string>()
  const intervals: { start: number; end: number }[] = []
  for (const [name, spec] of Object.entries(sources)) {
    if (typeof spec === 'string') continue
    assert.equal(bank[name as keyof typeof bank], spec.variants.length, name)
    for (const [i, part] of spec.variants.entries()) {
      if (part.file.startsWith('x/bsb-') || name.startsWith('wing-'))
        assert.ok(downloads.has(part.file.slice(2)), part.file)
      if (name.startsWith('wing-')) {
        assert.ok(part.sha256)
        assert.match(part.sha256, /^[a-f0-9]{64}$/)
        assert.equal(spec.variants.length, 3)
        assert.equal(part.file, name === 'wing-wind' ? 'x/bsb-' + (1450 + i) + '.ogg' : 'x/fs-874504.mp3')
        if (name !== 'wing-wind') {
          assert.ok(part.start && part.duration)
          const start = part.start,
            end = start + part.duration
          for (const prior of intervals)
            assert.ok(prior.end <= start || prior.start >= end, 'overlapping paraglider excerpts')
          intervals.push({ start, end })
        }
      }
      const key: string = name + (spec.variants.length > 1 ? '-' + (i + 1) : '')
      for (const ext of ['mp3', 'webm']) {
        const file: string = 'public/sfx/' + key + '.' + ext
        const bytes: Buffer = readFileSync(file)
        assert.ok(bytes.length > 100, file)
        if (name.startsWith('wing-')) {
          const digest = createHash('sha256').update(bytes).digest('hex')
          assert.ok(!distinct.has(digest), file)
          distinct.add(digest)
          assert.equal(
            bytes.subarray(0, ext === 'mp3' ? 3 : 4).toString('hex'),
            ext === 'mp3' ? '494433' : '1a45dfa3'
          )
        }
      }
    }
  }
  assert.equal(Object.keys(bank).length, Object.keys(sources).filter((k) => !k.startsWith('_')).length)
})
