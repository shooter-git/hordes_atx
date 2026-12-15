import { avenue, terraceFloor, parapet, canopy, eave } from './avenuePlan'
import { wall, type Face } from './frontage'
import { windowBand } from './windowGrid'
import type { Batch } from './mesh'

const alloy = 0xc8cbc6,
  white = 0xeeeae1,
  graphite = 0x353637
// A storefront and a second-floor gallery share a continuous return along
// Seventh. The canopy above the open terrace is structurally separate.
export function jones(g: Batch, light: Batch, near: boolean) {
  const east = wall(g, avenue(-53.45, 662.72), avenue(-53.45, 649.2), 0)
  const south = wall(g, avenue(-96, 662.42), avenue(-53.45, 662.84), 0)
  const box = (color: number, u: number, v: number, y: number, w: number, h: number, d: number) => {
    const [x, z] = avenue(u, v)
    g.box(color, x, y, z, w, h, d, -0.306)
  }
  function gallery(f: Face, n: number, columns: number) {
    const w = f.length / n
    f.box(white, f.m, (terraceFloor + parapet) / 2, -0.113, f.length, parapet - terraceFloor, 0.278)
    f.box(alloy, f.m, parapet, -0.1, f.length, 0.086, 0.33)
    f.plate(graphite, f.m, 23.24, 0.037, f.length, 4.36)
    f.box(graphite, f.m, 25.24, 0.106, f.length, 0.18, 0.218)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) * w
      f.plate(i % 4 === 1 ? 0x344955 : 0x3b474a, t, 23.42, 0.088, w - 0.094, 3.79)
      windowBand(g, 1, 0, i + 27)
      f.box(alloy, t - w / 2, 23.29, 0.109, 0.055, 4.08, 0.09)
      if (near) f.plate(0x997a51, t, 24.88, 0.118, w - 0.119, 0.037, light)
    }
    f.box(graphite, f.m, 24.5, 0.129, f.length, 0.072, 0.062)
    f.box(white, f.m, 21.41, 0.107, f.length, 0.74, 0.247)
    // A sparse grid of translucent blocks in the otherwise blind gallery.
    const rows = 3
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < columns; i++) {
        const x = ((i + 0.5) * f.length) / columns,
          y = 27.2 + j * 2.62
        f.plate(0xb9b7ac, x, y, 0.055, 0.31, 0.31)
        f.plate(0x84989c, x, y, 0.068, 0.241, 0.241)
        if (near) f.plate(0xdfd8b7, x, y, 0.078, 0.203, 0.203, light)
      }
  }
  gallery(east, 8, 14)
  gallery(south, 22, 45)
  // Canopy trace from the original City ring, including the short return.
  box(alloy, -52.43, 657.53, eave - 0.124, 2.09, 0.248, 13.84)
  box(alloy, -58.03, 663.48, eave - 0.124, 9.12, 0.248, 1.94)
  box(white, -51.39, 657.53, eave - 0.107, 0.081, 0.246, 13.87)
  box(white, -57, 664.45, eave - 0.107, 11.24, 0.246, 0.093)
  for (const x of [3.37, 5.05]) {
    east.box(graphite, x, 23.03, 0.156, 1.65, 3.23, 0.092)
    east.plate(0x31444e, x, 23.16, 0.226, 1.48, 2.48)
    east.box(alloy, x + (x < 4 ? 0.674 : -0.674), 22.92, 0.285, 0.047, 0.98, 0.088)
  }
  box(0x8e8981, -74.85, 655.81, terraceFloor + 0.016, 41.86, 0.032, 12.6)
  for (const u of [-92.8, -80.48, -68.16, -55.84]) {
    for (const v of [650.64, 660.98]) {
      const [x, z] = avenue(u, v)
      g.cyl(white, x, (40.99 + terraceFloor) / 2, z, 0.164, 40.99 - terraceFloor, 0, 0, near ? 12 : 6)
      if (near) g.cyl(alloy, x, 34.13, z, 0.238, 0.228)
    }
    box(alloy, u, 655.8, 40.82, 0.225, 0.417, 12.61)
  }
  box(0x938e84, -99.1, 651.75, 40.65, 3.2, 4.5, 2.9)
  box(0xbabbbb, -99.1, 651.75, 42.89, 3.24, 0.083, 2.94)
  // A narrow sloping fascia follows the outer returns above the street.
  const rim = (u: number, v: number, y: number): [number, number, number] => {
    const [x, z] = avenue(u, v)
    return [x, y, z]
  }
  const inner = [
    rim(-96, 649.34, canopy),
    rim(-53.63, 649.34, canopy),
    rim(-53.63, 662.22, canopy),
    rim(-96, 662.22, canopy),
  ]
  const outer = [
    rim(-96.41, 649.12, 41.05),
    rim(-52.72, 649.12, 40.89),
    rim(-52.72, 663.56, 40.92),
    rim(-96.41, 663.56, 40.96),
  ]
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      a = outer[i],
      b = outer[j]
    g.quad(inner[i], inner[j], b, a, alloy)
    g.quad(a, b, [b[0], b[1] - 0.086, b[2]], [a[0], a[1] - 0.086, a[2]], 0x88939a)
  }
  // Model the folded aluminum perimeter and leave a reveal at the soffit.
  box(0x929a9e, -74.815, 655.78, canopy - 0.27, 42.37, 0.48, 12.88)
  for (const v of [649.34, 662.22]) box(alloy, -74.815, v, canopy - 0.255, 42.37, 0.51, 0.117)
  for (const u of [-96, -53.63]) box(alloy, u, 655.78, canopy - 0.255, 0.113, 0.51, 12.88)
  if (near) {
    for (let i = 0; i < 58; i++)
      box(white, -74.815, 649.46 + i * 0.222, canopy - 0.021, 42.3, 0.042, 0.091)
    for (let i = 0; i < 10; i++) {
      box(0x707a7c, -74.815, 650.15 + i * 1.249, 40.962, 42.28, 0.171, 0.123)
      south.plate(0xdae8fa, 2.18 + i * 4.18, 40.846, -0.81, 1.26, 0.086, light)
    }
  }
}
