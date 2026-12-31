import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const css = readFileSync('src/style.css', 'utf8'),
  host = readFileSync('src/ats/host.ts', 'utf8')

test('Inside All the Spaces the picture fills an iPhone, behind the clock too', () => {
  assert.match(host, /connect\(\{.*underStatusBar: true/)
})

test('Words and buttons keep clear of the clock and the home bar in both builds', () => {
  // The app says where they are (--portal-safe-*); on its own the browser does.
  for (const [short, side] of [
    ['t', 'top'],
    ['r', 'right'],
    ['b', 'bottom'],
    ['l', 'left'],
  ])
    assert.ok(
      css.includes(`--safe-${short}: var(--portal-safe-${side}, env(safe-area-inset-${side}, 0px));`),
      `--safe-${short} takes what the app says`
    )
  // Anywhere else, env() alone would miss what the app says.
  const alone = css
    .split('\n')
    .filter((line) => line.includes('env(safe-area-inset') && !/^\s*--safe-[trbl]: /.test(line))
  assert.deepEqual(alone, [])
  // The app's own button is beside the notch when the phone is on its side.
  assert.match(host, /#top,[^{]*\{left:max\(3vw,var\(--safe-l\) \+ 64px\)/)
})
