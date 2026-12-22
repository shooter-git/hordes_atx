// Walk every five-metre step on and beside I-35 once, with the game's own
// rules for walls, barriers, columns, kerbs and buildings, and store which can
// be made. src/freewayRoute.ts reads the result. Run after any change to the
// freeway's surfaces, its barriers or the buildings beside it:
//   node --import tsx pipeline/freeway-routes.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const out = new URL('../src/data/freewayRoutes.json', import.meta.url)
try {
  readFileSync(out)
} catch {
  writeFileSync(out, '{"cells":"","levels":"","links":""}\n')
}
const { createSim } = await import('../src/sim.ts')
const { freewayKind, freewayFloor, freewayDecks } = await import('../src/freeway.ts')
const { routeCentre, routeColumns, routeLevels, routeTurns, walkable } =
  await import('../src/freewayRoute.ts')
const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8'))
const sim = await createSim(world, ['walker'])

const nodes = new Map()
for (let cell = 0; cell < routeColumns * 960; cell++) {
  const { x, z } = routeCentre(cell)
  if (freewayFloor(x, z) === undefined && !freewayDecks(x, z).length) continue
  const levels = routeLevels(x, z)
  const open = levels.map((y, k) => {
    const last = k === levels.length - 1 && freewayFloor(x, z) !== undefined
    return !(last && freewayKind(x, z) === 4) && !sim.blocked(x, z, 0.3) && !(y <= 0 && sim.wet(x, z))
  })
  nodes.set(
    cell,
    levels.map((y, k) => ({ x, y, z, open: open[k] }))
  )
}
const cells = [],
  levels = [],
  links = []
let last = 0,
  made = 0
for (const [cell, list] of nodes) {
  cells.push(cell - last)
  last = cell
  levels.push(list.length)
  for (const a of list) {
    let bits = 0
    if (a.open)
      routeTurns.forEach(([i, j], t) => {
        const next = nodes.get(cell + j * routeColumns + i)
        const k = next?.findIndex(
          (b) =>
            b.open &&
            Math.abs(b.y - a.y) < 4.5 &&
            walkable(a, b, sim, 0.45, 0.12) &&
            walkable(b, a, sim, 0.45, 0.12)
        )
        if (k === undefined || k < 0) return
        bits |= (k + 1) << (t * 2)
        made++
      })
    links.push(bits)
  }
}
const pack = (list) => Buffer.from(Uint16Array.from(list).buffer).toString('base64')
writeFileSync(
  out,
  JSON.stringify({
    cells: pack(cells),
    levels: Buffer.from(Uint8Array.from(levels)).toString('base64'),
    links: pack(links),
  }) + '\n'
)
console.log(nodes.size, 'cells', links.length, 'places', made, 'steps', readFileSync(out).length, 'bytes')
