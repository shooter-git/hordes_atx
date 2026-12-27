// What shows under a hem. Cloth shrinks as it is draped (dress.py), by up to
// eight centimetres on a leg or a shirt, but build.py cuts the body away where
// the pattern was to cover it. Where the hem rode up past the cut, a leg ended
// below the shorts and one could look into it, and between a shirt and the
// trousers right through the man: nothing is drawn from its inside.
//
// Here a limb that stops short goes on up under its cloth, in its own skin and
// on the cloth's bones, so the two bend as one, and then out to the cloth, in
// black, which shuts it. A waist that is open gets a black lining behind the
// gap. Laid on after the reducer, so that the rest of a body stays as it was.
import * as T from 'three'

const V = (x, y, z) => new T.Vector3(x, y, z)
const limbs = { 'left leg': [5, 6, 11], 'right leg': [9, 10, 12], 'left sleeve': [3, 4, 14, 16], 'right sleeve': [7, 8, 15, 17] }
const arms = [...limbs['left sleeve'], ...limbs['right sleeve']]
/** Metres of cloth over the end of a limb, or over what is under a shirt, that are enough on average. */
const enough = 0.008
/** The part that is black whatever the light (`inside` in src/infected.ts). */
export const inside = 'inside'

/** One level of a body that can be added to: `src` as pack.mjs has it, copied. */
class Body {
  constructor(src, idx, parts) {
    this.parts = parts
    this.idx = [...idx]
    this.src = Object.fromEntries(Object.entries(src).map(([k, a]) => [k, [...a]]))
    this.count = src.part.length
    this.black = parts.includes(inside) ? parts.indexOf(inside) : parts.length
  }
  at(i) {
    return V(...this.src.pos.slice(i * 3, i * 3 + 3))
  }
  /** How much of a corner hangs from these bones, of 1. */
  held(i, bones) {
    let sum = 0
    for (let a = 0; a < 4; a++) if (bones.includes(this.src.joint[i * 4 + a])) sum += this.src.weight[i * 4 + a]
    return sum / 255
  }
  /** The faces of some of its parts, each with its corners' places. */
  faces(names, keep = () => true) {
    const wanted = names.map((n) => this.parts.indexOf(n)),
      out = []
    for (let i = 0; i < this.idx.length; i += 3) {
      const three = this.idx.slice(i, i + 3)
      if (wanted.includes(this.src.part[three[0]]) && three.every((k) => keep(k))) out.push({ three, p: three.map((k) => this.at(k)) })
    }
    return out
  }
  add(p, n, uv, part, hung) {
    this.src.pos.push(...p.toArray())
    this.src.nor.push(...n.clone().normalize().toArray())
    this.src.uv.push(...uv)
    this.src.part.push(part)
    this.src.joint.push(...hung.joint)
    this.src.weight.push(...hung.weight)
    return this.count++
  }
  hung(i) {
    return { joint: this.src.joint.slice(i * 4, i * 4 + 4), weight: this.src.weight.slice(i * 4, i * 4 + 4) }
  }
  /** The bones of a point of a face, shared as its corners share them. */
  between({ three, p }, point) {
    const share = T.Triangle.getBarycoord(point, ...p, V(0, 0, 0)).toArray(),
      sum = new Map()
    three.forEach((i, k) => {
      for (let a = 0; a < 4; a++) sum.set(this.src.joint[i * 4 + a], (sum.get(this.src.joint[i * 4 + a]) ?? 0) + Math.max(0, share[k]) * this.src.weight[i * 4 + a])
    })
    const four = [...sum].filter(([, w]) => w > 2).sort((a, b) => b[1] - a[1]).slice(0, 4),
      all = four.reduce((t, [, w]) => t + w, 0),
      weight = four.map(([, w]) => Math.round((w / all) * 255))
    weight[0] += 255 - weight.reduce((t, w) => t + w, 0)
    return { joint: [0, 1, 2, 3].map((a) => four[a]?.[0] ?? 0), weight: [0, 1, 2, 3].map((a) => weight[a] ?? 0) }
  }
  done() {
    const { pos, nor, uv, joint, weight, part } = this.src
    return {
      src: { pos: new Float32Array(pos), nor: new Float32Array(nor), uv: new Float32Array(uv), joint: new Uint8Array(joint), weight: new Uint8Array(weight), part: new Uint8Array(part) },
      idx: new Uint32Array(this.idx),
    }
  }
}

const ray = new T.Ray(),
  hit = V(0, 0, 0)
/** Every face straight out from a point, nearest first. */
function out(from, way, faces, far) {
  ray.set(from, way)
  const found = []
  for (const f of faces) if (ray.intersectTriangle(...f.p, false, hit)) found.push({ f, r: hit.distanceTo(from), p: hit.clone() })
  return found.filter((h) => h.r < far).sort((a, b) => a.r - b.r)
}

/** The open edges of the skin, in rings: each edge as the corners it runs from and to. */
function rings(body) {
  const place = (i) => body.src.pos.slice(i * 3, i * 3 + 3).map((x) => Math.round(x * 1e5)).join()
  const edges = new Map()
  for (const { three } of body.faces(['skin']))
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      const [i, j] = [three[a], three[b]],
        key = [place(i), place(j)].sort().join('|')
      edges.set(key, edges.has(key) ? null : { i, j, from: place(i), to: place(j) })
    }
  const next = new Map([...edges.values()].filter(Boolean).map((e) => [e.from, e])),
    found = []
  while (next.size) {
    const ring = []
    for (let e = next.values().next().value; e; e = next.get(e.to)) {
      next.delete(e.from)
      ring.push(e)
    }
    if (ring.length > 6 && ring.at(-1).to === ring[0].from) found.push(ring)
  }
  return found
}

/** The nearest point of the same piece of the sheet, so that the skin goes on as its own reflection. */
function sheet(body, skin) {
  const up = new Map()
  const root = (i) => {
    while (up.has(i)) i = up.get(i)
    return i
  }
  for (const { three } of skin) for (const k of three) if (root(k) !== root(three[0])) up.set(root(k), root(three[0]))
  const pieces = new Map()
  for (const f of skin) pieces.set(root(f.three[0]), [...(pieces.get(root(f.three[0])) ?? []), f])
  const t = new T.Triangle(),
    near = V(0, 0, 0)
  return (corner, p) => {
    let best = Infinity,
      uv
    for (const { three, p: q } of pieces.get(root(corner))) {
      t.set(...q).closestPointToPoint(p, near)
      const d = near.distanceTo(p)
      if (d >= best) continue
      best = d
      const share = t.getBarycoord(near, V(0, 0, 0)).toArray()
      uv = [0, 1].map((a) => three.reduce((sum, k, n) => sum + share[n] * body.src.uv[k * 2 + a], 0))
    }
    return uv
  }
}

const black = [0, 1]
/** Joins one row of corners to the next, along the edges of a ring. */
function join(body, edges, low, high) {
  for (const [i, j] of edges) body.idx.push(low(j), low(i), high(i), low(j), high(i), high(j))
}

/** A limb goes on up under its cloth from an open ring. Says what it did, or nothing. */
function lengthen(body, ring, fine) {
  const places = ring.map((e) => body.at(e.i)),
    middle = places.reduce((sum, p) => sum.add(p), V(0, 0, 0)).divideScalar(ring.length),
    area = V(0, 0, 0)
  places.forEach((p, k) => area.add(p.clone().sub(middle).cross(places[(k + 1) % places.length].clone().sub(middle))))
  // Away from what is there: up the limb.
  const up = area.normalize().negate()
  const kind = Object.keys(limbs).find((k) => ring.every((e) => body.held(e.i, limbs[k]) > 0.6))
  if (!kind || up.y < 0.7) return
  // Not the other leg's, close by at the inside.
  const cloth = body.faces([kind.endsWith('leg') ? 'bottom' : 'top'], (i) => body.held(i, limbs[kind]) > 0.5)
  const spokes = new Map()
  ring.forEach((e, k) => {
    const way = places[k].clone().sub(middle)
    way.addScaledVector(up, -way.dot(up))
    const r = way.length(),
      along = places[k].clone().sub(middle).dot(up)
    spokes.set(e.from, { way: way.normalize(), r, along, cover: (s, turn = 0) => out(middle.clone().addScaledVector(up, along + s), turn ? way.clone().applyAxisAngle(up, turn) : way, cloth, r + 0.07).filter((h) => h.r > r - 0.02) })
  })
  // Where the cloth ends, up from the cut. Below it is over the cut.
  const hem = [...spokes.values()].flatMap((q) => {
    for (let s = -0.08; s < 0.08; s += 0.002) if (q.cover(s).length) return s
    return []
  })
  if (!hem.length) return
  const over = -hem.reduce((sum, s) => sum + s, 0) / hem.length
  if (over >= enough) return
  const top = Math.max(0, ...hem) + 0.034,
    rows = Math.max(2, Math.ceil(top / (fine ? 0.03 : 0.05)))
  const uvAt = sheet(body, body.faces(['skin'])),
    skin = body.parts.indexOf('skin')
  // One corner for each of the ring's own, which has two where the sheet is cut.
  const corners = new Map(ring.flatMap((e) => [[e.i, e.from], [e.j, e.to]]))
  // How near the cloth comes anywhere about a corner: a fold between two of them is not to be pierced.
  const near = (q, s) => {
    let least = Infinity
    for (let turn = -3; turn <= 3; turn++) for (let k = -2; k <= 2; k++) least = Math.min(least, q.cover(s + (k * top) / rows / 2, (turn * Math.PI) / 1.5 / spokes.size)[0]?.r ?? Infinity)
    return least
  }
  const row = (s, shut) => {
    const made = new Map()
    for (const [i, key] of corners) {
      const q = spokes.get(key),
        hits = q.cover(s)
      let r = q.r + 0.1 * Math.min(s, top)
      r = shut === 2 ? (hits.at(-1)?.r ?? r) - 0.002 : Math.min(r, near(q, s) - 0.005)
      const p = middle.clone().addScaledVector(up, q.along + s).addScaledVector(q.way, r)
      const hung = hits.length ? body.between(hits.at(-1).f, hits.at(-1).p) : body.hung(i)
      made.set(i, shut ? body.add(p, up.clone().negate(), black, body.black, hung) : body.add(p, V(...body.src.nor.slice(i * 3, i * 3 + 3)), uvAt(i, places[ring.findIndex((e) => e.from === key)].clone().addScaledVector(up, -s)), skin, hung))
    }
    return (i) => made.get(i)
  }
  const edges = ring.map((e) => [e.i, e.j])
  let low = (i) => i
  for (let k = 1; k <= rows; k++) {
    const high = row((top * k) / rows)
    join(body, edges, low, high)
    low = high
  }
  join(body, edges, row(top, 1), row(top + 0.006, 2))
  return `${kind} ${(over * 100).toFixed(1)} cm under its cloth, now ${((top + over) * 100).toFixed(1)}`
}

/** A black lining behind a gap between a shirt and the trousers. */
function line(body, fine) {
  const trunk = (i) => body.held(i, arms) < 0.3
  const shirt = body.faces(['top', 'hivis'], trunk),
    under = body.faces(['bottom', 'skin'], trunk)
  if (!shirt.length) return
  const step = 0.004,
    around = 24
  const way = (k, n) => V(Math.sin((k * 2 * Math.PI) / n), 0, -Math.cos((k * 2 * Math.PI) / n)),
    from = (y) => V(0, y, 0.005)
  const hems = [],
    tops = []
  for (let k = 0; k < around; k++) {
    let hem = 0.8,
      top = 0.93
    while (hem < 1.1 && !out(from(hem), way(k, around), shirt, 0.3).length) hem += step
    while (top < 1.1 && out(from(top), way(k, around), under, 0.3).length) top += step
    hems.push(hem)
    tops.push(top)
  }
  const open = hems.filter((hem, k) => tops[k] - hem < enough).length
  if (open * 2 < around) return
  const low = Math.min(...tops) - 0.022,
    high = Math.min(1.075, Math.max(...hems) + 0.032),
    n = fine ? 18 : 12
  const all = [...shirt, ...under]
  // Inside of everything there, so that no fold of it comes through.
  const r = Array.from({ length: n }, (_, k) => {
    let least = 0.3
    for (let y = low; y <= high; y += 0.008) for (const turn of [-0.4, 0, 0.4]) least = Math.min(least, ...out(from(y), way(k + turn, n), all, 0.3).slice(0, 1).map((h) => h.r))
    return least - 0.005
  })
  const row = (y, reach, faces, down) =>
    r.map((least, k) => {
      const hits = out(from(y), way(k, n), faces, 0.3),
        near = hits.at(-1) ?? { r: least }
      const hung = near.f ? body.between(near.f, near.p) : { joint: [0, 0, 0, 0], weight: [255, 0, 0, 0] }
      // Out to the cloth, but no further than it goes on either side of here.
      const far = reach && Math.min(near.r, ...[-1, -0.75, -0.5, -0.25, 0.25, 0.5, 0.75, 1].flatMap((turn) => out(from(y), way(k + turn, n), faces, 0.3).slice(-1).map((h) => h.r)))
      return body.add(from(y).addScaledVector(way(k, n), reach ? far - 0.002 : least), down ? V(0, -1, 0) : way(k, n), black, body.black, hung)
    })
  const edges = r.map((_, k) => [k, (k + 1) % n])
  const lowest = row(low, false, body.faces(['bottom']), false),
    highest = row(high, false, shirt, false),
    shut = row(high + 0.008, true, shirt, true)
  join(body, edges, (k) => lowest[k], (k) => highest[k])
  join(body, edges, (k) => highest[k], (k) => shut[k])
  return `open at the waist ${open} of ${around} ways round, lined from ${low.toFixed(3)} to ${high.toFixed(3)} m`
}

/**
 * One level of a body with what was missing under its hems: `src` and `idx` as
 * they came where nothing was, and in words what was done.
 */
export function under(src, idx, parts, fine) {
  const body = new Body(src, idx, parts)
  const did = rings(body).map((ring) => lengthen(body, ring, fine))
  did.push(line(body, fine))
  const done = did.filter(Boolean)
  return done.length ? { ...body.done(), done } : { src, idx, done }
}
