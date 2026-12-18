import * as T from 'three'

// The Gorger: a hulking amalgam of everything it has eaten. A fused mass of
// bodies on two stumped legs, knuckle-walking on huge forearms, with bone
// spines along its back. What was its head is a slumped, eyeless knob; it
// feeds through a maw that splits its chest open from collarbone to gut,
// lined with ribs for teeth. The bodies it eats do not vanish: their arms,
// heads and shoulders push out of its flanks and back, still twitching, more
// of them the more it has eaten.
//
// Built at the height of an ordinary infected (about 1.64 m to the top of the
// hump) and scaled by the simulation's build() for its size. Front is -z.

// Damp, not glossy.
const hide = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })
const seam = new T.MeshStandardMaterial({ color: 0x8a0d12, emissive: 0x220000, roughness: 0.25 })
const bone = new T.MeshStandardMaterial({ color: 0xd8ccb0, roughness: 0.55 })
const throat = new T.MeshStandardMaterial({ color: 0x220205, emissive: 0x140000, roughness: 0.3 })
const gum = new T.MeshStandardMaterial({ color: 0xa0202a, emissive: 0x2a0204, roughness: 0.22 })
// The swallowed: greyed skin and what is left of their clothes.
const skins = [0xa98a78, 0x7d5c48, 0x5a4033, 0xc4a592].map((color) => new T.MeshStandardMaterial({ color, roughness: 0.75 }))
const rags = [0x2d4560, 0x6e2626, 0x3b5233, 0x9c937c, 0x2a2a2e].map((color) => new T.MeshStandardMaterial({ color, roughness: 0.9 }))

// Folds of tissue, pushing a surface in and out and mottling it from a dead
// grey-violet hide to sickly yellow and deep bruise.
const fold = (x: number, y: number, z: number, seed: number) => Math.sin(x * 4.7 + seed) * Math.sin(y * 5.3 + seed * 1.7) * Math.sin(z * 4.1 - seed) + 0.45 * Math.sin(x * 10 + z * 8 + seed * 3)
function mottle(g: T.BufferGeometry, seed: number, amp: number) {
  const a = g.attributes.position,
    colour: number[] = []
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i),
      f = fold(x, y, z, seed),
      k = 1 + f * amp
    a.setXYZ(i, x * k, y * k, z * k)
    const sick = Math.max(0, f) * 0.5,
      bruise = Math.max(0, -f) * 0.6
    colour.push(0.085 + sick * 0.09 + bruise * 0.06, 0.08 + sick * 0.07 - bruise * 0.05, 0.085 - sick * 0.03 - bruise * 0.01)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  g.computeVertexNormals()
  return g
}
const lumpy = (seed: number, amp = 0.16) => mottle(new T.SphereGeometry(1, 26, 18), seed, amp)
const lumps = [0.4, 1.3, 2.2, 3.1, 4.6, 5.5].map((s) => lumpy(s))
const ball = new T.SphereGeometry(1, 14, 10)
const capsule = mottle(new T.CapsuleGeometry(1, 1, 4, 10), 2.7, 0.04)
const fang = new T.ConeGeometry(1, 1, 6)
// Half a ring: one rib.
const arc = new T.TorusGeometry(1, 0.09, 6, 14, Math.PI)

function mesh(geo: T.BufferGeometry, mat: T.Material, [x, y, z]: number[], [sx, sy, sz]: number[], rot?: number[]) {
  const o = new T.Mesh(geo, mat)
  o.position.set(x, y, z)
  o.scale.set(sx, sy, sz)
  if (rot) o.rotation.set(rot[0], rot[1], rot[2])
  return o
}
function joint(name: string, [x, y, z]: number[]) {
  const g = new T.Group()
  g.name = name
  g.position.set(x, y, z)
  return g
}
// A limb segment hanging down from its pivot, r thick and len long.
const segment = (mat: T.Material, r: number, len: number, z = 0) => mesh(capsule, mat, [0, -len / 2, z], [r, len / 2, r])

// One swallowed body's remains, pushing out through the hide.
function remains(kind: number, n: number) {
  const g = new T.Group(),
    skin = skins[n % skins.length],
    rag = rags[n % rags.length]
  if (kind === 0) {
    // An arm, reaching out of the flank.
    const upper = segment(rag, 0.05, 0.2)
    const elbow = joint('twitch', [0, -0.24, 0])
    elbow.add(segment(skin, 0.042, 0.2), mesh(ball, skin, [0, -0.25, 0], [0.05, 0.065, 0.03]))
    g.add(upper, elbow)
  } else if (kind === 1) {
    // A ribcage burst out through the hide, a hand still caught in it.
    for (let k = 0; k < 4; k++) {
      const rib = mesh(arc, bone, [0, 0.07 - k * 0.05, 0], [0.11 - k * 0.012, 0.11 - k * 0.012, 0.11], [Math.PI / 2 + 0.25, 0, 0])
      g.add(rib)
    }
    g.add(mesh(capsule, bone, [0, -0.02, 0.05], [0.014, 0.12, 0.014]))
    const hand = joint('twitch', [0.06, -0.03, -0.06])
    hand.add(segment(skin, 0.035, 0.12), mesh(ball, skin, [0, -0.16, 0], [0.04, 0.05, 0.025]))
    g.add(hand)
  } else {
    // A shoulder and an arm, still in its shirt.
    g.add(mesh(lumps[n % lumps.length], rag, [0, 0, 0], [0.13, 0.1, 0.1]))
    const arm = joint('twitch', [0.1, -0.02, 0])
    arm.add(segment(skin, 0.045, 0.32))
    arm.rotation.z = 0.6
    g.add(arm)
  }
  return g
}

// Where the swallowed surface, in the order they appear as it feeds:
// position on the torso, and the direction they push out.
const slots: [number, number[], number[]][] = [
  [0, [0.5, 0.45, 0.02], [0, 0, -1.9]],
  [1, [-0.34, 0.88, 0.22], [-0.5, 0, 0.4]],
  [2, [-0.52, 0.3, 0.05], [0, 0, 0.3]],
  [0, [-0.3, 0.62, 0.4], [1.2, 0.4, 0.6]],
  [1, [0.4, 0.2, -0.28], [0.2, 0.4, 0]],
  [0, [0.18, 0.86, 0.36], [1.5, -0.3, -0.4]],
  [2, [0.42, 0.72, 0.28], [0.6, 0, -0.8]],
  [1, [-0.22, 0.08, -0.38], [-0.4, -0.3, 0]],
  [0, [-0.56, 0.5, -0.12], [0.2, 0, 1.7]],
  [1, [0.05, 0.98, 0.1], [-0.3, 0, 0]],
]

export function gorgerModel(): T.Group {
  const root = new T.Group()
  const body = joint('body', [0, 0.55, 0])
  root.add(body)
  const torso = joint('torso', [0, 0, 0])
  body.add(torso)
  // The fused mass: gut, chest, hump and shoulders.
  torso.add(
    mesh(lumps[0], hide, [0, 0.22, -0.06], [0.48, 0.34, 0.42]),
    mesh(lumps[1], hide, [0, 0.52, -0.06], [0.58, 0.42, 0.46]),
    mesh(lumps[2], hide, [0, 0.8, 0.14], [0.5, 0.36, 0.42]),
    mesh(lumps[3], hide, [-0.44, 0.72, 0], [0.27, 0.25, 0.27]),
    mesh(lumps[4], hide, [0.44, 0.72, 0], [0.27, 0.25, 0.27]),
  )
  // Raw seams where bodies have fused into it.
  for (const [x, y, z, a, b] of [
    [-0.36, 0.4, -0.3, 0.3, 0.5],
    [0.38, 0.55, -0.26, -0.2, -0.4],
    [0.3, 0.86, 0.38, 0.9, 0.3],
    [-0.46, 0.25, 0.14, 0, 0.2],
    [0.1, 0.18, 0.4, 1.3, 0],
  ])
    torso.add(mesh(capsule, seam, [x, y, z], [0.022, 0.16, 0.022], [a, 0, b]))
  // Spines: ribs and vertebrae broken out along the back.
  for (let i = 0; i < 7; i++) {
    const t = i / 6
    torso.add(mesh(fang, bone, [Math.sin(i * 2.3) * 0.06, 1.08 - t * 0.5, 0.2 + t * 0.32], [0.05 + 0.025 * Math.sin(i), 0.3 - t * 0.1, 0.05], [-0.6 - t * 0.6, 0, Math.sin(i * 1.7) * 0.25]))
  }
  // The maw: a vertical split down the chest, opening like doors.
  const maw = joint('maw', [0, 0.4, -0.5])
  maw.scale.set(1.25, 1.05, 1.25)
  maw.add(mesh(ball, throat, [0, 0, 0.06], [0.16, 0.34, 0.09]))
  // Ribs across the back of the throat.
  for (let k = 0; k < 4; k++) maw.add(mesh(capsule, bone, [0, -0.18 + k * 0.12, 0.08], [0.014, 0.07, 0.014], [0, 0, Math.PI / 2]))
  for (const side of [-1, 1]) {
    const lip = joint(side < 0 ? 'lipL' : 'lipR', [side * 0.17, 0, 0.02])
    lip.add(mesh(lumps[5], gum, [-side * 0.06, 0, -0.02], [0.06, 0.3, 0.055]))
    // Ribs for teeth along the inner edge, jutting across the gap.
    for (let k = 0; k < 8; k++) {
      const y = -0.29 + k * 0.083
      lip.add(mesh(fang, bone, [-side * 0.15, y, -0.05], [0.028, 0.15 - Math.abs(y) * 0.12, 0.028], [-0.35, 0, side * 1.45]))
    }
    maw.add(lip)
  }
  torso.add(maw)
  // What was its head: slumped forward on the hump, eyeless, jaw hanging.
  // No head: it tore free long ago. A raw stump of broken vertebrae stands
  // where it was, and the maw below is its only face.
  const head = joint('head', [0, 0.98, -0.22])
  head.add(mesh(lumps[5], seam, [0, 0, 0], [0.12, 0.06, 0.12]))
  for (let k = 0; k < 4; k++) head.add(mesh(fang, bone, [Math.sin(k * 2.4) * 0.05, 0.06 + k * 0.035, Math.cos(k * 2.4) * 0.04], [0.035 - k * 0.006, 0.09, 0.035 - k * 0.006], [-0.5 + Math.sin(k) * 0.4, 0, Math.cos(k * 1.9) * 0.5]))
  torso.add(head)
  // Arms: long and thick, forearms bigger than the upper arm, with bone
  // claws for knuckles.
  for (const side of [-1, 1]) {
    const shoulder = joint(side < 0 ? 'armL' : 'armR', [side * 0.55, 0.72, -0.02])
    shoulder.add(segment(hide, 0.12, 0.4))
    shoulder.add(mesh(lumps[1], hide, [side * 0.03, -0.18, -0.03], [0.15, 0.19, 0.15]))
    const elbow = joint('elbow', [0, -0.48, 0])
    elbow.add(segment(hide, 0.14, 0.42), mesh(lumps[4], hide, [0, -0.4, -0.02], [0.2, 0.19, 0.19]))
    const hand = joint('hand', [0, -0.56, 0])
    hand.add(mesh(lumps[0], hide, [0, -0.04, -0.04], [0.16, 0.08, 0.17]))
    for (let k = 0; k < 4; k++) hand.add(mesh(fang, bone, [(k - 1.5) * 0.07, -0.08, -0.17], [0.025, 0.12, 0.025], [-2.1, 0, 0]))
    elbow.add(hand)
    shoulder.add(elbow)
    torso.add(shoulder)
  }
  // Legs: short, thick and bowed, on splayed feet.
  for (const side of [-1, 1]) {
    const hip = joint(side < 0 ? 'legL' : 'legR', [side * 0.26, 0.02, 0.04])
    // Solid, overlapping masses: a huge thigh, a short thick shin, a
    // splayed foot.
    hip.add(mesh(lumps[5], hide, [side * 0.02, -0.12, 0], [0.2, 0.22, 0.2]))
    const knee = joint('knee', [0, -0.28, -0.02])
    knee.add(mesh(lumps[1], hide, [0, -0.08, 0.01], [0.14, 0.15, 0.14]))
    knee.add(mesh(lumps[3], hide, [0, -0.22, -0.06], [0.16, 0.06, 0.22]))
    for (let k = 0; k < 3; k++) knee.add(mesh(fang, bone, [(k - 1) * 0.07, -0.24, -0.27], [0.022, 0.08, 0.022], [-1.6, 0, 0]))
    hip.add(knee)
    body.add(hip)
  }
  // The swallowed, hidden until it has eaten enough of them.
  const eaten = joint('eaten', [0, 0, 0])
  slots.forEach(([kind, at, out], n) => {
    const r = remains(kind, n)
    // Pushed out through the hide, not buried in it.
    r.position.set(at[0] * 1.22, at[1] + 0.02, at[2] * 1.22)
    r.rotation.set(out[0], out[1], out[2])
    r.visible = false
    eaten.add(r)
  })
  torso.add(eaten)
  // A soft shadow to sit it on the street.
  const shade = new T.Mesh(new T.CircleGeometry(0.75, 24), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false }))
  shade.rotation.x = -Math.PI / 2
  shade.position.y = 0.03
  shade.name = 'shade'
  root.add(shade)
  return root
}

export type GorgerPose = {
  // Gait phase in radians and how fast it is going, 0 to 1.
  t: number
  pace: number
  // 0 to 1 through a swing; 0 when not attacking.
  swing: number
  eating: boolean
  hit: number
  // Seconds since it died; 0 while alive.
  dead: number
  // Bodies eaten.
  mass: number
  time: number
}

const part = (o: T.Object3D, name: string) => o.getObjectByName(name)!
export function animateGorger(o: T.Group, p: GorgerPose) {
  const body = part(o, 'body'),
    torso = part(o, 'torso'),
    maw = part(o, 'maw'),
    head = part(o, 'head')
  const s = Math.sin(p.t),
    c = Math.cos(p.t),
    pace = p.pace,
    breath = Math.sin(p.time * 1.4)
  // A heavy, rolling stomp: the body drops onto each footfall and sways
  // over the planted leg.
  body.position.y = 0.55 - Math.abs(s) * 0.035 * pace
  body.rotation.set(0, s * 0.06 * pace, s * 0.09 * pace)
  for (const [name, k] of [['legL', 1], ['legR', -1]] as const) {
    const leg = part(o, name)
    leg.rotation.x = k * s * 0.5 * pace
    leg.children.find((q) => q.name === 'knee')!.rotation.x = Math.max(0, -k * c) * 0.7 * pace
  }
  // Hunched far forward, breathing deep.
  let lean = 0.62 + breath * 0.02,
    armUp = 0,
    open = 0.26 + 0.08 * breath
  // Knuckle-walking: each arm swings with the opposite leg.
  let swingL = -0.05 - s * 0.45 * pace,
    swingR = -0.05 + s * 0.45 * pace
  if (p.eating) {
    // Bent low over the dead, scooping them into its chest.
    lean = 0.95
    open = 0.65 + 0.3 * Math.sin(p.time * 5)
    swingL = -1.1 + 0.4 * Math.sin(p.time * 3)
    swingR = -1.1 - 0.4 * Math.sin(p.time * 3)
  }
  if (p.swing > 0) {
    // Rears back with both arms overhead, then hammers them down.
    const w = p.swing
    const up = w < 0.45 ? w / 0.45 : Math.max(0, 1 - (w - 0.45) / 0.2)
    const down = w < 0.45 ? 0 : Math.min(1, (w - 0.45) / 0.15) * (1 - Math.max(0, (w - 0.8) / 0.2))
    armUp = up
    lean = lean * (1 - up) - 0.15 * up + 0.75 * down
    swingL = swingR = -0.3 - 2.5 * up + 0.4 * down
    open = Math.max(open, 0.9 * Math.sin(w * Math.PI))
  }
  lean -= p.hit * 0.9
  torso.rotation.x = lean
  torso.scale.setScalar(1 + breath * 0.025)
  for (const [name, swing, k] of [['armL', swingL, -1], ['armR', swingR, 1]] as const) {
    const arm = part(o, name)
    arm.rotation.set(swing, 0, k * (0.18 + armUp * 0.25))
    arm.children.find((q) => q.name === 'elbow')!.rotation.x = -0.25 - armUp * 0.4
  }
  part(maw, 'lipL').rotation.y = -open * 1.15
  part(maw, 'lipR').rotation.y = open * 1.15
  head.rotation.set(-0.3, 0, 0)
  // The swallowed: more of them surface as it eats, and they never stop
  // moving.
  const shown = p.mass > 0 ? Math.min(10, 1 + Math.floor(p.mass / 2.6)) : 0
  part(o, 'eaten').children.forEach((r, i) => {
    r.visible = i < shown
    if (!r.visible) return
    const twitch = r.getObjectByName('twitch')
    const jerk = Math.sin(p.time * (3 + i * 0.7) + i * 2.1) * (Math.sin(p.time * 0.9 + i) > 0.6 ? 0.5 : 0.12)
    if (twitch) twitch.rotation.set(jerk, 0, jerk * 0.6)
    else r.rotation.y = jerk * 0.2
  })
  if (p.dead > 0) {
    // Topples forward onto its arms and chest, and stays there.
    const d = Math.min(1, p.dead / 1.4),
      fall = d * d
    body.rotation.set(fall * 1.25, 0, fall * 0.2)
    body.position.y = 0.55 - fall * 0.22
    torso.rotation.x = 0.3
    part(o, 'armL').rotation.set(-1.4 * fall, 0, -0.9 * fall)
    part(o, 'armR').rotation.set(-1.2 * fall, 0, 1.1 * fall)
    part(maw, 'lipL').rotation.y = -0.5
    part(maw, 'lipR').rotation.y = 0.5
  }
}
