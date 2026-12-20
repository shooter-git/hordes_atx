import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Batch } from '../src/mesh'
import { checkBlocks, city } from './lavacaChecks'
import {
  isRio,
  rioWalk,
  rioPorches,
  rioPlates,
  sayers,
  martin,
  gilfillan,
  carriage,
  office,
  rio,
  seven,
  ranch,
  trailer,
  corner,
  hotel,
  club,
} from '../src/rioPlan'
import { rioDisplays, rioExterior } from '../src/rio'
import { rioGrounds } from '../src/rioGrounds'

checkBlocks(
  {
    [sayers]: [
      [-680, 580, 30.52],
      [-685.5, 573.9, 32.32],
    ],
    [martin]: [
      [-629.9, 645.6, 33.05],
      [-627.66, 632.85, 31.86],
    ],
    [gilfillan]: [
      [-639, 591, 36.62],
      [-644, 602.2, 34.24],
    ],
    [carriage]: [[-618.48, 624, 26.79]],
    [office]: [
      [-673, 601, 25.48],
      [-685, 593.7, 26.69],
    ],
    [rio]: [
      [-680, 650, 38.99],
      [-667, 637, 41.18],
    ],
    [seven]: [
      [-685, 698, 92.31],
      [-679, 702, 94.47],
      [-670, 695, 93.48],
      [-648, 707, 35.79],
    ],
    [ranch]: [
      [-637, 716.4, 27.12],
      [-633, 703.8, 25.14],
      [-621, 690, 25.88],
      [-627, 688, 21.94],
    ],
    [trailer]: [[-621, 728, 18.79]],
    [corner]: [
      [-622, 763, 18.3],
      [-628, 744, 19.12],
    ],
    [hotel]: [
      [-670, 753, 37.73],
      [-641, 754, 37.73],
      [-665, 735, 37.58],
      [-662, 762, 23.73],
      [-653, 759, 19.72],
    ],
    [club]: [
      [-692, 731, 27.41],
      [-698, 745, 27.27],
      [-687, 753, 27.31],
      [-693.2, 747, 29.39],
      [-693, 755, 24.17],
    ],
  },
  {
    [sayers]: [530, 2510, 0],
    [martin]: [760, 3240, 0],
    [gilfillan]: [1490, 4900, 0],
    [carriage]: [145, 648, 0],
    [office]: [315, 352, 0],
    [rio]: [1010, 3990, 22],
    [seven]: [6900, 17910, 16],
    [ranch]: [1015, 1980, 28],
    [trailer]: [177, 180, 0],
    [corner]: [645, 1090, 22],
    [hotel]: [2070, 6990, 18],
    [club]: [1080, 1640, 28],
  },
  isRio,
  rioPlates,
  rioExterior,
  rioDisplays,
  (id, hit) => {
    for (let u = -706; u < -605; u += 1.4) {
      for (const v of [561, 612, 673, 724, 779])
        assert.equal(hit(u, v), undefined, id + ' intrudes into lane ' + v)
    }
    for (let v = 566; v < 776; v += 1.5)
      for (const u of [-709, -608])
        assert.equal(hit(u, v), undefined, id + ' intrudes into lane ' + u)
  }
)
test('Rio front steps share landing and toe with foot support', () => {
  for (const [id, [u, v, y, w, n, a, b, toe]] of Object.entries(rioPorches)) {
    for (const near of [false, true]) {
      const g = new Batch()
      rioGrounds(id, g, city.ground, near)
      assert.ok(g.pos.every(Number.isFinite) && g.idx.length > 100 && g.idx.length < 8100)
    }
    assert.ok(Math.abs(rioWalk(u, v, 0) - y) < 1e-5)
    assert.ok(Math.abs(rioWalk(u + a * n, v + b * n, 0) - toe) < 1e-5)
    assert.equal(rioWalk(u + b * w + a, v - a * w + b, 17), 17)
    if (id === sayers || id === gilfillan) {
      // A player remains outside the City footprint from here up to the door.
      for (const distance of [0.04, 0.4, 0.91, 1.44, 1.88])
        for (const offset of [-2.21, 0, 2.21])
          assert.equal(rioWalk(u - a * distance + b * offset, v - b * distance - a * offset, 18), y)
    }
  }
})
