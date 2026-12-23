// Times how long the city takes to build, without a browser or a graphics
// card, and checks that a change left every vertex where it was.
//
//   node bench/city-build.mjs                          Medium from both default starts
//   node bench/city-build.mjs --quality=0,1,2 --runs=3 --start=plaza
//   node bench/city-build.mjs --root=../other          another checkout of the game
//   node bench/city-build.mjs --alloc                  also count the memory it goes through (slower)
//   node bench/city-build.mjs --alloc=out              and write what made it to out.<stage>.heapprofile
//   node bench/city-build.mjs --profile=out.cpuprofile for Chromium's performance panel
//   node bench/city-build.mjs --same=../other          compare every array against another checkout
//                                                  (normals may be kept in fewer bits there)
//   node bench/city-build.mjs --first                  the first map alone, without Zilker Park
//   node bench/city-build.mjs --beside                 what Zilker Park moves of the first map when it joins
//
// Each run is a fresh process, as each visit is a fresh page: most of the
// build runs before the engine has compiled it. The stages are the simulation
// (createSim), the city's constructor (setup) and its streaming around the
// start. "Block" is the longest the page would go without a turn when the
// city's steps run in 30 ms slices. The simulation is one block of its own.
import { build } from 'esbuild'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { Session } from 'node:inspector'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const flags = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [, name, value] = /^--([^=]+)=?(.*)$/.exec(a) ?? []
    if (!name) throw Error('Unknown argument ' + a)
    return [name, value || true]
  })
)
const names = ['Low', 'Medium', 'High', 'Ultra']

async function bundle(root, out) {
  await build({
    stdin: {
      contents:
        "export { Downtown } from './src/downtown'; export { createSim, starts } from './src/sim';" +
        "export { countyPoint } from './src/civicGrade'; export * as T from 'three';" +
        (existsSync(join(root, 'src/zilker.ts')) ? "export { joinZilker, unpackZilker } from './src/zilker'" : ''),
      resolveDir: root,
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'bundle',
    external: ['@dimforge/rapier3d-compat'],
    define: { 'import.meta.env.BASE_URL': "'/'" },
    outfile: out,
    logLevel: 'error',
  })
}

// Every typed array made, by wrapping the constructors.
let arrays = 0
function countArrays() {
  for (const name of [
    'Float32Array',
    'Float64Array',
    'Uint32Array',
    'Uint16Array',
    'Uint8Array',
    'Int16Array',
    'Int32Array',
    'Int8Array',
  ]) {
    const plain = globalThis[name]
    const counted = new Proxy(plain, {
      construct(target, args, from) {
        const made = Reflect.construct(target, args, from === counted ? target : from)
        if (!(args[0] instanceof ArrayBuffer)) arrays += made.byteLength
        return made
      },
    })
    const slice = plain.prototype.slice
    plain.prototype.slice = function (...a) {
      const made = slice.apply(this, a)
      arrays += made.byteLength
      return made
    }
    plain.prototype.constructor = counted // three.js switches on it
    globalThis[name] = counted
  }
}

function gather(root) {
  const found = {}
  const see = (o, path) => {
    const g = o.geometry
    if (g) {
      const lists = { index: g.index, coarse: o.userData.coarse, fine: o.userData.fine, ...g.attributes }
      for (const [name, a] of Object.entries(lists)) {
        const array = a?.array ?? a?.data?.array
        // A lent array (src/lent.ts) is only good until the next one is read.
        const lent = a && Object.getOwnPropertyDescriptor(a, 'array')?.get
        if (array) found[`${path}:${o.name}/${name}`] = lent ? array.slice() : array
      }
      if (o.instanceMatrix) found[`${path}/instances`] = o.instanceMatrix.array
      if (o.instanceColor) found[`${path}/tints`] = o.instanceColor.array
    }
    o.children.forEach((child, i) => see(child, `${path}.${i}`))
  }
  see(root, 'city')
  return found
}

async function one({ file, root, quality, start, phone, alloc, profile, save, first }) {
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
  Object.assign(globalThis, {
    matchMedia: () => ({ matches: !!phone }),
    document: {
      baseURI: 'file:///',
      fonts: { load: () => new Promise(() => {}) },
      createElement: () => ({ getContext: () => context }),
      createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }),
    },
    fetch: () => new Promise(() => {}),
  })
  if (alloc) countArrays()
  const { Downtown, createSim, starts, countyPoint, joinZilker, unpackZilker } = await import(pathToFileURL(file).href)
  starts.push({
    id: 'plaza',
    name: 'Plaza',
    at: countyPoint(-4.3, 5.6),
    yaw: 1.876,
    perk: '',
    gear: [],
    vehicle: '',
    advantage: '',
  })
  let world = JSON.parse(readFileSync(join(root, 'public/data/world.json'), 'utf8'))
  if (joinZilker && !first) {
    const park = readFileSync(join(root, 'public/data/zilker.bin'))
    world = joinZilker(world, await unpackZilker(park.buffer.slice(park.byteOffset, park.byteOffset + park.length)))
  }
  // Loading the physics module is a download, not part of the build.
  await (await import('@dimforge/rapier3d-compat')).init()
  const session = new Session()
  session.connect()
  const ask = (method, params) => {
    let result
    session.post(method, params, (error, r) => {
      if (error) throw Error(error.message)
      result = r
    })
    return result
  }
  if (profile) {
    ask('Profiler.enable')
    ask('Profiler.setSamplingInterval', { interval: 500 })
    ask('Profiler.start')
  }
  const seconds = {},
    blocks = {},
    bytes = {}
  const cpu = process.threadCpuUsage
    ? () => {
        const u = process.threadCpuUsage()
        return (u.user + u.system) / 1e6
      }
    : () => 0
  const busy = {}
  const heap = (stage, run) => {
    if (!alloc) return run()
    arrays = 0
    ask('HeapProfiler.startSampling', {
      samplingInterval: 32768,
      includeObjectsCollectedByMajorGC: true,
      includeObjectsCollectedByMinorGC: true,
    })
    const done = (value) => {
      let total = arrays
      const walk = (node) => {
        total += node.selfSize
        node.children.forEach(walk)
      }
      const made = ask('HeapProfiler.stopSampling').profile
      walk(made.head)
      if (typeof alloc === 'string') writeFileSync(`${alloc}.${stage}.heapprofile`, JSON.stringify(made))
      bytes[stage] = total
      return value
    }
    const value = run()
    return value instanceof Promise ? value.then(done) : done(value)
  }
  const timed = (stage, run) =>
    heap(stage, () => {
      const from = performance.now(),
        spent = cpu()
      const finish = (value) => {
        seconds[stage] = (performance.now() - from) / 1000
        busy[stage] = cpu() - spent
        return value
      }
      const value = run()
      return value instanceof Promise ? value.then(finish) : finish(value)
    })
  // As src/slices.ts runs them, without giving the page its turn.
  const drive = (stage, steps) => {
    let from = performance.now(),
      longest = 0
    for (;;) {
      const { done } = steps.next(),
        spent = performance.now() - from
      if (done || spent > 30) {
        longest = Math.max(longest, spent)
        from = performance.now()
      }
      if (done) break
    }
    blocks[stage] = longest / 1000
  }
  const sim = await timed('sim', () => createSim(world, ['p1'], 'runner', { start }))
  let city
  timed('setup', () => {
    let steps
    city = new Downtown(sim, (s) => (steps = s))
    drive('setup', steps)
  })
  const { x, z } = sim.state.players.p1
  timed('stream', () => drive('stream', city.streaming(x, z, quality, true)))
  if (profile) writeFileSync(profile, JSON.stringify(ask('Profiler.stop').profile))
  let held = 0
  const seen = new Set(),
    all = gather(city)
  for (const a of Object.values(all))
    if (!seen.has(a.buffer)) {
      seen.add(a.buffer)
      held += a.byteLength
    }
  if (save) {
    const list = {},
      chunks = []
    let at = 0
    // The simulation the city was built for: its state, solids and ground.
    const ground = new Float32Array(200 * 200)
    for (let i = 0; i < ground.length; i++)
      ground[i] = city.ground(-900 + (i % 200) * 8.13, -500 + Math.floor(i / 200) * 9.17)
    all['sim/state'] = new TextEncoder().encode(JSON.stringify(sim.state))
    all['city/ground'] = ground
    for (const [name, a] of Object.entries(all)) {
      const data = Buffer.from(a.buffer, a.byteOffset, a.byteLength)
      list[name] = {
        type: a.constructor.name,
        length: a.length,
        at,
        hash: createHash('sha1').update(data).digest('hex'),
      }
      at += Math.ceil(data.length / 8) * 8
      chunks.push(data, Buffer.alloc(Math.ceil(data.length / 8) * 8 - data.length))
    }
    writeFileSync(save + '.json', JSON.stringify(list))
    writeFileSync(save + '.bin', '')
    const { appendFileSync } = await import('node:fs')
    for (const c of chunks) if (c.length) appendFileSync(save + '.bin', c)
  }
  process.stdout.write('\n@' + JSON.stringify({ seconds, blocks, bytes, busy, held }) + '\n')
  process.exit(0)
}

function child(job) {
  const r = spawnSync(
    process.execPath,
    ['--max-old-space-size=6000', process.argv[1], '--one=' + JSON.stringify(job)],
    {
      encoding: 'utf8',
      maxBuffer: 1 << 28,
      cwd: job.root,
    }
  )
  const line = r.stdout.split('\n').find((l) => l.startsWith('@'))
  if (!line) throw Error('The build failed:\n' + r.stdout.slice(-2000) + r.stderr.slice(-4000))
  return JSON.parse(line.slice(1))
}

function compare(a, b, joined) {
  const types = {
    Float32Array,
    Float64Array,
    Uint32Array,
    Uint16Array,
    Uint8Array,
    Int16Array,
    Int32Array,
    Int8Array,
  }
  const [A, B] = [a, b].map((f) => ({
    list: JSON.parse(readFileSync(f + '.json', 'utf8')),
    bin: readFileSync(f + '.bin'),
  }))
  const view = (s, e) =>
    new types[e.type](
      s.bin.buffer.slice(
        s.bin.byteOffset + e.at,
        s.bin.byteOffset + e.at + e.length * types[e.type].BYTES_PER_ELEMENT
      )
    )
  // Unit vectors kept in whole numbers, by how far each may be rounded.
  const steps = { Int8Array: 127, Int16Array: 32767 }
  const directions = (s, e) => {
    const list = view(s, e),
      wide = e.type === 'Int8Array' ? 4 : 3
    const out = new Float32Array((list.length / wide) * 3)
    for (let i = 0; i < out.length; i++) out[i] = list[((i / 3) | 0) * wide + (i % 3)] / (steps[e.type] ?? 1)
    return out
  }
  let same = 0,
    near = 0,
    rounded = 0
  const wrong = []
  // With the park joined, what the first map drew has other neighbours in the
  // tree, so each of its arrays is looked for by content.
  if (joined) {
    const others = {}
    const lost = new Map()
    const have = new Set(Object.values(B.list).map((e) => e.hash))
    for (const [name, e] of Object.entries(A.list)) {
      if (have.has(e.hash)) {
        same++
        continue
      }
      const list = /position$/.test(name) && view(A, e)
      if (!list) {
        if (!/^city\./.test(name)) wrong.push(name)
        else {
          const kind = name.split('/').pop()
          others[kind] = (others[kind] ?? 0) + 1
        }
        continue
      }
      const box = [Infinity, Infinity, -Infinity, -Infinity]
      for (let i = 0; i < list.length; i += 3) {
        lost.set(`${list[i]},${list[i + 1]},${list[i + 2]}`, name)
        box[0] = Math.min(box[0], list[i])
        box[1] = Math.min(box[1], list[i + 2])
        box[2] = Math.max(box[2], list[i])
        box[3] = Math.max(box[3], list[i + 2])
      }
      wrong.push(`${name}: x ${Math.round(box[0])} to ${Math.round(box[2])}, z ${Math.round(box[1])} to ${Math.round(box[3])}`)
    }
    // A mesh across the park's edge is another one, though most of it stands
    // where it did. These are the corners that are nowhere any more.
    for (const [name, e] of Object.entries(B.list)) {
      if (!/position$/.test(name)) continue
      const list = view(B, e)
      for (let i = 0; i < list.length; i += 3) lost.delete(`${list[i]},${list[i + 1]},${list[i + 2]}`)
    }
    const gone = new Map()
    for (const [at, name] of lost) {
      const [x, , z] = at.split(',').map(Number),
        g = gone.get(name) ?? [0, Infinity, Infinity, -Infinity, -Infinity]
      gone.set(name, [g[0] + 1, Math.min(g[1], x), Math.min(g[2], z), Math.max(g[3], x), Math.max(g[4], z)])
    }
    for (const [name, [n, x, z, X, Z]] of gone)
      wrong.push(`  ${name}: ${n} corners gone, x ${x.toFixed(1)} to ${X.toFixed(1)}, z ${z.toFixed(1)} to ${Z.toFixed(1)}`)
    return { same, near, rounded: JSON.stringify(others), wrong }
  }
  for (const name of new Set([...Object.keys(A.list), ...Object.keys(B.list)])) {
    const p = A.list[name],
      q = B.list[name]
    if (!p || !q) {
      wrong.push(`${name}: only in the ${p ? 'other' : 'new'} build`)
      continue
    }
    if (p.hash === q.hash && p.type === q.type) {
      same++
      continue
    }
    if (name.endsWith('/normal') && p.type !== q.type) {
      const x = directions(A, p),
        y = directions(B, q)
      const allowed = 0.5 / (steps[p.type] ?? Infinity) + 0.5 / (steps[q.type] ?? Infinity) + 1e-6
      const off = x.length === y.length ? x.filter((v, i) => !(Math.abs(v - y[i]) <= allowed)).length : x.length
      if (off) wrong.push(`${name}: ${off} of ${x.length} differ by more than the rounding (${p.type}, ${q.type})`)
      else rounded++
      continue
    }
    if (p.length !== q.length) {
      wrong.push(`${name}: ${p.length} ${p.type} became ${q.length} ${q.type}`)
      continue
    }
    const x = view(A, p),
      y = view(B, q)
    let most = 0,
      count = 0
    for (let i = 0; i < x.length; i++) {
      const d = Math.abs(x[i] - y[i]) * (p.type === 'Int16Array' ? 1 / 32767 : 1)
      if (d) count++
      if (!(d <= most)) most = d
    }
    if (p.type === q.type && most <= 1e-4) near++
    else wrong.push(`${name}: ${count} of ${x.length} differ by up to ${most} (${p.type}, ${q.type})`)
  }
  return { same, near, rounded, wrong }
}

if (flags.one) await one(JSON.parse(flags.one))
else {
  mkdirSync('.cache', { recursive: true })
  const folder = mkdtempSync(resolve('.cache/city-build-'))
  try {
    const root = resolve(flags.root === true || !flags.root ? '.' : flags.root)
    const file = join(folder, 'city.mjs')
    await bundle(root, file)
    const starts = flags.start ? String(flags.start).split(',') : ['plaza', 'congress']
    const qualities = String(flags.quality ?? 1)
      .split(',')
      .map(Number)
    const base = { file, root, phone: flags.phone, first: flags.first }
    if (flags.same || flags.beside) {
      const other = flags.beside ? root : resolve(flags.same),
        otherFile = join(folder, 'other.mjs')
      await bundle(other, otherFile)
      const park =
        !!flags.beside || (!flags.first && existsSync(join(root, 'src/zilker.ts')) && !existsSync(join(other, 'src/zilker.ts')))
      let failed = false
      for (const start of starts)
        for (const quality of qualities) {
          child({ ...base, start, quality, save: join(folder, 'new') })
          child({ ...base, file: otherFile, root: other, start, quality, save: join(folder, 'old'), first: flags.first || flags.beside })
          const { same, near, rounded, wrong } = compare(join(folder, 'old'), join(folder, 'new'), park)
          console.log(
            park
              ? `${start} ${names[quality]}: ${same} of the old arrays kept, ${wrong.length} meshes or states changed, other arrays: ${rounded}`
              : `${start} ${names[quality]}: ${same} arrays identical, ${near} within 1e-4, ${rounded} normals equal but for rounding, ${wrong.length} different`
          )
          for (const w of wrong.slice(0, 60)) console.log('  ' + w)
          failed ||= wrong.length > 0
        }
      if (failed) process.exitCode = 1
    } else {
      const runs = Number(flags.runs ?? 1),
        rows = []
      const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
      for (const start of starts)
        for (const quality of qualities) {
          const all = []
          for (let i = 0; i < runs; i++)
            all.push(
              child({
                ...base,
                start,
                quality,
                profile: i ? undefined : flags.profile && resolve(flags.profile),
              })
            )
          const pick = (f) => middle(all.map(f)),
            sum = (o) => Object.values(o).reduce((a, b) => a + b, 0)
          const row = { start, quality: names[quality] }
          for (const stage of ['sim', 'setup', 'stream'])
            row[stage + ' s'] = +pick((r) => r.seconds[stage]).toFixed(2)
          row['total s'] = +pick((r) => sum(r.seconds)).toFixed(2)
          row['cpu s'] = +pick((r) => sum(r.busy)).toFixed(2)
          row['block ms'] = Math.round(pick((r) => Math.max(...Object.values(r.blocks))) * 1000)
          if (flags.alloc) {
            const { bytes } = child({
              ...base,
              start,
              quality,
              alloc: flags.alloc === true || resolve(flags.alloc),
            })
            for (const stage of ['sim', 'setup', 'stream'])
              row[stage + ' MB'] = Math.round(bytes[stage] / 1e6)
          }
          row['kept MB'] = Math.round(all[0].held / 1e6)
          rows.push(row)
        }
      console.table(rows)
    }
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
}
