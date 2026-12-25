import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { createSim } from '../src/sim'
import { shoalBarrier } from '../src/shoalSpans'
import { shapeAt } from '../src/springsGround'
import { floors, house } from '../src/springsPlan'
import { links, nodes, springsWay, swum } from '../src/springsWay'
import { footing, reaches } from '../src/stepNet'
import type { World } from '../src/world'
import { joinZilker, unpackZilker } from '../src/zilker'

const read = (name: string) => readFileSync(new URL('../public/data/' + name, import.meta.url)),
  bin = read('zilker.bin'),
  park = await unpackZilker(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length) as ArrayBuffer),
  world = joinZilker(JSON.parse(read('world.json').toString()) as World, park),
  sim = await createSim(world, ['p'], 'runner')

/** Every half metre from the creek's bed to the gravel beach: who can stand there, who gets there, and who gets away again. */
const area = { x: -3166, z: 1130, cols: 800, rows: 344, step: 0.5 }
const spot = (k: number) => [area.x + ((k % area.cols) + 0.5) * area.step, area.z + (Math.floor(k / area.cols) + 0.5) * area.step] as const
const level = (x: number, z: number) => (sim.wet(x, z) ? -0.7 : sim.ground(x, z))
let toured: { free: Uint8Array; there: Uint8Array; back: Uint8Array } | undefined
function tour() {
  if (toured) return toured
  const n = area.cols * area.rows,
    free = new Uint8Array(n),
    high = new Float32Array(n)
  for (let k = 0; k < n; k++) {
    const [x, z] = spot(k),
      y = level(x, z)
    high[k] = y
    free[k] = Number(!sim.blocked(x, z, 0.35) && !shoalBarrier(x, z, y, 0.32))
  }
  const step = (a: number, b: number) => free[b] && !shoalBarrier(...spot(b), high[a], 0.32)
  const flood = (forth: boolean) => {
    const seen = new Uint8Array(n),
      line = [Math.floor((1150 - area.z) / area.step) * area.cols + Math.floor((-3000 - area.x) / area.step)]
    seen[line[0]] = 1
    for (const a of line)
      for (const d of [1, -1, area.cols, -area.cols]) {
        const b = a + d
        if (b < 0 || b >= n || (Math.abs(d) === 1 && Math.floor(a / area.cols) !== Math.floor(b / area.cols)) || seen[b] || !free[b] || !(forth ? step(a, b) : step(b, a))) continue
        seen[b] = 1
        line.push(b)
      }
    return seen
  }
  return (toured = { free, there: flood(true), back: flood(false) })
}
const listed = (keep: (k: number) => boolean) => {
  const out: string[] = []
  for (let k = 0; k < area.cols * area.rows; k++) if (keep(k)) out.push(spot(k).map((v) => v.toFixed(1)).join())
  return out
}

test('one can walk and swim all round the pool, and nobody is ever caught there', () => {
  const { free, there, back } = tour()
  const lost = listed((k) => !!there[k] && !back[k])
  assert.ok(lost.length === 0, `no way back from ${lost.length}: ${lost.slice(0, 12).join(' ')}`)
  // The planted round bed is behind a wall to sit on, which one can only jump.
  const shut = listed((k) => !!free[k] && !there[k] && Math.hypot(spot(k)[0] + 2952.7, spot(k)[1] - 1169.3) > 8.5)
  assert.ok(shut.length < 60, `${shut.length} never reached: ${shut.filter((_, i) => i % Math.ceil(shut.length / 12) === 0).join(' ')}`)
  // Nobody comes into the fenced spring.
  for (const f of floors.filter((o) => o.kind !== 'bed')) {
    let [all, reached] = [0, 0]
    listed((k) => {
      if (shapeAt(...spot(k))?.floor === f && free[k]) reached += Number(!!there[k]) * Math.sign(++all)
      return false
    })
    assert.ok(all > 0 && reached >= all * 0.97, `${f.id}: ${reached} of ${all}`)
  }
})

test('every step of the infected at the pool can be walked both ways', () => {
  const own = swum(sim),
    shut: string[] = []
  nodes.forEach((a, i) => {
    for (const j of links[i]) if (i < j && !(reaches(a, nodes[j], own) && reaches(nodes[j], a, own))) shut.push(`${a.x},${a.z},${a.y} to ${nodes[j].x},${nodes[j].z},${nodes[j].y}`)
  })
  assert.deepEqual(shut, [])
  assert.ok(nodes.length > 900)
})

test('one hunted anywhere at the pool is found from the car park, and from the water', () => {
  const own = swum(sim),
    goals: [string, number, number][] = [
      ['the west court', ...house(12, 11.5)], ['a shower', ...house(6, 4.4)], ['the exhibition', ...house(43, 11)], ['the drum', ...house(50, 8)], ['the south wing', ...house(48.6, 29)],
      ['the east court', ...house(72, 22)], ['its corner room', ...house(60, 14.6)], ['its south room', ...house(79, 28)], ['the north walk', -2900, 1182.6], ['the plaza', -3104, 1218], ['the upper dam', -3110.2, 1240],
      ['under the cliff', -3040, 1251.2], ['the gravel', -3102, 1245], ['the board', -2963.6, 1220.8], ['the south walk', -2900, 1220], ['the south lawn', -2870, 1280], ['the lower dam', -2825.4, 1196],
      ['the apron', -2814, 1198], ['the deep end', -2880, 1195], ['the shallow end', -3080, 1235], ['the creek', -2800, 1178],
    ]
  for (const from of [[-3000, 1146], [-2900, 1200]] as const)
    for (const [name, x, z] of goals) {
      const goal = { x, z, y: own.ground(x, z) },
        by: string[] = []
      assert.ok(!sim.blocked(x, z, 0.35) && !shoalBarrier(x, z, goal.y, 0.32), name)
      let m = { x: from[0], z: from[1], y: own.ground(from[0], from[1]) } as { x: number; y: number; z: number },
        n = 0
      for (; n < 200; n++) {
        const next = springsWay(m, goal, sim)
        if (!next) break
        by.push(next.map((v) => v.toFixed(0)).join())
        const y = footing(m, next[0], next[1], own)
        if (y === undefined) break
        m = { x: next[0], z: next[1], y }
      }
      assert.ok(Math.hypot(m.x - x, m.z - z) < 13 && reaches(m, goal, own), `${name}: at ${m.x},${m.z},${m.y} after ${n} by ${by.slice(-12).join(' ')}`)
    }
})