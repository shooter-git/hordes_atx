// North bank of Lady Bird Lake. Elevations at City trail vertices from
// USGS 3097433c3 class 2 returns within 0.75 m, relative to the lake.
// The eastern approach, upper spur, switchback and western approach.
// Blend the first and last paths onto the replacement crossing, which
// postdates the survey. The last 12 m east continue the 80 m sample.
const paths = [
  [
    [-449.6, 1356.2, 3.38],
    [-443.0, 1359.55, 3.38],
    [-442.1, 1360, 3.45],
    [-434.9, 1364.4, 3.615],
    [-412.9, 1380, 3.48],
    [-383.85, 1402.04, 3.185],
    [-371.85, 1411.15, 3.18],
  ],
  [
    [-553.4, 1234.4, 11.74],
    [-545.0, 1236.9, 11.84],
    [-536.7, 1239.8, 11.92],
    [-528.5, 1243.1, 11.97],
    [-510.6, 1251.2, 12.08],
    [-500.7, 1254.9, 12.15],
    [-484.3, 1260.5, 12.39],
    [-478.2, 1263.4, 12.5],
    [-472.4, 1266.9, 12.61],
    [-465.5, 1272.4, 12.74],
    [-463.3, 1275.6, 12.81],
    [-461.4, 1281.0, 12.93],
    [-460.4, 1282.2, 12.97],
    [-459.1, 1282.9, 13.02],
  ],
  [
    [-521.4, 1297.5, 4.57],
    [-521.1, 1295.0, 4.665],
    [-521.8, 1293.3, 4.78],
    [-522.6, 1292.4, 4.87],
    [-543.5, 1277.2, 6.64],
    [-546.6, 1275.2, 6.94],
    [-551.3, 1273.5, 7.355],
    [-552.3, 1272.8, 7.385],
    [-553.1, 1271.8, 7.43],
    [-553.6, 1269.7, 7.49],
    [-553.4, 1268.3, 7.52],
    [-552.5, 1266.6, 7.59],
    [-550.8, 1265.6, 7.66],
    [-549.0, 1265.6, 7.71],
    [-541.1, 1270.0, 8.28],
    [-538.6, 1270.6, 8.48],
    [-536.1, 1270.2, 8.62],
    [-531.7, 1267.6, 9.07],
    [-527.5, 1266.1, 9.24],
    [-523.4, 1265.9, 9.53],
    [-518.8, 1266.9, 9.87],
    [-514.3, 1268.3, 10.12],
    [-509.9, 1270.1, 10.36],
    [-499.3, 1275.2, 10.97],
    [-492.9, 1277.7, 11.29],
    [-486.3, 1279.7, 11.65],
    [-460.2, 1286.3, 13.03],
  ],
  [
    [-562.6, 1277.2, 4.21],
    [-549.3, 1282.9, 4.26],
    [-537.5, 1289.9, 4.39],
    [-529.6, 1294.0, 4.44],
    [-521.4, 1297.5, 4.57],
    [-501.2, 1319.3, 3.62],
    [-497.6, 1324.3, 3.46],
    [-494.3, 1329.7, 3.38],
  ],
]

// Blend nearby projections at the shared fork and along the tight hairpin.
// A nearest-segment switch alone would introduce a step across each bend.
const segments = paths.flatMap((path) =>
  path.slice(1).map(([X, Z, Y], i) => {
    const [x, z, y] = path[i]
    const a = X - x,
      b = Z - z
    return {
      x,
      z,
      y,
      a,
      b,
      rise: Y - y,
      scale: 1 / (a * a + b * b),
      left: Math.min(x, X) - 5,
      right: Math.max(x, X) + 5,
      top: Math.min(z, Z) - 5,
      bottom: Math.max(z, Z) + 5,
    }
  })
)

export function butlerGrade(x: number, z: number, bare: number) {
  if (x < -568 || x > -365 || z < 1229 || z > 1417) return bare
  let nearest = 25,
    weighted = 0,
    total = 0
  for (const line of segments) {
    if (x < line.left || x > line.right || z < line.top || z > line.bottom) continue
    const dx = x - line.x,
      dz = z - line.z
    const t = Math.min(1, Math.max(0, (dx * line.a + dz * line.b) * line.scale))
    const d2 = (dx - t * line.a) ** 2 + (dz - t * line.b) ** 2
    if (d2 >= 25) continue
    nearest = Math.min(nearest, d2)
    const w = ((25 - d2) / (d2 + 0.5)) ** 2
    weighted += w * (line.y + line.rise * t)
    total += w
  }
  if (!total) return bare
  return bare + (weighted / total - bare) * Math.min(1, (5 - Math.sqrt(nearest)) / 2.6)
}
