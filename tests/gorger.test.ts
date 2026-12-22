import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { anatomy } from '../src/creatures/gorger'
import { gorgerMoves } from '../src/creatures/gorgerMind'
import { readForms } from '../src/creatures/model'
import { Rig } from '../src/creatures/rig'
import { GorgerBody, loadGorger } from '../src/gorger'

const file = readFileSync('public/models/creatures/gorger.bin')
await MeshoptDecoder.ready
const forms = readForms(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer, MeshoptDecoder)

test('the Gorger’s three bodies share a skeleton, and each is drawn at three levels of detail', () => {
  assert.deepEqual([...forms.keys()], ['small', 'grown', 'huge'])
  const names = forms.get('small')!.bones.map((b) => b.name)
  let last = 0
  for (const f of forms.values()) {
    assert.deepEqual(f.bones.map((b) => b.name), names)
    assert.ok(f.height > last * 1.3, 'each stands well over the one before')
    last = f.height
    const tris = f.levels.map((g) => g.index!.count / 3)
    assert.ok(tris[0] <= 60000 && tris[1] <= 23000 && tris[2] <= 8000, tris.join(' / '))
    const weights = f.levels[0].getAttribute('skinIndex')
    for (let i = 0; i < weights.count; i += 97) assert.ok(weights.getX(i) < names.length)
  }
})

test('every move has a clip on every body, and none puts a hand or the bag through the street', () => {
  for (const f of forms.values()) {
    const { limbs, gait, sways, clips } = anatomy(f)
    for (const m of gorgerMoves) {
      assert.ok(clips.has(m.name), m.name)
      if (m.time && !clips.get(m.name)!.loop) assert.ok(Math.abs(clips.get(m.name)!.time - m.time) < 0.01, `${m.name} lasts as long as the move`)
      if (m.name.startsWith('death')) continue
      const rig = new Rig(f.bones, { limbs, gait, sways })
      for (const [name, clip] of clips) rig.add(name, clip)
      const o = new T.Group()
      rig.play(m.name)
      for (const l of limbs ?? []) if (l.name.startsWith('arm')) rig.plant(l.name, 0)
      const soft = ['crop1', 'crop2', 'crop3', 'hand_l', 'hand_r'].map((b) => rig.index(b))
      for (let i = 0; i < Math.max(2, m.time) * 60; i++) {
        rig.update(o, 1 / 60, new T.Vector3(), 0, (p) => void (p.y = 0))
        for (const b of soft) assert.ok(rig.pos[b].y > -0.05 * f.height, `${f.name} ${m.name}: ${rig.names[b]} at ${rig.pos[b].y.toFixed(2)} m, ${(i / 60).toFixed(2)} s in`)
      }
    }
  }
})

// What they spill, the marks they leave, and the lake over the Drowned.
test('a frame rehearsed behind the menu meets every shader the creatures need, and few of them', async () => {
  await loadGorger()
  const body = new GorgerBody()
  const shaders = new Set<string>()
  body.object.traverse((o) => {
    assert.ok(o.visible)
    const m = (o as T.Mesh).material as T.Material | undefined
    if (m) shaders.add(m.type + m.customProgramCacheKey())
    assert.ok(!(o as T.Light).isLight, 'a new light would remake every shader in the game')
  })
  assert.ok(shaders.size && shaders.size <= 3, [...shaders].join())
  body.dispose()
  assert.equal(body.object.parent, null)
})
