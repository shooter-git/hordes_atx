# West Avenue to Rio Grande between Seventh and Eighth

The [survey of the surrounding streets](west-seventh-hill-street.md) covers the slope, four parking shelters, alleys and crossing paint. The [eight northern structures](west-seventh-hill-north.md) include two 1875 cottages. A visitor can climb the west steps of 717 West Avenue, enter the lobby and reach the rear annex roof. The [four southern properties](west-seventh-hill-south.md) include the Robinson–Macken house. Current interiors and the walkable annex area are gameplay estimates.

## Historical measurements

The [2017 roof comparison](flight.csv) uses the unshifted City survey. These absolute vertical errors in metres include points used in fitting each roof. The check helps locate large mismatches and cannot establish present-day conditions.

| City ID | Observed cells | Flat median | Model median | Model p90 | Model maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| 466199 | 665 | 2.273 | 0.04 | 0.14 | 4.08 |
| 486149 | 561 | 1.988 | 0.42 | 0.7 | 1.61 |
| 567170 | 566 | 0.875 | 0.145 | 2.215 | 11.16 |
| 614091 | 324 | 3.156 | 0.125 | 1.257 | 10.31 |
| 623281 | 734 | 3.176 | 0.12 | 0.33 | 4.85 |
| 623983 | 22 | 0.33 | 0.01 | 0.04 | 0.06 |
| 656609 | 363 | 2.074 | 0.06 | 0.16 | 7.05 |
| 677960 | 901 | 3.329 | 0.04 | 0.11 | 9.39 |
| 733650 | 117 | 0.27 | 0.06 | 0.214 | 2.4 |

There are 4,253 observed cells for these nine roofs. Three outlines fall below the 60% coverage threshold. Observations cover 167 of 471 cells at 704 Rio Grande, 14 of 78 at the shed behind 715 and none of 112 in the eastern outbuilding. Tree canopies, old surface returns and the assumed heights still limit accuracy.

The [street profiles](grades.csv) cover 93 locations. The largest absolute differences are 0.053 m on Rio Grande (243), 0.037 m on Eighth (274), 0.040 m on West Avenue (699) and 0.024 m on Seventh (974). The elevation behind the curb has greater uncertainty. The southwest parking lot replaced excavated ground visible in 2017.

## Checks

Independent review found all 206,634 sampled paving locations supported after the alley correction. Walking and driving checks covered 80 routes on foot and 21 vehicle runs. The aircraft checks include the separate front roof slope at 708, the two chimneys and the four parking shelters. West Avenue plant groups and hedge heights are estimates based on the district photographs.

Run `node --import tsx --test tests/west-seventh-hill-*.test.ts tests/street-decks.test.ts` for the focused tests. After building, run `node bench/westSeventhHill.mjs .cache/hill Medium` for the 24 paired camera positions. The first eight approach each street in both directions.
