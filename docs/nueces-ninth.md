# West Ninth to Tenth, Rio Grande to Nueces

From the Rio Grande traffic circle, head east on Tenth past the two Tudor bungalows and the red brick apartments. The road falls 3.88 m to the glazed corner of Celia’s Court. Turn south on Nueces. The lobby comes first, then the raised garage door below the balcony stack. The driveway leads to a covered floor with an infected guard. The service lane beyond the building crosses the block in both directions. It gives access to the raised rear deck of 907 Rio Grande. Return along Ninth to see the double gallery at Moore–Flack and the projecting bay at Boardman–Webb.

The [building references](nueces-ninth-buildings.md) distinguish photographs from inferred openings. The [street survey](nueces-ninth-street.md) covers both sides of the alley, parking, sidewalks, signs and the corner returns. See also [the five houses along Ninth](ninth-south.md). The apartment garage uses City driveway 627126. Its single floor, raised gate, 6.24 m clearance width and internal layout are gameplay estimates. Private accessory buildings with uncertain openings are exterior models.

## Comparing the game to the 2017 flight

The [building report](flight.csv) compares 7,462 interior roof cells from the historical flight with the top surface of each rendered model. All errors below are absolute vertical distances in metres. The flat column gives the median for a simple extrusion. The last three columns use the fitted mesh. These comparisons test the fit to the survey used in modeling. They cannot confirm changes since the flight.

| City ID | Cells | Flat | Median | 90th percentile | Maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| 484770 | 3269 | 2.307 | 0.06 | 0.36 | 15.02 |
| 485552 | 301 | 1.396 | 0.31 | 0.83 | 7.0 |
| 548475 | 930 | 2.252 | 0.19 | 0.54 | 7.87 |
| 570153 | 497 | 3.0 | 0.16 | 0.67 | 4.44 |
| 592634 | 298 | 1.689 | 0.1 | 0.6 | 3.72 |
| 623370 | 438 | 2.878 | 0.23 | 1.003 | 6.62 |
| 653380 | 561 | 2.446 | 0.15 | 0.52 | 5.39 |
| 653657 | 27 | 1.395 | 0.29 | 0.396 | 0.47 |
| 655319 | 516 | 1.129 | 0.13 | 0.24 | 3.75 |
| 675400 | 84 | 0.954 | 0.085 | 0.2 | 0.31 |
| 714028 | 541 | 2.106 | 0.12 | 0.81 | 2.85 |

The 15.02 m outlier at 908 Nueces remains unresolved. The garage apartment has just 27 interior cells. The larger counts on the [south side](ninth-south.md) include samples nearer the edges of each outline and use a different mask.

The [road report](grades.csv) includes 93 paired centreline samples. Maximum absolute errors are 0.016 m on Nueces, 0.032 m on Rio Grande, 0.029 m on Tenth and 0.021 m on Ninth. This check excludes curb heights.

## Repeating the checks

- Run `node --import tsx --test tests/ninth-*.test.ts tests/nueces-ninth-*.test.ts tests/parking*.test.ts` to check roofs, guardrails, garage occupancy, the raised gate and the stair surfaces.
- Run `ATX_WIDE_GATES=1 node bench/parking-gates.mjs 484770 674970 502964` for all five nearby openings, including both secondary drives north of Tenth.
- After building, run `node bench/nuecesNinth.mjs .cache/nueces-ninth Medium` for 32 paired day and night angles. The first eight cover both directions of each boundary street.

Independent checks found support at 109,971 in-block paving samples, 27,902 roof stations at both detail levels and 594 tread positions. The 111,186 road probes had a maximum height difference of 0.0464 m between movement and rendering. All 120 pedestrian trials, 18 pursuits, 80 roundabout turns and 32 camera checks passed. One ray exactly on a shared sidewalk edge reached soil without a measurable gap. Small trim and rooftop details can still project above the collision surface. The garage interior appears only at close range.
