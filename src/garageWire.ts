import * as T from 'three'
import { wireRuns } from './garageFace'
import { garagePoint } from './garagePlan'

// One small picture holds both weaves: diamonds above, upright pickets below.
// It repeats along a run. At a distance the wires melt into a grey film.
const size = 128
let finish: T.MeshLambertMaterial | undefined
function material() {
  if (finish) return finish
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.lineCap = 'square'
  const line = (a: number, b: number, x: number, y: number, w: number, color: string) => {
    c.strokeStyle = color
    c.lineWidth = w
    c.beginPath()
    c.moveTo(a, b)
    c.lineTo(x, y)
    c.stroke()
  }
  c.save()
  c.beginPath()
  c.rect(0, 0, size, 64)
  c.clip()
  for (let i = -4; i < 12; i++) {
    line(i * 16, 0, i * 16 + 64, 64, 2.1, '#6d706a')
    line(i * 16, 64, i * 16 + 64, 0, 2.1, '#7e8179')
  }
  c.restore()
  for (let i = 0; i < 8; i++) {
    line(i * 16 + 8, 68, i * 16 + 8, 128, 3.4, '#2c6a49')
    line(i * 16 + 7.2, 68, i * 16 + 7.2, 128, 1, '#4d8d6b')
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.RepeatWrapping
  map.anisotropy = 4
  finish = new T.MeshLambertMaterial({
    map,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.03,
    side: T.DoubleSide,
  })
  return finish
}

export function wireGeometry() {
  const pos: number[] = [],
    uv: number[] = [],
    idx: number[] = []
  for (const { u, v, U, V, y, h, link } of wireRuns()) {
    const length = Math.hypot(U - u, V - v)
    // The diamonds repeat upward every 27 cm, a tall screen every storey.
    const n = Math.max(1, Math.round(h / (link ? 0.27 : 3.05)))
    const S = length / (link ? 0.54 : 0.96)
    const [t0, t1] = link ? [0.5, 1] : [0.012, 0.46]
    const [x, z] = garagePoint(u, v),
      [X, Z] = garagePoint(U, V)
    for (let i = 0; i < n; i++) {
      const k = pos.length / 3,
        lo = y + (h * i) / n,
        hi = y + (h * (i + 1)) / n
      pos.push(x, lo, z, X, lo, Z, X, hi, Z, x, hi, z)
      uv.push(0, t0, S, t0, S, t1, 0, t1)
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
export function garageWire() {
  const mesh = new T.Mesh(wireGeometry(), material())
  mesh.castShadow = false
  mesh.receiveShadow = true
  return mesh
}
