# Pease and West Avenue

From Rio Grande, the grade drops about five metres toward West Avenue along West Twelfth. The gym and lot sit above the west sidewalk. At West Eleventh the vehicle entrance goes uphill to the striped lot, and the break in the second retaining wall leads back toward the school. There is a separate north court under a bare frame and a south yard with swings.

The [building sheet](pease-campus.md) covers the five City records, including the vanished shed. The [street sheet](pease-street.md) identifies the walks, play areas, turnouts, lamp spacing and supplemental signs. The model uses existing-condition photos from the [City exhibits, pages 2–7](https://services.austintexas.gov/edims/document.cfm?id=478020#page=2). The proposal drawings show later alterations.

## Elevation and streets

The new grid in `python3 pipeline/rio_grade.py --twelfth` covers the West Avenue end of the block in two-metre cells. The western bank changes level inside the retaining wall so the walk remains on its low side. On the original graph the [grade register](grades.csv) records the following differences from ground returns.

| Segment | Street | Grade pairs | Largest absolute difference |
| --- | --- | ---: | ---: |
| 210 | Twelfth north carriageway | 23 | 0.019 m |
| 211 | Twelfth south carriageway | 24 | 0.019 m |
| 1053 | Rio Grande | 29 | 0.029 m |
| 1278 | West Avenue | 28 | 0.017 m |
| 1313 | Eleventh | 23 | 0.023 m |

The [2017 roof comparison](flight.csv) measures the main school over 2,820 half-metre cells and the gym over 1,351. The median absolute difference fell from 4.424 m to 0.070 m at the school and from 1.017 m to 0.030 m at the gym. At the 90th percentile the remaining differences are 0.29 m and 0.30 m. Maximum differences reach 13.08 m and 5.77 m. The historical sample includes roof edges and changes in level. These statistics do not establish exact present heights.

## Grounds and access

The front approach includes the marker, two stone seats, a bare flagpole and a letter board. The south yard uses curved frames and three sling seats. Painted arcs, a play wheel, backboards and six padded posts follow the north court. The [2025 City aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer) informed canopy placement. The branches, seat dimensions, fence runs, service tanks, play equipment, wall courses, paint wear and two median tree locations are estimates. Access and collisions model exterior movement. The former classrooms are closed.

Independent checks sampled 144,374 road points and 201,369 paving positions. Both terrain detail levels stayed below the sampled paving. The diagonal canopy covers 73 points previously missing pavement. All 197,833 gym wall rays now meet geometry. The 54 directed routes and 18 entry and landing routes passed and 24 attempts to cross solid barriers stopped. The checks only cover the sampled paths and surfaces.

Run `node --import tsx --test tests/pease*.test.ts` to check geometry and collision. Run `ATX_BUILD_DIR=dist node bench/pease.mjs test-results/pease Medium` after building to inspect 17 campus angles and ten street directions at both hours. The cameras show the game, with no photography bundled.
