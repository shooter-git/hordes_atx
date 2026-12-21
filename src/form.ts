import art from './data/form.json'
import type { Coated } from './coatings'

type Surface = { points: string; triangles: string; colors: number[][] }
type Design = { shell: Surface; motion: Surface; load?: Surface }
const designs = new Map<string, Design>([
  ['Pistol', art.ash],
  ['Shotgun', art.cedar],
  ['Rifle', art.olive],
  ['Scoped rifle', art.sand],
  ['Revolver', art.steel],
  ['Flare gun', art.ember],
  ['Lever-action', art.hickory],
  ['Double-barrel', art.briar],
])

function decode(s: string) {
  return new DataView(Uint8Array.from(atob(s), (v) => v.charCodeAt(0)).buffer)
}
function apply(batch: Coated, surface: Surface) {
  const data = decode(surface.points)
  const first = batch.pos.length / 3
  let i = 0
  for (const [color, count] of surface.colors) {
    for (let j = 0; j < count; j++, i += 9) {
      batch.vertex(
        data.getInt16(i, true) / 40000,
        data.getInt16(i + 2, true) / 40000,
        data.getInt16(i + 4, true) / 40000,
        color
      )
      batch.sculptedNormal(data.getInt8(i + 6), data.getInt8(i + 7), data.getInt8(i + 8))
    }
  }
  const indices = decode(surface.triangles)
  for (let j = 0; j < indices.byteLength; j += 2) batch.idx.push(first + indices.getUint16(j, true))
}
export function form(name: string, body: Coated, animated: Coated, base: Coated) {
  const design = designs.get(name)
  if (!design) return false
  apply(body, design.shell)
  apply(animated, design.motion)
  if (design.load) apply(base, design.load)
  return true
}
