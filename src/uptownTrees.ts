import * as T from 'three'
import data from './data/uptownTrees.json'
import { grove } from './trees'

type Row = [number, number, number, number, number]
/** Crowns the 2017 flight found on the campus, the malls and the side streets. */
export const uptownTrees = (data as [number, number, number, number][]).map(([x, z, h, w]): Row => [x, z, h, w, 0])

type Cell = { x: number; z: number; distance: number; trees: unknown[]; details?: T.Group }
// Street detail ends a few hundred metres out. Past it the campus keeps its
// canopy as light trees: one trunk and three leaf sprays each, a draw per cell.
// South of it only the crowns of src/woods.ts do, along the creeks and the railway.
export class Canopy {
  readonly group = new T.Group()
  private made = new Map<Cell, T.Group>()
  update(cells: Iterable<Cell>, ground: (x: number, z: number) => number, quality: number, all = false) {
    const range = [620, 950, 2300, 3200][quality]
    let left = all ? Infinity : 1
    for (const c of cells) {
      let trees = this.made.get(c)
      const show = !c.details && c.distance < range
      if (!trees && show && left > 0) {
        const rows = c.trees.filter((t): t is Row => (t as number[]).length === 5 && (c.z < -250 || (t as Row)[4] === 1))
        trees = rows.length ? grove(rows, ground, true) : new T.Group()
        for (const m of trees.children) m.receiveShadow = false
        this.made.set(c, trees)
        this.group.add(trees)
        left--
      }
      if (trees) trees.visible = show
    }
  }
}
