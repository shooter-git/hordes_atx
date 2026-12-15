# West 100 block approaches

The [building survey](first-west.md) places 101 Colorado and 100 Congress between West Second and West César Chávez. The ground model uses the [USGS 3DEP 2017 flight](flight.csv) over tile 3097433c3. Coordinates use local avenue metres with u increasing east and v south. Heights are metres above project datum 130.42039489746 m.

## Drive and alley

The [parking operator’s site photograph](https://parkchirp.com/facilities/101-colorado-garage/) shows a driveway descending north beside the [southbound public alley](https://www.openstreetmap.org/way/240456363). Ground-classified samples on the two routes separate sharply toward the closed basement entrance. Selected survey heights are rounded.

| v | Ramp near u −116 | Alley near u −108 |
|---:|---:|---:|
| 1282.5 | 10.3 | 13.5 |
| 1286 | 10.7 | 13.5 |
| 1292 | 11.3 | 13.3 |
| 1297 | 11.9 | 13.2 |
| 1302 | 12.2 | 13.0 |
| 1309 | 12.4 | 12.8 |
| 1316 | 12.5 | 12.5 |

A fitted profile follows the lane to v 1282.2, where the closed header and dark backing are part of the residential model. The mouth joins the street paving at a 65 mm offset. Low returns beneath the neighboring aprons run to u −120.9 and −112.4 near the bottom. Higher samples around u −112.1 drop from roughly 14.9 to 14 m along the eastern wall. The west side shows a shorter elevated run with a lower edge near the south end. The exact wall thickness, western taper, rail shape, joints and gutter finishes are interpreted.

Both grade changes run through solid retaining walls in the collision index. The driveway, alley and pavement behind the header have separate meshes. Local terrain refinement recesses the soil beneath the lane, including an allowance for the diagonal of the two-metre coarse grid. Both levels preserve the original terrain at the patch edges. The alley reaches West Second at v 1230.3. No new playable garage entry is created.

## Forecourt

The [property photographs](https://100congressave.com/gallery) show the pink-tan apron, diagonal bands and low planter edging. Views from the [glazing contractor](https://sentechas.com/projects/100-congress/) show the paired tree beds, low planting and paths meeting the glazed lobby. Returns near v 1272 rise from about 12.97 m near u −56 to 13.37 m at u −57 and 13.65 m at u −74. Elevated returns between the approach paths and the lobby inform the chevron and the paired planted beds. The outer edge is smoothed into the walk where the exact rise and individual treads are unresolved. Bed edges, paver joints, foliage and rail positions are estimates. Trees and street furniture are handled separately.

## Integration checks

Apply `firstRampGround` to the normal street grade in the renderer and simulation. Include `refineFirstRamp` when selecting the coarse terrain triangles and `firstRampTerrain` after the bank patches. The two bounds are disjoint from those patches. Draw `firstRamp` per building in both detail levels. Index `firstRampObstacles` once per building and use `firstRampBlocks` for sightline heights inside these solids. Relative heights would otherwise shift the header as the sampled ground drops under it.

Run `node --import tsx --test tests/first-ramp.test.ts` for grade, swept collision, lobby paths, ramp sightlines, both paving meshes and the seam at world z 1200. The two site surfaces use 5,591 opaque triangles nearby and 1,815 in the distance, excluding the shared terrain patches.
