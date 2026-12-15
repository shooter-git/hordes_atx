import survey from './data/eighth.json'
import type { Building, Point } from './world'
import { avenue } from './avenuePlan'

type FaceCut = [Point, Point, number, number]
type Part = [string, number | null, number, Point[], FaceCut[]]
export const eighth: Record<string, Part[]> = survey as unknown as Record<string, Part[]>
export const isEighth = (id: string) => id === '733229' || id === '655370'
export const terraceColumns = [540.78, 547.08, 553.36].map((v) => avenue(-53.79, v))
export function eighthPlates(b: Building): [Point[], number | null, number][] {
  return (eighth[b.id] ?? []).map(([, base, top, p]) => [p, base, top])
}
