// The least headroom over the pavement below each I-35 bridge.
//   node --import tsx pipeline/freeway-clearance.mjs > docs/freeway-clearances.csv
import { freewayDecks, freewayFloor, freewayKind, structures } from '../src/freeway.ts'
import { freewayStation } from '../src/freewayPlan.ts'

console.log('bridge,name,from_m,to_m,deck_low_m,deck_high_m,superstructure_m,least_clearance_m,median_clearance_m')
for (const d of structures) {
  const rooms = []
  const [x0, x1, z0, z1] = [Math.min(...d.x), Math.max(...d.x), Math.min(...d.z), Math.max(...d.z)]
  for (let x = x0; x < x1; x += 0.8)
    for (let z = z0; z < z1; z += 0.8) {
      const top = d.top(x, z)
      if (top === undefined) continue
      // What lies next below: another bridge's road, else the ground's.
      const under = freewayDecks(x, z).find((k) => k.y < top - 2)
      const y = under?.y ?? ([1, 2].includes(freewayKind(x, z)) ? freewayFloor(x, z) : undefined)
      if (y !== undefined && top - d.depth - y > 2) rooms.push(top - d.depth - y)
    }
  rooms.sort((a, b) => a - b)
  const s = Array.from(d.x, (x, i) => freewayStation(x, d.z[i]).s)
  const at = (q) => (rooms.length > 40 ? rooms[Math.floor(rooms.length * q)].toFixed(2) : '')
  console.log(
    [d.id, d.name.replaceAll(',', ''), Math.min(...s).toFixed(0), Math.max(...s).toFixed(0), Math.min(...d.y).toFixed(2), Math.max(...d.y).toFixed(2), d.depth, at(0.02), at(0.5)].join(',')
  )
}
