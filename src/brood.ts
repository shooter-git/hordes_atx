import * as T from 'three'

// A Brood: a swollen mound of fused flesh about 2.6 m across and 1.6 m high,
// rooted to the floor at the back of a lobby. Pale, veined sacs bulge from
// it, the newest crawlers' cauls. It breathes slowly and heaves when it births.
// Wet, raw reds that hold their colour under bright lobby light.
const flesh = new T.MeshStandardMaterial({ color: 0x8a5a55, vertexColors: true, roughness: 0.45 })
const raw = new T.MeshStandardMaterial({ color: 0x5a3533, vertexColors: true, roughness: 0.4 })
const caul = new T.MeshStandardMaterial({ color: 0x6e5126, roughness: 0.25, transparent: true, opacity: 0.9 })
const vein = new T.MeshStandardMaterial({ color: 0x1c0a0c, roughness: 0.6 })
// Lumpy, not round: each sphere is pushed in and out by folds of tissue,
// and mottled from raw red to bruise.
function tissue(seed: number) {
  const g = new T.SphereGeometry(1, 28, 20),
    a = g.attributes.position,
    colour: number[] = [],
    c = new T.Color()
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i)
    const fold = Math.sin(x * 5.3 + seed) * Math.sin(y * 4.1 + seed * 2) * Math.sin(z * 6.7 - seed) + 0.5 * Math.sin(x * 11 + y * 9 + seed * 3)
    a.setXYZ(i, x * (1 + fold * 0.09), y * (1 + fold * 0.09), z * (1 + fold * 0.09))
    c.setRGB(0.42 + fold * 0.1, 0.1 + fold * 0.03, 0.09 + Math.max(0, -fold) * 0.08)
    colour.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  g.computeVertexNormals()
  return g
}
const lumps = [0, 1, 2, 3, 4].map(tissue)
const lump = new T.SphereGeometry(1, 16, 11)
const strand = new T.CylinderGeometry(0.035, 0.05, 1, 6)

export function broodModel(): T.Group {
  const g = new T.Group()
  const body = new T.Group()
  body.name = 'body'
  g.add(body)
  // Fused masses, largest at the centre, settling onto the floor.
  const masses: [number, number, number, number, number, number, T.Material][] = [
    [0, 0.62, 0, 1.15, 0.72, 1.0, flesh],
    [0.75, 0.42, 0.25, 0.7, 0.5, 0.62, raw],
    [-0.8, 0.4, -0.1, 0.72, 0.46, 0.66, flesh],
    [0.15, 0.36, 0.85, 0.62, 0.42, 0.55, raw],
    [-0.3, 0.98, -0.25, 0.6, 0.45, 0.55, flesh],
  ]
  for (const [i, [x, y, z, sx, sy, sz, m]] of masses.entries()) {
    const o = new T.Mesh(lumps[i % lumps.length], m)
    o.position.set(x, y, z)
    o.scale.set(sx, sy, sz)
    body.add(o)
  }
  // Translucent sacs on the flanks, each a crawler waiting to come out.
  const sacs = new T.Group()
  sacs.name = 'sacs'
  for (const [x, y, z, r] of [[0.95, 0.75, 0.55, 0.34], [-0.65, 0.95, 0.6, 0.3], [0.35, 1.25, -0.4, 0.26], [-1.05, 0.55, -0.55, 0.28]]) {
    const o = new T.Mesh(lump, caul)
    o.position.set(x, y, z)
    o.scale.set(r, r * 1.15, r)
    o.userData.r = r
    sacs.add(o)
  }
  body.add(sacs)
  // Dark veins running down into the floor.
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2,
      o = new T.Mesh(strand, vein)
    o.position.set(Math.cos(a) * 1.15, 0.35, Math.sin(a) * 0.95)
    o.scale.y = 0.9
    o.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6)
    body.add(o)
  }
  return g
}

// Slow breathing, with a heave for a second after a birth.
export function breathe(o: T.Group, t: number, heave: number) {
  const body = o.getObjectByName('body')!,
    sacs = o.getObjectByName('sacs')!
  const b = Math.sin(t * 1.3) * 0.04 + heave * Math.sin(t * 14) * 0.07
  body.scale.set(1 - b * 0.4, 1 + b, 1 - b * 0.4)
  sacs.children.forEach((c, i) => {
    const r = c.userData.r as number,
      k = 1 + Math.sin(t * 2.1 + i * 1.7) * 0.08
    c.scale.set(r * k, r * 1.15 * k, r * k)
  })
}
