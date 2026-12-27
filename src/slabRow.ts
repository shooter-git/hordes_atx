/** Past this second texture coordinate the sidewalks' material draws grass (src/concrete.ts). */
export const grassFrom = 20
/**
 * The second texture coordinate for paving that is told by its place on the
 * map, which would run past the mark. The step is a whole number of joints.
 */
export const slabRow = (v: number) => v - 2000
