// The creatures, for a frame rehearsed behind the menu: src/render.ts puts one
// of these in the scene so every shader they need is made before play. The
// Gorger itself lives in src/creatures/; one skin shader serves every creature.
import * as T from 'three'
import { Menagerie } from './creatures/menagerie'
import { Mess } from './creatures/mess'
import { Scars } from './creatures/scars'
import { Wake } from './creatures/wake'

/** Settles once the creatures' bodies are here, or have kept a run waiting long enough. */
export async function loadGorger() {
  // The horde starts the fetch in the same breath as this is asked.
  await Promise.resolve()
  await Promise.race([Menagerie.current?.loading, new Promise((resolve) => setTimeout(resolve, 12000))])
}

/** One of every creature that has arrived, and one of everything they spill. */
export class GorgerBody {
  readonly object = new T.Group()
  private readonly views = Menagerie.current?.samples() ?? []
  constructor() {
    for (const v of this.views) this.object.add(v.object)
    this.object.add(new Mess(), new Scars(), new Wake().mesh)
    this.object.traverse((o) => (o.visible = true))
  }
  dispose() {
    // Their skins go back for the first creatures to wear, shaders and all.
    for (const v of this.views) v.dispose()
    this.object.removeFromParent()
  }
}
