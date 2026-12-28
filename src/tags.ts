// Where the name of a thing in the street stands on the screen: over the thing,
// but clear of the words and the buttons that are there to be read and pressed.

/** Something a tag keeps clear of, in pixels. `under`: the tag goes below it, not above. */
export type Box = { left: number; right: number; top: number; bottom: number; under?: boolean }
/** How high a tag is, and how far one is moved before it no longer says what it belongs to. */
export const tag = { high: 25, far: 130 }
/** The foot of a tag `wide` pixels to either side of x, which would stand on y; nothing where there is no room for it. */
export function standing(x: number, y: number, wide: number, boxes: readonly Box[]): number | undefined {
  let at = y
  for (let n = 0; n <= boxes.length; n++) {
    const b = boxes.find((b) => x + wide > b.left && x - wide < b.right && at > b.top && at - tag.high < b.bottom)
    if (!b) return Math.abs(at - y) > tag.far ? undefined : at
    at = b.under ? b.bottom + tag.high + 4 : b.top - 4
  }
}
