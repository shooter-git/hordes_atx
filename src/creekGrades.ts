// Render-only cuts at 10 m raster vertices in local metres. Apply before
// fitting creeks, to both terrain levels, without changing City.ground.
// For each crossing, constrain the water at every vertex of every clipped
// water/pavement triangle pair to sit at least 10.03 mm below the pavement
// (30 micrometres for Float32 rounding). Minimize the largest cut, then
// total cut, in whole millimetres using the raster's barycentric weights.
const cuts = [
  // Shoal Creek Trail, roads 1398 and 1420
  [-1010, 740, 80],
  [-1010, 750, 231],
  [-1000, 740, 231],
  [-1070, 320, 92],
  [-1060, 310, 92],
  // Red River Street, road 70
  [440, 350, 49],
  [450, 340, 48],
  // Sidewalks 3672 and 5168
  [500, -460, 30],
  [510, -470, 31],
  [550, -930, 44],
  [560, -940, 44],
  // Sidewalks 1665 and 4945 already clear by about 2 mm
  [-1120, 120, 7],
  [-1110, 110, 8],
  [450, 370, 8],
  [460, 360, 8],
]

// The current raster spans -2400 to 3350 along z.
const depth = new Map(cuts.map(([x, z, mm]) => [10000 * x + z, mm / 1000]))

export function creekGrade(x: number, z: number) {
  return depth.get(10000 * x + z) ?? 0
}
