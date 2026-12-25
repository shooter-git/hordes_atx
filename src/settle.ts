import * as T from 'three'
import { rollingFrame } from './fleet'
import { knocked, modelledFrame } from './fleetModel'
import type { Pos, Vehicle } from './sim'
import { eachPortion } from './streetVisibility'

// Fit the underside of a static prop to the same triangles the player sees.
// Raycasts only run when a prop enters a loaded block or changes position.
const up = new T.Vector3(0, 1, 0)
const down = new T.Vector3(0, -1, 0)
const probe = new T.Raycaster(new T.Vector3(), down, 0, 1.2)
const normal = new T.Vector3()
const slope = new T.Vector3()
const face = new T.Triangle()
const still = new T.Matrix4()
const lateral = new T.Vector3()
const forward = new T.Vector3()
const basis = new T.Matrix4()

const point = new T.Vector3()
const level = () => Math.abs(normal.y) > 0.8

// The height of the nearest level triangle under the probe; its slope is left
// in `normal`. Streets hold a hundred thousand triangles each, so this looks
// only at the parts and triangles that have the probe inside their bounds.
function nearest(meshes: T.Mesh[]) {
  let best = Infinity,
    height: number | undefined
  slope.copy(up)
  const { origin } = probe.ray
  for (const mesh of meshes) {
    const g = mesh.geometry
    const position = g.attributes.position as T.BufferAttribute
    // A phone lets go of vertices nobody should ask for again (src/memory.ts).
    // Resting a few centimetres off beats losing the whole frame.
    if (!position.array) continue
    if (!still.equals(mesh.matrixWorld) || !g.index || !(mesh.material instanceof T.Material)) {
      for (const hit of probe.intersectObject(mesh, false)) {
        if (hit.distance >= best || !hit.face) continue
        normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld)
        if (level()) {
          best = hit.distance
          height = hit.point.y
          slope.copy(normal)
        }
      }
      continue
    }
    const { side } = mesh.material
    eachPortion(g, origin.x, origin.z, (indices, start, end) => {
      const xyz = position.array
      for (let i = start; i < end; i += 3) {
        const a = indices[i] * 3,
          b = indices[i + 1] * 3,
          c = indices[i + 2] * 3
        // Rounding may put a hit a hair outside.
        const { x, z } = origin
        if (Math.min(xyz[a], xyz[b], xyz[c]) > x + 1e-3 || Math.max(xyz[a], xyz[b], xyz[c]) < x - 1e-3) continue
        if (Math.min(xyz[a + 2], xyz[b + 2], xyz[c + 2]) > z + 1e-3 || Math.max(xyz[a + 2], xyz[b + 2], xyz[c + 2]) < z - 1e-3) continue
        face.a.fromArray(xyz, a)
        face.b.fromArray(xyz, b)
        face.c.fromArray(xyz, c)
        const hit =
          side === T.BackSide
            ? probe.ray.intersectTriangle(face.c, face.b, face.a, true, point)
            : probe.ray.intersectTriangle(face.a, face.b, face.c, side === T.FrontSide, point)
        if (!hit) continue
        const distance = origin.distanceTo(point)
        if (distance >= best || distance > probe.far) continue
        face.getNormal(normal).normalize()
        if (level()) {
          best = distance
          height = point.y
          slope.copy(normal)
        }
      }
    })
  }
  normal.copy(slope)
  return height
}

export function settle(object: T.Group, p: Pos, yaw: number, meshes: T.Mesh[], track = 0, extent = 0) {
  const c = Math.cos(yaw),
    s = Math.sin(yaw)
  const sample = (u: number, v: number) => {
    const x = p.x + c * u - s * v,
      z = p.z + s * u + c * v
    probe.ray.origin.set(x, p.y + 0.6, z)
    const hit = nearest(meshes)
    if (hit === undefined) normal.copy(up)
    else if (normal.y < 0) normal.negate()
    return hit ?? p.y
  }
  if (extent) {
    const a = sample(-track, -extent),
      b = sample(track, -extent)
    const d = sample(-track, extent),
      e = sample(track, extent)
    const dz = (d + e - a - b) / (4 * extent)
    const dx = (b + e - a - d) / (4 * track)
    lateral.set(c, T.MathUtils.clamp(dx, -0.22, 0.22), s)
    forward.set(-s, T.MathUtils.clamp(dz, -0.22, 0.22), c).normalize()
    normal.crossVectors(forward, lateral).normalize()
    lateral.crossVectors(normal, forward)
    object.quaternion.setFromRotationMatrix(basis.makeBasis(lateral, normal, forward))
    object.position.set(p.x, (a + b + d + e) / 4, p.z)
  } else {
    const y = sample(0, 0)
    object.position.set(p.x, y + 0.002, p.z)
    object.quaternion.setFromUnitVectors(up, normal)
    object.rotateY(-yaw)
  }
}

export function wheelSpans(v: Vehicle): [number, number] {
  switch (v.name) {
    case 'Pickup':
      return [0.9, 1.66]
    case 'City bus':
      return [1.11, 3.93]
    case 'Fire truck':
      return [1.11, 2.64]
    case 'Golf cart':
      return [0.57, 0.87]
    case 'Pedicab':
      return [0.55, 0.7]
    case 'E-scooter':
      return [0.1, 0.46]
    case 'Bike':
      return [0.1, 0.54]
    case 'Tesla Model 3':
      return [0.795, 1.4375]
    case 'Tesla Model Y':
      return [0.818, 1.445]
    case 'Cybertruck':
      return [0.862, 1.818]
    case 'Cybercab':
      return [0.765, 1.42]
    case 'Waymo':
      return [0.812, 1.495]
    case 'Zoox':
      return [0.8, 1.325]
    case 'State trooper SUV':
      return [0.862, 1.535]
    default:
      return [0.82, 1.425]
  }
}

// Render-only history. It never enters saves, network packets or the fixed tick.
function chassis(object: T.Group, v: Vehicle) {
  const frame = modelledFrame(object) ?? rollingFrame(object)
  if (!frame) return
  object.children[0].visible = false
  object.add(frame)
  const wheels = frame.children.slice(1).map((mesh) => ({
    mesh,
    x: mesh.position.x,
    z: mesh.position.z,
    radius: mesh.position.y,
    y: 0,
    spin: 0,
  }))
  const front = Math.min(...wheels.map((w) => w.z))
  const rear = Math.max(...wheels.map((w) => w.z))
  return {
    frame,
    wheels,
    front,
    rear,
    track: Math.max(...wheels.map((w) => w.x)),
    x: v.x,
    z: v.z,
    yaw: v.yaw,
    speed: v.speed,
    y: v.y,
    velocity: 0,
    pitch: 0,
    roll: 0,
    steer: 0,
    first: true,
  }
}
const motion = new WeakMap<T.Group, NonNullable<ReturnType<typeof chassis>>>()
const clamp = T.MathUtils.clamp

/**
 * Returns true when the exterior was posed here. False leaves the renderer in
 * charge of the ordinary parked, wreck and watercraft transforms.
 */
export function vehiclePose(
  object: T.Group,
  v: Vehicle,
  ground: (x: number, z: number) => number,
  dt: number
): boolean {
  let m = motion.get(object)
  if (!v.hp || (!v.speed && !v.driver) || v.name === 'Kayak' || v.name === 'Pontoon boat') {
    if (m) {
      object.remove(m.frame)
      object.children[0].visible = true
      motion.delete(object)
    }
    return false
  }
  if (!m) {
    m = chassis(object, v)
    if (!m) return false
    motion.set(object, m)
  }
  object.userData.stamp = undefined
  const c = Math.cos(v.yaw),
    s = Math.sin(v.yaw)
  const length = m.rear - m.front
  let nose = 0,
    tail = 0,
    cross = 0,
    frontCount = 0,
    rearCount = 0,
    sides = 0
  for (const w of m.wheels) {
    const height = ground(v.x + c * w.x - s * w.z, v.z + s * w.x + c * w.z)
    // A wheel just outside a bridge deck should not pull the chassis down
    // to the river. The simulation owns the centre contact at these edges.
    w.y = Number.isFinite(height) && Math.abs(height - v.y) < 1.6 ? height : v.y
    if (w.z === m.front) {
      nose += w.y
      frontCount++
    }
    if (w.z === m.rear) {
      tail += w.y
      rearCount++
    }
    if (w.x !== 0) {
      cross += Math.sign(w.x) * w.y
      sides += Math.abs(w.x)
    }
  }
  nose /= frontCount
  tail /= rearCount
  const center = (nose * m.rear - tail * m.front) / length
  const deltaX = v.x - m.x,
    deltaZ = v.z - m.z
  const reset = m.first || dt > 0.25 || deltaX * deltaX + deltaZ * deltaZ > Math.max(4, dt * dt * 2500)
  const step = Number.isFinite(dt) ? clamp(dt, 0, 0.1) : 0
  const distance = reset ? 0 : deltaX * s - deltaZ * c
  const turn = reset ? 0 : Math.atan2(Math.sin(v.yaw - m.yaw), Math.cos(v.yaw - m.yaw))
  const angular = step > 0 ? turn / step : 0
  const acceleration = !reset && step > 0 ? (v.speed - m.speed) / step : 0
  const pitch = clamp((tail - nose) / length - clamp(acceleration * 0.0026, -0.045, 0.033), -0.26, 0.26)
  const lean = m.track
    ? clamp(v.speed * angular * 0.0033, -0.055, 0.055)
    : clamp(-v.speed * angular * 0.019, -0.36, 0.36)
  const roll = clamp((sides ? cross / sides : 0) + lean, -0.36, 0.36)
  const response = reset ? 1 : 1 - Math.exp(-step * 16)
  m.pitch += (pitch - m.pitch) * response
  m.roll += (roll - m.roll) * response
  m.steer += (clamp((angular * length) / (v.speed || 1), -0.55, 0.55) - m.steer) * response
  if (reset) {
    m.velocity = 0
    m.y = center
  } else {
    // Exact critically damped vertical spring for a constant target height.
    const rate = 23,
      decay = Math.exp(-rate * step)
    const displacement = m.y - center,
      k = m.velocity + displacement * rate
    m.y = center + clamp((displacement + k * step) * decay, -0.105, 0.105)
    m.velocity = clamp((m.velocity - k * step * rate) * decay, -3, 3)
  }
  lateral.set(c, m.roll, s)
  forward.set(-s, m.pitch, c).normalize()
  normal.crossVectors(forward, lateral).normalize()
  lateral.crossVectors(normal, forward)
  object.quaternion.setFromRotationMatrix(basis.makeBasis(lateral, normal, forward))
  object.position.set(v.x, m.y, v.z)
  for (const w of m.wheels) {
    // A turn shortens the inside path and increases the inside steering
    // angle. Spin follows actual displacement, including stops and reverse.
    const steer = w.z === m.front ? -Math.atan(m.steer / (1 - (m.steer * w.x) / length)) : 0
    w.spin = (w.spin - (distance - turn * w.x) / (w.radius * Math.cos(steer))) % (2 * Math.PI)
    const offset = (w.y - m.y - w.x * lateral.y - w.z * forward.y) / normal.y
    const travel = Math.min(w.radius * 0.39, 0.16)
    w.mesh.position.y = w.radius + clamp(offset, -travel, travel)
    // Knocked back with the metal round it.
    const knock = knocked(object, w.x, w.radius, w.z)
    if (knock) {
      w.mesh.position.x = w.x + knock[0]
      w.mesh.position.z = w.z + knock[2]
    }
    w.mesh.rotation.set(w.spin, steer, 0, 'YXZ')
  }
  m.x = v.x
  m.z = v.z
  m.yaw = v.yaw
  m.speed = v.speed
  m.first = false
  return true
}
