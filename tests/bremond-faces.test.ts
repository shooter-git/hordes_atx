import assert from 'node:assert/strict'
import test from 'node:test'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { bremondExterior } from '../src/bremond'
import {
  faulk,
  history,
  isBremond,
  john,
  walter,
  porches,
  pierre,
  chateau,
  eugene,
  houston,
  northCottage,
  boarding,
  robinson,
} from '../src/bremondPlan'
import { Batch, type V } from '../src/mesh'
import { city, down, pos } from './lavacaChecks'

// Capture the paired oak door leaves before smaller panels and trim are
// applied. Narrow window inserts in the same finish do not count as doors.
class Exterior extends Batch {
  thresholds: [Vector3, Vector3][] = []
  override quad(a: V, b: V, c: V, d: V, color: number, u = 1, w = 1, ao = 1, off = 0) {
    if (color === 0x553327 && d[1] - a[1] > 2.45) {
      const left = new Vector3(...a),
        right = new Vector3(...b)
      const normal = right
        .clone()
        .sub(left)
        .cross(new Vector3(0, 1, 0))
        .normalize()
      this.thresholds.push([left.lerp(right, 0.5), normal])
    }
    super.quad(a, b, c, d, color, u, w, ao, off)
  }
}
for (const near of [true, false]) {
  const models = new Map<string, { g: Exterior; mesh: MeshBVH }>()
  const model = (id: string) => {
    if (!models.has(id)) {
      const g = new Exterior()
      bremondExterior(
        city.world.buildings.find((b) => b.id === id)!,
        g,
        city.ground,
        near
      )
      models.set(id, { g, mesh: new MeshBVH(g.geo()) })
    }
    return models.get(id)!
  }
  const side = (id: string, u: number, v: number, h: number, du: number, dv: number) => {
    const ray = new Ray(pos(u, v, h), pos(du, dv, 0))
    return model(id)
      .mesh.raycast(ray, DoubleSide)
      .sort((a, b) => a.distance - b.distance)
  }
  test('John house gable faces Seventh and Walter house has one upper wall, near=' + near, () => {
    for (const u of [-425, -422]) {
      const hit = side(john, u, 645, 39.16, 0, -1)[0]
      assert.ok(hit && hit.distance < 3.5 && hit.face!.normal.dot(pos(0, 1, 0)) > 0.95)
    }
    for (const v of [575.65, 577.16, 578.66, 579.96, 581.33]) {
      const hits = side(walter, -466, v, 37.18, -1, 0)
      assert.ok(hits.length && hits[0].distance < 3.5)
      assert.ok(
        hits.length === 1 || hits[1].distance - hits[0].distance > 0.001,
        'coplanar panes or stone at ' + v
      )
    }
  })
  test('Window glass is visible through both entry bays on Ninth, near=' + near, () => {
    for (const u of [-443.25, -436.32]) {
      const hit = side(history, u, 470, 35.06, 0, 1)[0]
      assert.ok(hit && model(history).g.uv[2 * hit.face!.a] < -5000, 'window behind wall at ' + u)
    }
  })
  test('Both faces of the History Center staircase point outward, near=' + near, () => {
    // The walls widen at the seventh step of the middle flight.
    for (const [v, y, half] of [
      [463.1, 30.56, 2.12],
      [468.95, 32.05, 2.12],
      [469.55, 32.24, 5.11],
      [473.1, 33.12, 5.11],
    ])
      for (const sign of [-1, 1]) {
        const hit = side(history, -440.21 + sign * (half + 2), v, y, -sign, 0)[0]
        assert.ok(
          hit && Math.abs(hit.distance - 1.84) < 0.07 && hit.face!.normal.dot(pos(sign, 0, 0)) > 0.95
        )
      }
    for (const u of [-443.5, -436.5]) {
      const tread = (v: number) =>
        model(history).mesh.raycastFirst(new Ray(pos(u, v, 34), down), DoubleSide)
      assert.equal(tread(469.19), null, 'premature widening of the middle flight')
      const start = pos(u, 469.25, 34)
      const first = tread(469.25)
      assert.ok(first && Math.abs(first.point.y - 32.35) < 0.01)
      assert.ok(Math.abs(city.ground(start.x, start.z) - 32.2) < 0.01)
    }
  })
  test('Accessible treads follow sloped foot support to within one riser, near=' + near, () => {
    const entrances: Record<keyof typeof porches, string> = {
      johnSouth: john,
      johnEast: john,
      pierre,
      eugene,
      houston,
      chateau,
      east: chateau,
      boarding,
      cottage: northCottage,
      robinson,
    }
    for (const key of Object.keys(porches) as (keyof typeof porches)[]) {
      const [u, v, top, , run, du, dv] = porches[key]
      const { mesh } = model(entrances[key])
      for (const offset of [-0.4, 0, 0.4]) {
        let measured = 0
        for (let d = 0.031; d < run; d += 0.05) {
          const start = pos(u + d * du + offset * dv, v + d * dv - offset * du, top + 0.1)
          if (city.blocked(start.x, start.z, 0.3)) continue
          const hit = mesh.raycastFirst(new Ray(start, down))
          assert.ok(hit, key + ' missing tread')
          const rise = hit.point.y - city.ground(start.x, start.z)
          assert.ok(rise > -0.005 && rise < 0.18, [key, offset, d, rise].join())
          measured++
        }
        assert.ok(measured > run / 0.1, key + ' obstructed approach')
      }
    }
  })
  test('Door panels face the approach and the sills clear the grade, near=' + near, () => {
    const findings: string[] = []
    let count = 0
    for (const b of city.world.buildings.filter((b) => isBremond(b.id))) {
      const { g, mesh } = model(b.id)
      for (const [base, out] of g.thresholds) {
        count++
        // Cast above handrails. At least one of three openings must face
        // outside the building without an intervening projecting bay.
        const right = out.clone().cross(down)
        const open = [-0.32, 0, 0.32].some((t) => {
          const origin = base.clone().addScaledVector(out, 5).addScaledVector(right, t)
          origin.y += 1.7
          const hit = mesh.raycastFirst(new Ray(origin, out.clone().negate()), DoubleSide)
          return hit && Math.abs(hit.distance - 5) < 0.05 && hit.face!.normal.dot(out) > 0.99
        })
        if (!open) findings.push(b.id + ' hidden')
        const p = base.clone().addScaledVector(out, 0.26)
        const landing = mesh.raycastFirst(
          new Ray(p.clone().addScaledVector(down, -0.22), down),
          DoubleSide
        )
        const step = p.y - Math.max(city.ground(p.x, p.z), landing?.point.y ?? -Infinity)
        if (step < -0.12 || step > 0.25) findings.push(b.id + ' sill ' + step.toFixed(2))
      }
    }
    assert.ok(count >= 12)
    assert.ok(model(faulk).g.thresholds.length)
    assert.deepEqual(findings, [])
  })
}
