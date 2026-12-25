# West Sixth to West Seventh between West Avenue and Rio Grande

The [street survey](west-sixth-hill-street.md) connects the alley, graded sidewalks, parking lots and intersections. The [eastern building sheet](west-sixth-hill-east.md) covers the diagonal corner entrance at Sixth and the long office frontage at Seventh. All geometry and lettering are original.

Drafted in [pull request 65](https://github.com/shooter-git/hordes_atx/pull/65) and brought onto the later city in December 2026, where it replaced an earlier, freer model of the bars and the beer garden.

## 711 West Seventh

The [owner photographs](https://www.endeavor-re.com/properties/711-w-7th/) show three tall glazed bays, a central paired door, shallow reveals, a narrow cornice and pale walls. The four steps align with City sidewalk 513674 and the stair cheeks and planting beds separate the raised landing from the lower street. The site slopes west and toward the rear. The low roof drains toward a small service projection. The City records a completed roof replacement under 2021-021714 BP. Stair count, side openings, rear door, coping and roof pitch remain estimates.

## 706 through 720 West Sixth

City outline 1328995 combines the row. Seven strips follow changes in the classified roof heights, which do not necessarily coincide with lease lines. The roofs range from an open western terrace up to the sloping metal cover toward the east. The top surfaces share their plans with flight collision. The [710 broker listing](https://www.loopnet.com/Listing/710-W-6th-St-Austin-TX/39069391/) and [720 venue](https://www.greenlightsocial.com/austin) inform the brick, overhead structure and open rooftop treatment.

Checks against the [Austin permit register](https://data.austintexas.gov/d/3syk-w9eu) found the 706 deck extension (2008-031806 BP), 710 patio partition extension (2026-071753 BP) and 718 patio (2024-042972 BP). The expired 716 permit 2024-042974 BP does not establish completion. The gas permit 2023-147560 PP supports a patio use at 720 but cannot establish its dimensions. Street doors, patio partitions, colors, openings, awnings, lettering style and mechanical equipment are interpretations. No new room is assigned to this row.

### Names

The canopies carry the names of the bars, in plain letters. They come from the [State's register of alcohol licenses](https://data.texas.gov/d/7hf9-qc9f), read on 24 December 2026, and stand where [OpenStreetMap](https://www.openstreetmap.org/copyright) puts each number.

| Number | Name | License issued | Also seen |
| --- | --- | --- | --- |
| 720 | Green Light Social | 9 February 2026 | OpenStreetMap, December 2025 |
| 718 | Marfa Lights | 16 January 2026 | |
| 716 | Travis County Country Club | 15 September 2026 | Follows Kung Fu Saloon, whose license ran out in August 2026 |
| 710 | The Ranch | 10 December 2025, filed under 704 | OpenStreetMap, May 2026, places it at 710 |
| 706 | Medusa | 22 December 2025 | OpenStreetMap, June 2026 |

The corner at 700 keeps a sign with the street's name on it. A fatal shooting there was [reported on 1 March 2026](west-sixth-hill-east.md), so the game does not name the place.

## Height and travel checks

The [2017 lidar comparison](flight.csv) covers 11,075 cells on four roofs. Values below are absolute height errors in metres. The survey contributed to the fits and predates recent alterations. Where levels change quickly a small horizontal shift can put a sample on a different terrace.

| City ID | Observed cells | Flat median | Model median | Model p90 | Model maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1328995 | 5877 | 4.705 | 0.21 | 2.08 | 6.34 |
| 525784 | 1596 | 2.628 | 0.03 | 0.295 | 5.59 |
| 714215 | 2803 | 8.951 | 0.09 | 1.32 | 6.72 |
| 718092 | 799 | 2.751 | 0.02 | 0.05 | 2.19 |

The [street profiles](grades.csv) cover all 92 samples on segments 359, 474, 475 and 974. Maximum absolute differences were 0.063 m on West Avenue, 0.013 m on Rio Grande, 0.018 m on Sixth and 0.024 m on Seventh. Farther west on Sixth the unsolved approach beyond the block still differs by up to 1.714 m.

Run `node --import tsx --test tests/west-sixth-hill-*.test.ts` for the local regressions. After building, run `node bench/westSixthHill.mjs .cache/sixth Medium` to compare 24 cameras by day and night, including both directions on each street.
