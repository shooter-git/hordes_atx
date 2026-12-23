# East Sixth between Trinity and Sabine

December 2026. `src/eastSixth.ts` draws the party-wall rows of the 400 and 500 blocks and the 600 block as far as Sabine, from the plan in `src/eastSixthPlan.ts`. Lot lines come from the City of Austin 2023 building register and © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)). Roof levels are medians from the 2017 [USGS Central Texas lidar flight](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/). Photographs were used to look at, never traced, copied or sampled for texture. No Google imagery was used.

The rows west of Trinity ([Brazos](brazos-sixth.md), [San Jacinto](jacinto-sixth.md)) and the north fronts of 508–522 and 610–618 (`src/historicRow.ts`) were already modelled one by one and are unchanged. Blocks east of Sabine belong to the I-35 study.

| Record | Fronts | Basis |
| --- | --- | --- |
| 528844 | 400–422, north side | National Register nomination, section 7 item 12 and plates; Sixth Street Coronavirus, 2020 |
| 588021 | 401–423, south side | nomination item 13 and plate; East 6th Street and Red River Street (54987491009), 2025; P01 Austin, Texas 25 and 26, 2017 |
| 655340 | 501–525, south side | nomination item 15 and plate; P01 Austin, Texas 28, 2017 |
| 464572 | 600–608, north side | nomination item 16 and plate; North Side 600 Block East 6th Street, 2022 |
| 570473, 715096 | shop wings on the south side of the 600 block | footprint and lidar only, invented fronts |
| 512818 | four-storey office of 1981 behind them | address, age and storeys from property listings; look invented |

The nomination is the Texas Historical Commission's copy of the [Sixth Street Historic District form](https://www.thc.texas.gov/public/upload/preserve/survey/highway/Sixth%20St%20Historic%20District%20Austin.pdf) of 1975. The photographs are on Wikimedia Commons under CC BY 4.0, CC BY-SA 4.0 or CC0.

## What is known and what is inferred

- **From the nomination:** the number of bays, which openings are round, segmental or flat, keystones, hood molds, the 3-4-3 windows and metal cornice of 409–415, the arched cornice of 410, the six stone arches of 606–608, and the rubble corner at 422.
- **From photographs:** the red brick front, limestone quoins and long iron gallery of 401; the ashlar arches of 407; the charcoal front with white hoods at 419; the paired narrow windows and green shopfronts of 600; the painted corner of 525.
- **Inferred:** sill and storey heights, wall and joinery colours where a photograph is dark, shopfronts hidden by trees, 415–417, 423, 503–511, rear wings and all interiors. Storey heights were fitted between the pavement and the lidar roof.
- The register includes the ground under the gallery of 401. It is now a raised deck on ten columns, and the pavement beneath is open.
- **Signs** name a trade or an offer. No business name, logo or existing mural is copied. The murals and the painted barriers are our own bands and discs.

## The street in December 2026

The City's rebuild with wider walks and two lanes was still [unfunded in January 2026](https://www.kut.org/austin/2026-01-05/austin-plan-redesign-sixth-street-texas-pedestrian), with work possible from 2027 at the earliest. The kerbs therefore stay where they were. The trial that widened the walks with [concrete barriers painted with abstract designs](https://communityimpact.com/south-central-austin/transportation/austin-installing-permanent-barriers-along-sixth-street-entertainment-district-downtown/) shows in photographs of December 2025 and March 2026. No later source was found, so its presence in December 2026 is an assumption. Barriers stand in both kerb lanes from San Jacinto to Red River, with a way through after every third block. Real rows are longer. They block walkers and vehicles. The painted lane lines are still those of the [street profile](east-sixth.md).

## Cost

About 17,000 triangles near, 29,000 more of small work that streams in with the shop windows, 4,100 in the distant version. Openings have real depth near, and flat glass far away. Budgets are in `tests/east-side.test.ts`.
