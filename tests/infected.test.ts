import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { Triangle, Vector3, type BufferGeometry } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { materials, TURNS } from '../pipeline/infected/gear.mjs'
import { coil, dyeTexel, hookTexel, parts } from '../src/actorLight'
import { bodyOf, gesture, readBodies, sculptedBones, sculptedLooks } from '../src/infected'
import { styles } from '../src/horde'
import { campus, deputy, officer, trooper } from '../src/posts'

const folder = 'public/models/infected/'
const file = readFileSync(folder + 'infected.bin')
const bytes = file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer
await MeshoptDecoder.ready

test('every look has a sculpted body, and every body both of its sheets', () => {
  assert.equal(sculptedLooks, styles)
  const names = [...readBodies(bytes, true, MeshoptDecoder).keys()]
  assert.equal(names.length, 13)
  const files = new Set(readdirSync(folder))
  for (const name of names) for (const kind of ['color', 'normal']) assert.ok(files.has(`${name}-${kind}.ktx2`), name)
})

for (const small of [false, true])
  test('the ' + (small ? 'phone' : 'full') + ' bodies are whole, weighted and stand on the ground', () => {
    for (const [name, b] of readBodies(bytes, small, MeshoptDecoder)) {
      const { position, normal, uv, skinIndex, skinWeight } = b.geometry.attributes
      const index = b.geometry.index!
      // Of two forces in one body, what each is drawn with.
      const drawn = Object.values(b.drawn).map((run) => run[1])
      for (const count of drawn.length ? drawn : [index.count]) assert.ok(count / 3 < (small ? 10000 : 24000), name + ' ' + count / 3)
      let low = Infinity,
        high = -Infinity
      const n = new Vector3()
      for (let i = 0; i < position.count; i++) {
        low = Math.min(low, position.getY(i))
        high = Math.max(high, position.getY(i))
        assert.ok(Math.abs(position.getX(i)) < 0.5 && Math.abs(position.getZ(i)) < 0.45, name)
        assert.ok(Math.abs(n.fromBufferAttribute(normal, i).length() - 1) < 0.03)
        let sum = 0
        for (let a = 0; a < 4; a++) {
          sum += skinWeight.getComponent(i, a)
          assert.ok(skinIndex.getComponent(i, a) < 18)
        }
        assert.ok(Math.abs(sum - 1) < 1e-4, name + ' weights ' + sum)
        assert.ok(uv.getX(i) >= 0 && uv.getX(i) <= 1 && uv.getY(i) >= 0 && uv.getY(i) <= 1)
        assert.ok(b.part[i] < b.parts.length)
      }
      // Soles where the contact solver expects the old shoes' to be.
      assert.ok(low > 0.004 && low < 0.02, name + ' sole ' + low)
      assert.ok(high > 1.72 && high < 1.86, name + ' crown ' + high)
      for (let i = 0; i < index.count; i++) assert.ok(index.getX(i) < position.count)
    }
  })

// What is true of each force: the things it wears, by the bone they hang from (0
// the hips', 1 the spine's), where its badge and its lettering are, as the shader
// has them, and where its microphone and its camera are clipped. Metres.
const kits = {
  city: { look: officer, wears: { camera: 1, microphone: 1, pouch: 1, radio: 1, cord: 1 }, badge: [-0.055, 1.342, 0.032, 0.041], words: [[-0.093, -0.017, 1.28, 1.295], [0.019, 0.093, 1.33, 1.35]], microphone: [-0.124, 1.407], camera: [-0.019, 1.211] },
  county: { look: deputy, wears: { camera: 1, microphone: 1, holder: 0, radio: 0, cord: 1 }, badge: [-0.074, 1.352, 0.036, 0.036], words: [[0.041, 0.107, 1.329, 1.347]], microphone: [0.006, 1.364], camera: [0.05, 1.226] },
  state: { look: trooper, wears: { slab: 1, microphone: 1, holder: 0, radio: 0, cord: 1 }, badge: [-0.074, 1.352, 0.027, 0.027], words: [[0.041, 0.107, 1.329, 1.347]], microphone: [0.168, 1.46], camera: [-0.079, 1.257] },
  campus: { look: campus, wears: { camera: 0, microphone: 1, holder: 0, radio: 0, cord: 1 }, badge: [-0.074, 1.352, 0.026, 0.027], words: [[0.041, 0.107, 1.329, 1.347]], microphone: [-0.134, 1.433], camera: [0.071, 0.939] },
} as const

for (const small of [false, true])
  test('each of the four forces carries its own camera, radio, microphone and cord' + (small ? ' on phones too' : ', and hides no badge with them'), () => {
    const all = readBodies(bytes, small, MeshoptDecoder)
    const uniformed = Object.values(kits).map((k) => bodyOf(k.look))
    for (const [name, b] of all) assert.equal(b.wears.length > 0, uniformed.includes(name), name)
    for (const [force, kit] of Object.entries(kits)) {
      const b = all.get(bodyOf(kit.look))!,
        { position, skinIndex, skinWeight } = b.geometry.attributes,
        index = b.geometry.index!,
        [first, count] = b.drawn[force] ?? [0, index.count]
      const things: Record<string, { faces: number; low: Vector3; high: Vector3 }> = {}
      const used = new Set<number>()
      for (let i = first; i < first + count; i += 3) {
        const three = [0, 1, 2].map((k) => index.getX(i + k))
        for (const k of three) used.add(k)
        const names = new Set(three.map((k) => b.parts[b.part[k]].match(/^gear-([a-z]+)/)?.[1]))
        assert.equal(names.size, 1, 'no face joins the gear to the body')
        const [name] = names
        if (!name) continue
        const t = (things[name] ??= { faces: 0, low: new Vector3(9, 9, 9), high: new Vector3(-9, -9, -9) })
        t.faces++
        for (const k of three) {
          const p = new Vector3().fromBufferAttribute(position, k)
          t.low.min(p)
          t.high.max(p)
          // Wholly on the bone of what it lies on, so that nothing can stretch; only a cord to a belt is shared.
          const bone: number = kit.wears[name as 'radio']
          if (name !== 'cord' || force === 'city') assert.deepEqual([skinIndex.getX(k), skinWeight.getX(k)], [bone, 1], force + ' ' + name)
          else {
            assert.deepEqual([skinIndex.getX(k), skinIndex.getY(k), skinWeight.getW(k)], [1, 0, 0])
            assert.ok(skinWeight.getZ(k) === 0 || ([3, 7].includes(skinIndex.getZ(k)) && skinWeight.getZ(k) < 0.4), 'the cloth by an arm moves it a little')
            if (p.y < 0.97) assert.equal(skinWeight.getY(k), 1)
          }
          assert.ok(p.y < 1.1 || Math.abs(p.x) < 0.215, force + ' ' + name + ' off his sleeves and their patches')
          // From the front, clear of the badge and of what can be read.
          if (p.z > -0.05) continue
          const [x, y, w, h] = kit.badge
          assert.ok(Math.hypot((p.x - x) / w, (p.y - y) / h) > 1, force + ' ' + name + ' over the badge')
          for (const [l, r, d, u] of kit.words) assert.ok(p.x < l || p.x > r || p.y < d || p.y > u, force + ' ' + name + ' over the lettering')
        }
      }
      // His own and nobody else's: none missing, none twice. The body comes first, so the contacts can stop there.
      assert.deepEqual(Object.keys(things).sort(), Object.keys(kit.wears).sort(), force)
      for (let i = 0; i < position.count; i++) {
        assert.equal(b.parts[b.part[i]].startsWith('gear-'), i >= b.bare, force + ' corner ' + i)
        if (i < b.bare || !Object.keys(b.drawn).length) assert.ok(used.has(i), force + ' corner ' + i)
      }
      const size = (n: string) => things[n].high.clone().sub(things[n].low),
        middle = (n: string) => things[n].high.clone().add(things[n].low).multiplyScalar(0.5)
      // Metres, after the real ones (docs/infected.md): the longest way through each, whichever way it hangs.
      for (const [n, faces, least, most] of [['camera', 250, 0.12, 0.15], ['slab', 300, 0.115, 0.15], ['microphone', 200, 0.12, 0.17], ['radio', 180, 0.2, 0.27]] as const) {
        if (!things[n]) continue
        assert.ok(things[n].faces > faces, force + ' ' + n + ' ' + things[n].faces)
        assert.ok(size(n).length() > least && size(n).length() < most, force + ' ' + n + ' ' + size(n).length())
      }
      for (const [n, [x, y]] of [['microphone', kit.microphone], [things.slab ? 'slab' : 'camera', kit.camera]] as const) {
        const m = middle(n)
        assert.ok(Math.hypot(m.x - x, m.y - y) < 0.012, force + ' ' + n + ' ' + m.toArray())
      }
      // The city's radio is on his vest, the others' on the belt at the left hip, toward the back.
      const radio = middle('radio')
      assert.ok(force === 'city' ? radio.y > 1.05 && radio.z < -0.05 : radio.x < -0.12 && radio.z > 0.06 && things.radio.low.y < 0.97, force + ' ' + radio.toArray())
      // From the one to the other: over the shoulder and down his back, or down his front.
      const { low, high } = things.cord,
        behind = force === 'city' || force === 'state'
      assert.ok(high.y > (behind ? 1.48 : 1.3) && low.y < (force === 'city' ? 1.16 : 1), force + ' cord ' + low.y + ' ' + high.y)
      assert.ok(behind ? high.z > 0.1 : low.z < -0.1, force + ' cord ' + low.z + ' ' + high.z)
      assert.ok(low.x > -0.218, force + ' cord inside the arm ' + low.x)
      // No two alike: both turn by each body's own number, and one on a shoulder makes way for its arm.
      const turns = b.wears.filter((w) => w.turn && (!w.by || w.by === force))
      assert.deepEqual(turns.map((w) => w.thing).sort(), ['microphone', things.slab ? 'slab' : 'camera'].sort())
      for (const { turn } of turns) assert.ok(turn!.length === 8 && Math.abs(turn![7]) > 0.06 && Math.abs(Math.hypot(...turn!.slice(4, 7)) - 1) < 1e-3)
      assert.deepEqual(turns.find((w) => w.thing === 'microphone')!.shy?.[0], { city: undefined, county: undefined, state: 7, campus: 3 }[force])
    }
  })

/** The pieces a cord is made of, each its triangles as places: what shares no corner is apart. */
function pieces(g: BufferGeometry, cord: (corner: number) => boolean) {
  const { position } = g.attributes,
    index = g.index!,
    up = new Map<string, string>()
  const at = (i: number) => new Vector3().fromBufferAttribute(position, i),
    key = (p: Vector3) => p.toArray().map((x) => Math.round(x * 5000)).join()
  const root = (k: string): string => {
    while (up.get(k) !== k) k = up.get(k)!
    return k
  }
  const faces: Vector3[][] = []
  for (let i = 0; i < index.count; i += 3) {
    const three = [0, 1, 2].map((k) => index.getX(i + k))
    if (!cord(three[0])) continue
    faces.push(three.map(at))
    const keys = faces.at(-1)!.map(key)
    for (const k of keys) if (!up.has(k)) up.set(k, k)
    for (const k of keys) up.set(root(k), root(keys[0]))
  }
  const out = new Map<string, Vector3[][]>()
  for (const f of faces) {
    const r = root(key(f[0]))
    if (!out.has(r)) out.set(r, [])
    out.get(r)!.push(f)
  }
  return [...out.values()]
}
test('where a cord goes over from smooth wire into turns, the one reaches well into the other', () => {
  const face = new Triangle(),
    near = new Vector3()
  for (const small of [false, true])
    for (const [name, b] of readBodies(bytes, small, MeshoptDecoder))
      for (const cord of new Set(b.wears.map((w) => w.thing).filter((t) => t.startsWith('cord')))) {
        // Both of the trooper's body's have the same parts: by whose stretch of the list they are in.
        const by = b.wears.find((w) => w.thing === cord)!.by,
          [first, count] = by ? b.drawn[by] : [0, b.geometry.index!.count],
          index = b.geometry.index!,
          mine = new Set<number>()
        for (let i = first; i < first + count; i++) if (/^gear-cord-(cord|wire)$/.test(b.parts[b.part[index.getX(i)]])) mine.add(index.getX(i))
        const all = pieces(b.geometry, (i) => mine.has(i))
        // How long a stretch of the one lies within a coil's width of the other.
        const lap = (a: Vector3[][], c: Vector3[][]) => {
          const inside = a.flat().filter((p) => c.some((f) => f.some((q) => q.distanceToSquared(p) < 0.0016) && face.setFromPointsAndIndices(f, 0, 1, 2).closestPointToPoint(p, near).distanceTo(p) < 0.0085))
          return Math.max(0, ...inside.map((p) => p.distanceTo(inside[0])))
        }
        const joined = new Set([0])
        for (const i of joined) all.forEach((c, k) => !joined.has(k) && Math.max(lap(all[i], c), lap(c, all[i])) > 0.016 && joined.add(k))
        assert.ok(all.length < 5 && joined.size === all.length, [name, cord, small, all.length, joined.size].join(' '))
      }
})

test('the head of a man with a broken neck does not lie down on the cord at his shoulder', () => {
  const b = readBodies(bytes, false, MeshoptDecoder).get('officer')!,
    { position, skinIndex, skinWeight } = b.geometry.attributes,
    neck = new Vector3(0, 1.48, 0),
    cord: Vector3[] = [],
    p = new Vector3()
  for (let i = b.bare; i < position.count; i++) if (/^gear-cord/.test(b.parts[b.part[i]]) && position.getY(i) > 1.44) cord.push(new Vector3().fromBufferAttribute(position, i))
  assert.ok(cord.length > 100)
  // As far over to his left as src/wreck.ts lets it hang while he walks.
  for (const nod of [0, 0.2, 0.4])
    for (let i = 0; i < b.bare; i++) {
      const held = [0, 1, 2, 3].reduce((sum, a) => sum + ([2, 13].includes(skinIndex.getComponent(i, a)) ? skinWeight.getComponent(i, a) : 0), 0)
      if (held < 0.9) continue
      p.fromBufferAttribute(position, i).sub(neck).applyAxisAngle(new Vector3(0, 0, 1), 0.75).applyAxisAngle(new Vector3(1, 0, 0), nod).add(neck)
      for (const c of cord) if (Math.hypot(p.x - c.x, p.z - c.z) < 0.006) assert.ok(p.y > c.y, 'nod ' + nod + ' ' + c.toArray() + ' under ' + p.y)
    }
})

test('a file from before anyone carried anything still gives every body', () => {
  const size = new DataView(bytes).getUint32(0, true),
    { things, materials, ...head } = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size)))
  assert.ok(things && materials)
  for (const b of Object.values(head.bodies) as Record<'full' | 'less', { wears?: unknown }>[]) for (const level of [b.full, b.less]) delete level.wears
  const text = new TextEncoder().encode(JSON.stringify(head).padEnd(size)),
    old = new Uint8Array(bytes.slice(0))
  old.set(text, 4)
  const all = readBodies(old.buffer, true, MeshoptDecoder)
  assert.deepEqual([...all.keys()], [...readBodies(bytes, true, MeshoptDecoder).keys()])
  for (const b of all.values()) assert.ok(b.bare === b.geometry.attributes.position.count && !b.wears.length)
})

test('a cord to a belt opens and closes with his back, and does not tear', () => {
  for (const small of [false, true])
    for (const [name, b] of readBodies(bytes, small, MeshoptDecoder)) {
      const { position, skinWeight } = b.geometry.attributes,
        index = b.geometry.index!
      // Bent forward, back and to both sides about the small of his back, and turned.
      for (const axis of [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]] as const) {
        const bent = (i: number) => {
          const p = new Vector3().fromBufferAttribute(position, i)
          const q = p.clone().setY(p.y - 0.94).applyAxisAngle(new Vector3(...axis), 0.5)
          return p.lerp(q.setY(q.y + 0.94), skinWeight.getX(i))
        }
        for (let i = 0; i < index.count; i += 3) {
          const three = [0, 1, 2].map((k) => index.getX(i + k))
          if (!b.parts[b.part[three[0]]].startsWith('gear-cord')) continue
          for (const [m, n] of [[0, 1], [1, 2], [2, 0]]) {
            const was = new Vector3().fromBufferAttribute(position, three[m]).distanceTo(new Vector3().fromBufferAttribute(position, three[n]))
            assert.ok(bent(three[m]).distanceTo(bent(three[n])) < was * 2.3 + 0.001, name)
          }
        }
      }
    }
})

test('what is alike is in the file once, and moved to each who wears it', () => {
  const size = new DataView(bytes).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(new Uint8Array(bytes, 4, size)))
  assert.deepEqual(head.materials, materials)
  const heavy = (t: { full: { v: number[]; i: number[] }; less: { v: number[]; i: number[] } }) => t.full.v[1] + t.full.i[1] + t.less.v[1] + t.less.i[1]
  let once = 0,
    each = 0
  for (const [name, t] of Object.entries(head.things) as [string, Parameters<typeof heavy>[0]][]) {
    const wearers = Object.values(head.bodies as Record<string, { full: { wears?: { thing: string; move?: number[] }[] } }>).flatMap((b) => (b.full.wears ?? []).filter((w) => w.thing === name))
    // Where it was built, and moved for the rest.
    assert.equal(wearers.filter((w) => !w.move).length, 1, name)
    for (const { move } of wearers) if (move) assert.ok([0, 3, 6].every((i) => Math.abs(Math.hypot(move[i], move[i + 1], move[i + 2]) - 1) < 1e-4), name + ' is moved, not stretched')
    once += heavy(t)
    each += heavy(t) * (name === 'radio' || name === 'holder' ? wearers.length + 1 : wearers.length)
  }
  assert.ok(once < 160_000, 'bytes ' + once)
  assert.ok(each - once > 50_000, 'saved ' + (each - once))
})

test('the shader turns what hangs, takes no gear for cloth and has room for all their numbers', () => {
  assert.equal(coil.turns, TURNS)
  assert.ok(parts.gear > parts.kit && parts.lens > parts.gear && parts.speaker > parts.lens && parts.cord > parts.speaker && parts.none > parts.cord)
  for (const b of readBodies(bytes, false, MeshoptDecoder).values()) assert.ok(dyeTexel + b.parts.length <= hookTexel && hookTexel + 5 <= 144)
})

test('the sculpted skeleton keeps the bones the poses and contacts use, where they were', () => {
  const bones = sculptedBones(0.205)
  bones[0].updateMatrixWorld(true)
  const at = (i: number) => bones[i].getWorldPosition(new Vector3())
  assert.equal(bones.length, 18)
  assert.ok(at(2).distanceTo(new Vector3(0, 1.48, 0)) < 1e-6)
  for (const [i, x] of [
    [11, -0.099],
    [12, 0.099],
  ])
    assert.ok(at(i).distanceTo(new Vector3(x, 0.087, 0)) < 1e-6)
  // A gesture never moves the hips or legs.
  for (const seed of [0.02, 0.1, 0.4, 0.61, 0.9]) {
    gesture(bones, seed, 3, 0.8, 0.3, false, false)
    for (const i of [0, 5, 6, 9, 10, 11, 12]) assert.deepEqual(bones[i].rotation.toArray().slice(0, 3), [0, 0, 0])
  }
  gesture(bones, 0.4, 0, 1, 0, false, false)
  bones[0].updateMatrixWorld(true)
  const chin = new Vector3(0, -0.09, -0.085).applyMatrix4(bones[13].matrixWorld)
  assert.ok(chin.y < 1.5, 'an open jaw drops the chin')
})
