import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'
import * as ts from 'typescript'
import * as glyphs from '../src/glyphs'

test('no text in the bundle goes past Latin-1, which would double it in memory on a phone', () => {
  assert.deepEqual(Object.values(glyphs).join('').length, 13)
  assert.equal(glyphs.right + glyphs.dots + glyphs.bars, '\u2192\u2026\u2161')
  for (const file of readdirSync('src', { recursive: true, encoding: 'utf8' })) {
    if (!/\.(ts|json)$/.test(file)) continue
    const text = readFileSync('src/' + file, 'utf8')
     
    const wide = /[^\x00-\xff]|\\u(?!00)[\da-f]{4}|\\u\{/i
    if (!wide.test(text)) continue
    if (file.endsWith('.json')) assert.fail(`src/${file} has a character past Latin-1`)
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest)
    const visit = (node: ts.Node) => {
      if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node))
         
        assert.doesNotMatch(node.text, /[^\x00-\xff]/, `src/${file}: take the character from src/glyphs.ts`)
      ts.forEachChild(node, visit)
    }
    visit(source)
  }
})
