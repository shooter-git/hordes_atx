import { dist } from '../src/city.ts'

// The same planner drives either a direct command stream or a browser input adapter.
export function sweep(sim, assist, step, progress, searchRate = 0.042) {
  const s = sim.state,
    p = s.players.scout
  const doors = new Map(sim.access.map((a) => [a.id, a.door]))
  const goal = (m) => (m.inside ? doors.get(m.inside) : m)
  const grid = new Map()
  const key = (x, z) => x * 65536 + z
  function walkable(x, z) {
    const k = key(x, z)
    if (!grid.has(k)) grid.set(k, !sim.blocked(x, z, 0.75))
    return grid.get(k)
  }
  // Weighted A* over local street space. Replan as moving targets change direction.
  function plan(target, fine = false, detour = false) {
    // A doorway or narrow recess can lie entirely between the street
    // samples. Refine only a failed local approach. Check every crossing
    // on the fallback grid with a small margin over walking clearance.
    const stepSize = fine ? 0.5 : 2
    const start = (v) => Math.round(v / stepSize) * stepSize
    const queue = [],
      seen = new Set()
    function add(x, z, prev) {
      const id = key(x, z)
      if (seen.has(id)) return
      if (prev) {
        if (fine) {
          if (sim.blocked(x, z, 0.38)) {
            seen.add(id)
            return
          }
          if (sim.blocked((x + prev.x) / 2, (z + prev.z) / 2, 0.36)) return
        } else if (!walkable(x, z)) {
          seen.add(id)
          return
        }
      }
      seen.add(id)
      const d = dist({ x, z }, target),
        cost = prev ? prev.cost + dist(prev, { x, z }) : 0
      const node = { x, z, fine, prev, d, cost, score: cost + d * 1.6 }
      let a = 0,
        b = queue.length
      while (a < b) {
        const m = (a + b) >> 1
        if (queue[m].score > node.score) a = m + 1
        else b = m
      }
      queue.splice(a, 0, node)
    }
    add(start(p.x), start(p.z))
    let best = queue[0]
    while (queue.length && seen.size < (fine ? 18000 : 50000)) {
      const node = queue.pop()
      if (node.d < best.d) best = node
      if (node.d < (fine ? 0.85 : 2)) {
        if (
          !detour ||
          sim.visible({ ...node, y: sim.ground(node.x, node.z) + 1.6 }, { ...target, y: target.y + 1.3 })
        ) {
          best = node
          break
        }
      }
      if (!detour && !fine && seen.size > 600 && dist(p, target) < 20) return plan(target, true)
      for (let i = -stepSize; i <= stepSize; i += stepSize)
        for (let j = -stepSize; j <= stepSize; j += stepSize) add(node.x + i, node.z + j, node)
    }
    const path = []
    for (let node = best; node.prev; node = node.prev) path.push(node)
    // A courtyard can be close across a wall yet require a whole block
    // of walking. A fine search may run out of nodes before the far turn.
    if (fine && best.d >= 0.85) return plan(target, false, true)
    if (!detour && !fine && !path.length && dist(p, target) > 2 && dist(p, target) < 20)
      return plan(target, true)
    return path
  }
  // The follower moves in small increments. Advance past a fine point
  // early only when the direct segment to the following point is clear.
  function reached(path, target) {
    const node = path.at(-1)
    const d = dist(p, node)
    if (!node.fine) return d < 0.6
    if (d < 0.2) return true
    if (d >= 0.6) return false
    const next = path.at(-2) ?? target
    const n = Math.ceil(dist(p, next) / 0.1)
    for (let i = 1; i <= n; i++) {
      if (sim.blocked(p.x + ((next.x - p.x) * i) / n, p.z + ((next.z - p.z) * i) / n, 0.36)) return false
    }
    return true
  }
  let path = [],
    tracked = '',
    stale = 0,
    old = { x: p.x, z: p.z },
    retry = 0,
    lastKill = 0
  for (let tick = 0; tick < 520000 && !s.won && p.hp > 0; tick++) {
    if (s.tick % 3600 === 0)
      progress({
        tick,
        kills: p.kills,
        hp: p.hp,
        remaining: s.remaining,
        position: [Math.round(p.x), Math.round(p.z)],
        streak: s.streak,
      })
    if (!s.remaining) {
      step({})
      continue
    }
    if (tick % 60 === 0) {
      if (p.kills !== lastKill || dist(old, p) > 1) stale = 0
      else stale++
      old = { x: p.x, z: p.z }
      lastKill = p.kills
    }
    // The rifle, then whatever else is left. With nothing at all, stand and
    // search: that turns up a magazine once nobody is near.
    const slot = [1, 0, 2].find((i) => p.gear[i]?.ammo || p.gear[i]?.reserve)
    if (slot === undefined) {
      step({})
      continue
    }
    const live = s.zombies.filter((m) => m.hp > 0)
    let closest = Infinity,
      hunt,
      visible = Infinity,
      aim
    for (const m of live) {
      const q = goal(m),
        d = dist(q, p)
      if (d < closest) {
        closest = d
        hunt = m
      }
      if (
        !m.inside &&
        d < visible &&
        d < 100 &&
        sim.visible(
          { x: p.x, y: p.y + 1.62, z: p.z },
          { x: m.x, y: m.y + (m.kind === 'crawler' ? 0.45 : 1.32), z: m.z }
        )
      ) {
        visible = d
        aim = m
      }
    }
    const target = goal(hunt)
    const cmd = { slot, sprint: true, assist }
    if (aim) {
      cmd.fire = true
      cmd.yaw = Math.atan2(aim.x - p.x, p.z - aim.z)
      cmd.pitch = Math.atan2(
        aim.y + (aim.kind === 'crawler' ? 0.52 : aim.kind === 'heavy' ? 1.86 : 1.47) - p.y - 1.62,
        visible
      )
      // Hold the muzzle down against the last shots' climb, as a player does.
      cmd.pitch -= p.recoil?.up ?? 0
      cmd.yaw -= p.recoil?.side ?? 0
      if (visible < 7) cmd.forward = -1
    } else if (hunt.inside && closest < 63) {
      cmd.fire = tick % 120 === 0
      cmd.yaw = Math.atan2(target.x - p.x, p.z - target.z)
      cmd.pitch = 0.4
      if (closest > 18) cmd.forward = 1
    } else {
      if (hunt.id !== tracked || (!path.length && tick >= retry) || tick % 180 === 0) {
        path = plan(target)
        retry = tick + (path.length ? 0 : 15)
        tracked = hunt.id
      }
      while (path.length && reached(path, target)) path.pop()
      const a = path.at(-1) ?? target
      cmd.yaw = Math.atan2(a.x - p.x, p.z - a.z)
      cmd.forward = 1
      if (stale >= 3) {
        cmd.yaw = tick * searchRate
        cmd.fire = tick % 90 === 0
        if (stale >= 15) {
          console.log('stuck', target, p)
          break
        }
      }
    }
    step(cmd)
  }
}
