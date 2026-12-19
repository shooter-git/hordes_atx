# Fifth to Eleventh

Six cross streets north of Fifth define the next twelve [blocks](blocks.csv). The west strip lies between Lavaca and Colorado, widening to Congress at the mansion. The east strip lies between Brazos and San Jacinto. Boundaries include 41 distinct street segments. The 33 building records include the seven previously modeled at the mansion block. Several records cover multiple addresses.

## North, south, east and west

Read each cell as the count at ground level / the count with upper floors projected onto the plan. The second column gives the number of faces tested in each pair of directions, separately for each layer. A face passes when every half-metre cross section that intersects either outline hits both and the largest absolute difference is below one metre. The [measurements](frontages.csv) retain each direction separately. Compass uses geographic north. Grid follows the street axes, rotated 0.306 radians.

| Block · streets | Faces per pair | Compass N–S | Compass W–E | Grid N–S | Grid W–E |
|---|---:|---:|---:|---:|---:|
| 0328 · 5–6 | 2 | 0 / 2 | 1 / 2 | 0 / 2 | 1 / 2 |
| 0312 · 6–7 | 4 | 3 / 2 | 3 / 2 | 2 / 2 | 3 / 2 |
| 0293 · 7–8 | 4 | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 4 |
| 0278 · 8–9 | 4 | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 4 |
| 0260 · 9–10 | 6 | 5 / 6 | 5 / 6 | 5 / 6 | 5 / 6 |
| 0244 · 10–11 | 14 | 10 / 10 | 11 / 10 | 10 / 10 | 11 / 10 |
| 0356 · 5–6 | 6 | 4 / 4 | 2 / 2 | 2 / 2 | 2 / 2 |
| 0330 · 6–7 | 4 | 2 / 4 | 2 / 4 | 2 / 3 | 1 / 3 |
| 0315 · 7–8 | 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 |
| 0297 · 8–9 | 8 | 2 / 4 | 1 / 3 | 3 / 5 | 2 / 3 |
| 0280 · 9–10 | 4 | 1 / 2 | 0 / 2 | 2 / 2 | 0 / 2 |
| 0262 · 10–11 | 8 | 7 / 8 | 7 / 8 | 5 / 5 | 4 / 4 |

Across the 26 new records, the strict section test passes 124 of 208 ground faces and 152 of 208 projected faces. Measuring the maximum distance to the nearest edge in both directions instead gives 160 and 193 faces under one metre. This second test tolerates small changes to a corner that expose a deep recess on a single ray. Both compare model boundaries with mapped roof perimeters. A projection over open space can agree with the perimeter while a ground wall behind it fails. Neither test verifies current finishes, doors or tenants.

## Building evidence

- [West Fifth to Seventh](lavaca-sixth.md) separates the skybridge from the street, fits the garage descent and distinguishes the former post office and park from the glass tower.
- [West Seventh to Ninth](lavaca-eighth.md) separates the Brown Building and parking structure, university offices, the Travis Building and the former federal courthouse.
- [West Ninth to Eleventh](lavaca-tenth.md) includes the 1941 newspaper building, the new headquarters and the sloped garage roof on Ninth. The mansion group retains its earlier models.
- [East Fifth to Seventh](brazos-sixth.md) splits the long Sixth Street records into eighteen fronts, keeps the firehouse apron accessible and separates the tower at 211 East Seventh from its garage.
- [East Seventh to Ninth](brazos-eighth.md) includes the glass atrium, sanctuary, garage connector and courts. The bridge spans and passages account for some large differences at ground level.
- [East Ninth to Eleventh](brazos-tenth.md) includes Capitol Tower, Saint Mary Cathedral, the parish buildings and state offices. An earlier seam beside the bell tower left a small area at street height in the roof comparison. The return now meets the adjoining wall.

The [2017 roof survey](flight.csv) compares 21 of the 26 new records. Construction at 527903, 626371 and 726444 came later. Coverage at 654648 and 654878 is insufficient. The dated survey measures the fit of geometry derived from that flight.

## Grades, curbs and street furniture

The [road checks](grades.csv) pair 935 centerline samples at roughly five-metre intervals across the 41 segments. Peak vertical difference from the historical ground model is 0.128 m. The fit uses nearby ground returns and a smoothed correction field, so this is an internal consistency check. Fixed [cameras](../bench/upper.mjs) look in both directions along each segment and at 41 more details.

The [City surface survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) informs paved boundaries and 41 driveway cuts. See [alley and court notes](upper-paving.md). On newly profiled roads, 60,401 curb samples outside driveway transitions have median horizontal difference 0.004 m against the interpolated input. The largest gap is 7.11 m where the overhead crossing interrupts the mapped surface on Lavaca. Keeping the carriageway continuous under the bridge leaves this exception in the comparison. Outside the 4.5 m band at the crossing, 60,386 samples have a maximum difference of 0.07 m. These values describe interpolation, not survey precision.

The [City transit program](https://www.austintexas.gov/transportation-public-works/programs/transit-enhancement-program) informs the red bus lane on Lavaca. Eight stops include five shelters. The [station inventory](https://austin.publicbikesystem.net/customer/gbfs/v3.0/station_information.json) gives capacities of seven at Sixth and Lavaca, seven at Eighth and Lavaca and fifteen at Eighth and San Jacinto. The stands use estimated spacing. The last group sits about thirteen metres north of its point to clear the stop and sign. Only four of 212 road lamp placements on the new profiles use measured pole positions. The rest use estimated intervals. See [street inventory methods](north-streets.md) for the other sources.

Counting inside these twelve polygons gives 188 tree sites, 154 road lamps, 125 signposts, 34 signal poles, 15 bicycle docks, 12 bins, nine bicycle stands, six separate benches, five shelters and four pedestrian lamps. Opposite sidewalks may fall outside the polygons. Some tree sites moved to nearby wells to clear walls and traffic. Current tree condition, pole spacing, individual signs and seating still need site evidence.

## Contact at curbs and crossings

On East Eleventh, the high side of the Capitol bank entered the north lane through interpolation. Two strips of USGS ground cells from tile 3097433c1 now hold the street below the bank. They cover u90 to u150 in 3 m increments at v230.8 and v233.8. The exact transition behind the north sidewalk remains an estimate. The [grade function](../src/avenueGrade.ts) also recesses the underlying terrain between 10 m vertices. Paving and simulation continue to sample the surveyed surface.

A 0.24 m grid test sampled five boxes around Eleventh, Brazos and the cathedral in both terrain detail levels. After adding [the adjoining studio return](upper-paving.md), 36,111 of 40,247 unblocked samples per level hit roadway, curb or hardscape. No terrain pierced those surfaces. Points beyond the modeled paving are excluded from the clipping count. Recheck exposed sidewalk backs and approaches along both sides of each block.
