import data from './data/waterloo.json'

let gone = 0
/** What the terrain lacks in Waterloo Park, on the raster of src/creekBeds.ts: pipeline/waterloo-ground.mjs. */
export const parkGround = { cells: data.cells.map((d: number) => (gone += d)), cuts: data.cuts as number[] }
