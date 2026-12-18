import * as T from 'three'
import { chute, type Rig } from './sim'

// A seven-cell ram-air BASE canopy, drawn from the simulation's rig state.
// The wing is rebuilt each frame from a handful of numbers: how far each
// cell has inflated, how far each brake line is pulled, and the bank.
//
// Geometry: a rectangular planform with an arc across the span, a thick
// Clark-Y-like section, cells that pillow between their ribs, open mouths
// along the lower leading edge and closed end panels. Lines run in four
// rows (A to D) from every rib to the four risers, with cascaded brake lines
// from the trailing edge to the rear risers' toggles. Rooftop jumps here are
// all below about 500 ft, where BASE rigs fly slider-off, so there is no
// slider. The pilot chute trails on its bridle from the top skin.
const cells = 7,
  ribs = cells + 1,
  across = cells * 6 + 1, // span samples: six per cell
  along = 15 // chord samples per surface

// Section thickness, fraction of chord, at x along the chord (0 nose, 1 tail).
function thickness(x: number) {
  return 0.17 * (2.97 * Math.sqrt(x) - 1.26 * x - 3.52 * x * x + 2.84 * x ** 3 - 1.04 * x ** 4) * 0.5
}
// Camber line height above the chord.
const camber = (x: number) => 0.045 * (1 - (2 * x - 1) ** 2)

// Wing colours: a black BASE wing with two signal-orange cells at the centre
// and grey end cells, a common pairing for low visibility on the object and
// a clear signal to a ground crew.
const fabric = [0x55595f, 0x2c2f33, 0x2c2f33, 0xe0641f, 0x2c2f33, 0x2c2f33, 0x55595f]

// Span positions of the ribs and of every sample, -1 to 1.
const ribAt = (i: number) => -1 + (2 * i) / cells

export class Parachute extends T.Group {
  private wing: T.Mesh
  private shape: T.BufferAttribute
  private lines: T.LineSegments
  private strands: T.BufferAttribute
  private pilot: T.Group
  private bridle: T.Line
  private toggles: T.Mesh[] = []
  private scratch = new T.Vector3()

  constructor() {
    super()
    // Upper and lower skins share one strip of quads per surface.
    const count = across * along * 2
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const index: number[] = [],
      lower: number[] = []
    const c = new T.Color()
    for (let s = 0; s < 2; s++)
      for (let i = 0; i < across; i++)
        for (let j = 0; j < along; j++) {
          const k = (s * across + i) * along + j
          const cell = Math.min(cells - 1, Math.floor(i / 6))
          // From below, daylight comes through the fabric: the lower skin
          // is drawn unlit at the cloth's transmitted shade.
          c.setHex(fabric[cell]).multiplyScalar(s ? 0.85 : 1)
          colors.set([c.r, c.g, c.b], k * 3)
          if (i < across - 1 && j < along - 1) {
            const a = k,
              b = k + along
            // The lower skin starts behind the open cell mouths.
            if (s === 1 && j < 1) continue
            ;(s ? lower : index).push(a, b, a + 1, b, b + 1, a + 1)
          }
        }
    // End panels close the outer cells.
    for (const i of [0, across - 1])
      for (let j = 0; j < along - 1; j++) {
        const u = i * along + j,
          l = (across + i) * along + j
        index.push(u, l, u + 1, l, l + 1, u + 1)
      }
    const geometry = new T.BufferGeometry()
    this.shape = new T.BufferAttribute(positions, 3)
    this.shape.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position', this.shape)
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    geometry.setIndex([...index, ...lower])
    geometry.addGroup(0, index.length, 0)
    geometry.addGroup(index.length, lower.length, 1)
    this.wing = new T.Mesh(geometry, [
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.78, metalness: 0 }),
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    ])
    this.wing.frustumCulled = false
    this.wing.castShadow = true
    this.add(this.wing)

    // 4 rows of lines per rib plus a brake cascade, each a segment to its riser.
    const strands = (ribs * 4 + ribs) * 2 + 4 * 2
    this.strands = new T.BufferAttribute(new Float32Array(strands * 3), 3)
    this.strands.setUsage(T.DynamicDrawUsage)
    const lineGeometry = new T.BufferGeometry()
    lineGeometry.setAttribute('position', this.strands)
    this.lines = new T.LineSegments(lineGeometry, new T.LineBasicMaterial({ color: 0xc9c4b8, transparent: true, opacity: 0.85 }))
    this.lines.frustumCulled = false
    this.add(this.lines)

    // Pilot chute: a mesh-skirted dome on a 2.7 m bridle.
    this.pilot = new T.Group()
    const dome = new T.Mesh(
      new T.SphereGeometry(0.55, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2),
      new T.MeshStandardMaterial({ color: 0x1d1e21, side: T.DoubleSide, roughness: 0.8 })
    )
    const skirt = new T.Mesh(
      new T.CylinderGeometry(0.55, 0.3, 0.32, 14, 1, true),
      new T.MeshStandardMaterial({ color: 0x55585c, side: T.DoubleSide, transparent: true, opacity: 0.55 })
    )
    skirt.position.y = -0.16
    this.pilot.add(dome, skirt)
    this.add(this.pilot)
    const bridle = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3))
    this.bridle = new T.Line(bridle, new T.LineBasicMaterial({ color: 0xe8e2d4 }))
    this.bridle.frustumCulled = false
    this.add(this.bridle)

    for (let i = 0; i < 2; i++) {
      const toggle = new T.Mesh(new T.BoxGeometry(0.05, 0.11, 0.03), new T.MeshStandardMaterial({ color: 0xe0641f }))
      this.toggles.push(toggle)
      this.add(toggle)
    }
  }

  dispose() {
    this.traverse((o) => {
      if (o instanceof T.Mesh || o instanceof T.Line) {
        o.geometry.dispose()
        for (const m of [o.material].flat()) m.dispose()
      }
    })
  }
  // Place the wing for a rig in its current phase. The group's origin is the
  // jumper's shoulders; the caller turns it to the heading and bank.
  pose(rig: Rig, time: number) {
    const span = chute.span,
      chord = chute.chord,
      lift = chute.lines
    const deploying = rig.phase === 'deploy'
    // Opening sequence after the throw: the pilot chute catches air, lifts
    // the bag to line stretch, then the cells pressurize from the centre out.
    const t = deploying ? rig.t / chute.opening : rig.phase === 'canopy' ? 1 : 0
    const stretch = T.MathUtils.clamp((t - 0.05) / 0.3, 0, 1)
    const inflate = T.MathUtils.clamp((t - 0.35) / 0.65, 0, 1)
    this.visible = rig.phase === 'deploy' || rig.phase === 'canopy' || rig.phase === 'down'
    if (!this.visible) return
    const collapse = rig.phase === 'down' ? Math.min(1, rig.t / 1.2) : 0
    const height = lift * (0.25 + 0.75 * stretch) * (1 - collapse * 0.9)
    const p = this.shape.array as Float32Array
    const arc = 0.62 // the tips hang 0.62 m below the centre
    for (let s = 0; s < 2; s++)
      for (let i = 0; i < across; i++) {
        const u = -1 + (2 * i) / (across - 1)
        const cell = Math.min(cells - 1, Math.floor(i / 6)),
          frac = (i % 6) / 6
        // Centre cells fill first; each takes about a third of the inflation.
        const order = Math.abs(cell - 3) / 3
        const fill = T.MathUtils.clamp((inflate - order * 0.45) / 0.55, 0, 1) * (1 - collapse)
        // A bundle at line stretch, spreading to full span as the cells fill.
        const width = 0.12 + 0.88 * fill
        const pillow = Math.sin(Math.PI * frac) ** 2 * 0.06 * chord * fill
        const brake = u < 0 ? rig.left : rig.right
        const flutter = (1 - fill) * Math.sin(time * 31 + i * 1.7) * 0.18
        for (let j = 0; j < along; j++) {
          const x = j / (along - 1)
          const half = thickness(Math.max(x, 0.002)) * chord * (0.25 + 0.75 * fill)
          let y = camber(x) * chord + (s ? -half : half + pillow * (x < 0.9 ? 1 : 0))
          // Pulled brakes curl the rear third of the wing down.
          const tail = Math.max(0, (x - 0.66) / 0.34)
          y -= tail * tail * brake * (0.35 + 0.45 * Math.abs(u)) * chord * 0.32
          const k = ((s * across + i) * along + j) * 3
          p[k] = u * (span / 2) * width
          p[k + 1] = height - arc * u * u * fill + y + flutter * (1 - x)
          p[k + 2] = (x - 0.32) * chord * (0.4 + 0.6 * fill) - 0.2
        }
      }
    this.shape.needsUpdate = true
    this.wing.geometry.computeVertexNormals()
    this.wing.geometry.computeBoundingSphere()

    // Lines from each rib's attachment rows to the four riser tops, which
    // sit 0.45 m above the shoulders and 0.22 m either side.
    const l = this.strands.array as Float32Array
    let n = 0
    const put = (a: T.Vector3, b: T.Vector3) => {
      l.set([a.x, a.y, a.z, b.x, b.y, b.z], n)
      n += 6
    }
    const riser = (side: number, rear: boolean) => this.scratch.set(side * 0.22, 0.45, rear ? 0.06 : -0.06).clone()
    const surface = (i: number, x: number) => {
      const k = ((across + i) * along + Math.round(x * (along - 1))) * 3
      return new T.Vector3(p[k], p[k + 1], p[k + 2])
    }
    for (let r = 0; r < ribs; r++) {
      const i = Math.round(((ribAt(r) + 1) / 2) * (across - 1))
      const side = ribAt(r) < 0 ? -1 : 1
      for (const [row, x] of [0.08, 0.3, 0.52, 0.74].entries()) put(surface(i, x), riser(side, row > 1))
      // Brake lines cascade from the tail to the toggle on the rear riser.
      const toggle = riser(side, true)
      toggle.y -= 0.2 + (side < 0 ? rig.left : rig.right) * 0.55
      put(surface(i, 1), toggle)
    }
    // Risers from the harness to their tops.
    for (const side of [-1, 1])
      for (const rear of [false, true]) {
        const top = riser(side, rear)
        put(new T.Vector3(side * 0.18, 0, 0), top)
      }
    this.strands.needsUpdate = true
    ;(this.lines.geometry as T.BufferGeometry).setDrawRange(0, n / 3)
    for (const [i, side] of [-1, 1].entries()) {
      const toggle = this.toggles[i]
      toggle.position.set(side * 0.22, 0.25 - (side < 0 ? rig.left : rig.right) * 0.55, 0.06)
    }

    // The pilot chute leads on the bridle, then trails above the top skin.
    const top = new T.Vector3(0, height + thickness(0.3) * chord + 0.1, -0.2)
    const leading = deploying && t < 0.35
    const pc = leading
      ? new T.Vector3(0, T.MathUtils.lerp(0.5, lift + 2.4, Math.min(1, t / 0.35)), T.MathUtils.lerp(0.4, 0.6, t))
      : top.clone().add(new T.Vector3(0, 1.4, 2.2 * (1 - collapse)))
    this.pilot.position.copy(pc)
    this.pilot.visible = rig.phase !== 'down' || collapse < 0.8
    const b = this.bridle.geometry.getAttribute('position') as T.BufferAttribute
    const from = leading ? new T.Vector3(0, 0.2, 0.2) : top
    b.setXYZ(0, from.x, from.y, from.z)
    b.setXYZ(1, pc.x, pc.y - 0.3, pc.z)
    b.needsUpdate = true
  }
}
