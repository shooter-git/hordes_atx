import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { packedModule } from '../pipeline/pack-data.mjs'
import { unpack } from '../src/unpack'

test('packed city data comes back exactly as it was written, at under half the size', () => {
  let plain = 0,
    packed = 0
  for (const name of readdirSync('src/data').filter((n) => n.endsWith('.json'))) {
    const text = readFileSync('src/data/' + name, 'utf8'),
      code = packedModule('src/data/' + name)
    if (!code) continue
    plain += text.length
    packed += code.length
    assert.deepEqual(unpack(/unpack\('(.*)'\)/.exec(code)![1]), JSON.parse(text), name)
  }
  assert.ok(plain > 5e6)
  assert.ok(packed < plain * 0.5)
})
