# The block between Rio Grande, Nueces, West Tenth and West Eleventh

From the traffic circle, look east along West Tenth. The street drops 3.88 m to Nueces. That slope puts the two driveways at 600 West Tenth at different heights. Enter on foot from Nueces to reach the lower deck, or take the West Tenth drive to the upper deck. There is an infected guard on each floor. The other garage connects West Eleventh to the Regency parking court.

See the [street, pool and grade survey](nueces-tenth-street.md) and the [three historic buildings on Rio Grande](sampson-house.md). City identifiers below refer to [survey outlines](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1). The [district nomination](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=104) includes dated photographs 25 and 26. The photographs and property galleries serve as visual references only.

## Apartment fronts

| Outline | Evidence | Interpretation |
| --- | --- | --- |
| 502964 | The [Regency manager](https://www.theleafgroup.com/properties/regency/) identifies 601 West Eleventh. Photograph 25 shows the west end and north gallery in December 2023. | Two residential floors, buff brick, dark railings and a lower parking aisle under the east wing. The street entrances align with City drives 482375 and 564128. The separate 1003 Rio Grande address belongs to the historic property. |
| 674970 | The [operator](https://www.nuecesflats.com/) and [gallery](https://www.nuecesflats.com/gallery) show the residential terraces over parking. Photograph 26 shows the earlier frontage in November 2019. | Two parking floors, four full residential levels, a recessed upper apartment and a raised lift core. Red stair panels interrupt the lighter brick. The highest surface is 47.79 m above game lake zero. |
| 568435 | Small adjoining return in the City outline and 2017 flight. | A low, mostly blank projection. Function, wall treatment and openings remain uncertain. |

The model connects City drives 642902 and 565267 internally. The higher western drive and the lower eastern drive follow the survey. The exact floor served by the west entrance, internal ramps, through routes, gates, parking stripes and access rights remain unverified. The second garage also uses an inferred layout. Three nearby tree positions shift slightly away from walls. Pool furnishings and the railing are estimates.

## Comparison against the 2017 flight

These [roof cells](flight.csv) are within the footprint interior. All differences are absolute, in metres. Large discrepancies occur locally even when the median is low. The comparison measures agreement with the historical survey used to fit the geometry. It cannot establish late 2026 conditions.

| City ID | Cells | Flat median | Model median | Model p90 | Maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| 485237 | 117 | 0.788 | 0.30 | 0.58 | 3.00 |
| 502964 | 4,115 | 5.508 | 0.02 | 0.10 | 6.94 |
| 528401 | 145 | 1.704 | 0.33 | 0.566 | 1.48 |
| 568435 | 26 | 0.106 | 0.02 | 0.055 | 0.07 |
| 591686 | 941 | 3.668 | 0.27 | 1.39 | 8.55 |
| 674970 | 2,179 | 7.788 | 0.02 | 0.12 | 16.18 |

The [street comparison](grades.csv) covers 94 paired centerline samples. Maximum absolute errors were 0.031 m on Rio Grande, 0.012 m on Nueces, 0.029 m on Tenth and 0.017 m on Eleventh. The worst known ground mismatch by the west edge of the pool is 1.21 m where the game levels the deck. The 2017 survey predates the current pool outline.

## Repeatable checks

Run `node --import tsx --test tests/nueces-tenth-*.test.ts tests/sampson-house.test.ts tests/parking*.test.ts`. After a production build, run `node bench/nuecesTenth.mjs .cache/nueces-tenth Medium` for both directions on each street and twenty additional angles by day and night.

Independent checks covered 155,374 surface points, 31,737 garage apron points and 12,331 points across the paving transitions. All four drives have continuous support. The checks also included 77 walking and collision cases, 80 vehicle turns, 198 stair samples and 13 live pursuit scenarios. Earlier passes found a missing section of the west garage wall, a snag at the south gate, a pursuit loop at the second level, unsupported ground at the carriage arch and excessive collision heights above the pool. Those checks now pass.
