import assert from 'node:assert/strict'
import test from 'node:test'
import { PostGrid, type Post } from '../src/postGrid'

test('a packed square gives back its own trunks and posts, in the order they came', () => {
  const list: Post[] = []
  for (let i = 0; i < 9000; i++) {
    const x = ((i * 7919) % 20011) / 10 - 1000.05,
      z = ((i * 104729) % 19997) / 10 - 999.9
    list.push(i % 3 ? { x, y: i / 7, z, r: 0.08 } : { x, y: i / 7, z, r: 0.3, h: 8 + i / 1e4, w: 2.3 })
  }
  const squares = new Map<number, Post[]>()
  for (const p of list) {
    const k = Math.floor(p.x / 8 + 4096) * 8192 + Math.floor(p.z / 8 + 4096)
    squares.set(k, [...(squares.get(k) ?? []), p])
  }
  assert.ok(squares.size > 2048)
  const grid = new PostGrid(list)
  // Twice, as squares are dropped and unpacked again on the way.
  for (let i = 0; i < 2; i++) for (const [k, own] of squares) assert.deepEqual(grid.near(k), own)
  assert.deepEqual(grid.near(1), [])
  assert.deepEqual(new PostGrid().near(1), [])
})
