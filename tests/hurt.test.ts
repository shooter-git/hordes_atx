import assert from 'node:assert/strict'
import test from 'node:test'

// What being hurt lays over the picture (src/hurt.ts), read off the elements it makes.
type El = { id: string; innerHTML: string; style: Record<string, string> & { setProperty(): void }; kids: El[]; after(el: El): void; append(el: El): void; classList: { toggle(): void } }
const made: Record<string, El> = {}
const element = (): El => {
  const el: El = {
    id: '', innerHTML: '', kids: [], classList: { toggle() {} },
    style: Object.assign({} as Record<string, string>, { setProperty() {} }) as El['style'],
    after: (next) => void (made[next.id] = next),
    append: (child) => void el.kids.push(child),
  }
  return el
}
for (const id of ['blood', 'hud', 'world']) made[id] = element()
Object.assign(globalThis, {
  document: Object.assign(new EventTarget(), { querySelector: (s: string) => made[s.slice(1)], getElementById: (s: string) => made[s], createElement: element }),
  matchMedia: () => ({ matches: false }),
  localStorage: { getItem: () => null, setItem() {} },
})
const { hurt } = await import('../src/hurt')
const { dying, nerves } = await import('../src/nerves')
const shown = (id: string) => +(made[id].style.opacity ?? 0)
/** The most each came to in a second and a half of blows from four sides. */
function struck(motion: number) {
  for (let i = 0; i < 120; i++) hurt(1 / 60)
  nerves.motion = motion
  let marks = 0,
    red = 0
  for (let i = 0; i < 90; i++) {
    if (i % 20 === 0) nerves.marks.push({ bearing: (i / 20) * 1.5, power: 1 })
    hurt(1 / 60)
    marks = Math.max(marks, made.claws.kids.filter((el) => +el.style.opacity > 0.5).length)
    red = Math.max(red, shown('smear'))
  }
  nerves.motion = 1
  return { marks, red }
}

test('Whoever turns the shake down gets fewer marks and less red, and at Off no marks at all', () => {
  const full = struck(1),
    less = struck(0.4),
    off = struck(0)
  assert.ok(full.marks > 2 && full.red > 0.6, JSON.stringify(full))
  assert.ok(less.marks === 2 && less.red < 0.6 * full.red, JSON.stringify(less))
  // Which side it came from is still to be seen.
  assert.ok(off.marks === 0 && off.red > 0.1 && off.red < 0.3, JSON.stringify(off))
})

test('At night the edges stay open for what stands there, and red carries the warning', () => {
  for (let i = 0; i < 120; i++) hurt(1 / 60)
  const near = (dim: number, pulse = 0) => {
    Object.assign(nerves, { weak: 1, pound: 1, pulse, dim })
    hurt(1 / 60)
    return { edges: shown('blood'), glow: shown('glow') }
  }
  const day = near(0),
    night = near(1),
    beat = near(1, 1)
  assert.ok(day.edges > 0.75 && day.glow === 0)
  assert.ok(night.edges < 0.32 && night.glow > 0.5)
  assert.ok(beat.glow > night.glow + 0.2)
  // The last moments: the face over them is seen before it goes black.
  nerves.ending = { t: 2.3 } as NonNullable<typeof nerves.ending>
  assert.ok(near(1).edges < 0.2 && nerves.dark === 0)
  assert.ok(near(0).edges > 0.8 && nerves.dark > 0.2)
  nerves.ending.t = dying.black
  assert.equal(near(1).glow, 0)
  assert.equal(nerves.dark, 1)
  nerves.reset()
  nerves.dim = 0
})
