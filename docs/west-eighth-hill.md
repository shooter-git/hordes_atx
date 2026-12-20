# West Avenue to Rio Grande between Eighth and Ninth

A driver coming from West Avenue can pull into the lower court. The paved surface ends at a retaining wall. The lot above it has its own approach. The two drives do not join. The [streets and public spaces](west-eighth-street.md), [seven northern structures](west-eighth-north.md) and [ten southern structures](west-eighth-south.md) have separate evidence sheets.

## Roof surfaces

The [2017 flight comparison](flight.csv) uses the unshifted City outlines. All errors below are absolute vertical distances in metres. The observations used to fit the geometry also contribute to these measurements. They cannot verify a current facade or establish a new survey.

| City ID | Observed cells | Flat median | Model median | Model p90 | Model maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| 485447 | 643 | 2.448 | 0.09 | 1.648 | 4.67 |
| 507397 | 258 | 2.347 | 0.08 | 0.548 | 4.49 |
| 507407 | 254 | 1.427 | 0.65 | 0.994 | 3.95 |
| 548422 | 853 | 2.059 | 0.01 | 0.07 | 2.96 |
| 549823 | 195 | 1.554 | 0.39 | 0.688 | 3.89 |
| 549899 | 638 | 3.048 | 0.59 | 1.033 | 1.98 |
| 613590 | 243 | 1.419 | 0.49 | 0.71 | 3.21 |
| 653305 | 20 | 1.379 | 0.01 | 0.319 | 2.91 |
| 654890 | 432 | 3.863 | 0.575 | 1.178 | 4.92 |
| 675644 | 132 | 4.923 | 0.4 | 1.019 | 3.89 |
| 696422 | 574 | 2.929 | 0.07 | 0.257 | 2.36 |
| 696653 | 357 | 2.163 | 0.06 | 0.178 | 6.02 |
| 697018 | 389 | 1.305 | 0.03 | 0.252 | 6.12 |
| 733119 | 63 | 1.127 | 0.07 | 0.178 | 6.42 |
| 734783 | 945 | 3.063 | 0.1 | 0.35 | 5.57 |

Two ancillary structures, 548389 and 622909, have no classified roof cells in their cores. The other fifteen account for 5,996 measured cells. Some of the highest errors occur at the edges of raised sections. At 804 Rio Grande an eastern hip and two separate raised strips on the west slope lowered the median error from 0.48 to 0.10 m. The 5.57 m maximum there and the 6.42 m maximum behind 805 West Avenue need further evidence.

## Site checks

The [street profiles](grades.csv) have 94 paired observations. The greatest absolute elevation difference is 0.028 m on Rio Grande (273), 0.037 m on Eighth (274), 0.024 m on West Avenue (289) and 0.030 m on Ninth (466). At the sharp change between the lots, measurements within 12 cm of the modeled wall differ by as much as 2.41 m. The final wall line is estimated.

An independent simulation run checked 361 movement and obstruction cases, 765 stair and landing contacts on fourteen flights, twelve straight drives and eighty roundabout turns. The terrain checks covered 201,729 positions across the wider street survey including 120,598 inside the block, 115,072 transverse and longitudinal samples, 6,300 roundabout samples, 81 trees and 27 signposts. All the sampled walks have surface support. Facade rays and near and far roof probes test mesh continuity. They cannot confirm the appearance behind trees, the current finish or a property's use. Private interiors remain closed.

Run `node --import tsx --test tests/west-eighth*.test.ts` for the focused tests. After building, run `node bench/westEighth.mjs .cache/eighth Medium` for 32 paired day and night views including both approaches to every boundary street.
