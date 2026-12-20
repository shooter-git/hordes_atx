# Nueces Street from West Eleventh to West Twelfth

These six [City of Austin outlines](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) occupy the west side of block 0204. [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and the [West Downtown Austin Historic District inventory](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=29) provide address checks. The photographs informed the original geometry and materials. No photographs or third-party models are included.

## Street evidence

- **507730** at [509 W 12th](https://www.openstreetmap.org/way/379165918) is the 1922 Craftsman bungalow in the [district inventory, page 22](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=22). The siding, light woodwork, double glazed entry, steep gable and small entry canopy follow the inventory photograph. The model places the entry on the western walk 460501. The north and east window rhythm and exact stack location are estimates.
- **508033** at [1107 Nueces](https://www.openstreetmap.org/way/379165887) groups two distinct buildings under one City outline. The district inventory shows a two-storey peach-colored house with an upper balcony behind the blue building. The [listing photograph](https://ericmorelandgroup.com/properties/1107-nueces-st) shows paired divided windows, lamps, blue siding, a skirt toward the south and a raised landing with steps to the north. The turn follows City sidewalk 470918. The dormer follows the inventory picture. The side and rear openings remain approximate.
- **568565** is the 1938 [Tucker Apartment House](https://www.openstreetmap.org/way/342005784). The [individual National Register nomination, pages 6–8 and 42–46](https://npgallery.nps.gov/GetAsset/2028290f-12a9-49a1-9dfd-9d314b8a3587#page=6) describes paired sash, buff brick, diamonds, a central fanlight, colored tile T, side gables and the timber rear stair. [Photo 24, taken in 2019](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=103), shows the cross-gable over the recessed arch. The model simplifies the curving stair apron, ironwork and depth of the entrance. The front stair meets walk 580406.
- **696837** at [1103 Nueces](https://www.openstreetmap.org/way/342005430) follows the district's 1949 Ranch house photo with a light metal roof, entrance gable, dark paired doors and three front window groups. **550196** immediately to its east has a [separate mapped footprint](https://www.openstreetmap.org/way/379166143). Only the plan and shallow roof have survey support. Its siding and three plain service bays are inferred.
- **462804** at [1101 Nueces](https://www.openstreetmap.org/way/342005429) is the circa 1940 clinic and office. [Photo 42, taken in 2023](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=121), shows a low hip, pale narrow stone courses, projecting fascia, sheltered entrance light, broad glazing and three steps aligned with City walk 712899. The side windows and transitions between the rear roof sections are less certain.

## Historical height check

The [roof sections](../src/nuecesEastPlan.ts) use class 6 returns from strip 1151 in [USGS 2017 tile 3097433c1](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7). Ridge elevations are in metres above the game lake. The [visible near mesh](../src/nuecesEast.ts) was sampled at 50 cm cell centers at least one metre inside each outline. Errors compare the modeled surface with the highest classified building return in each occupied cell.

| City ID | Ridge or high surface (m) | Paired cells | Median absolute error (m) | 90th percentile (m) |
| --- | --- | ---: | ---: | ---: |
| 507730 | 33.05 and 33.02 | 561 | 0.08 | 1.86 |
| 508033 | 30.80 and 32.04 | 494 | 0.05 | 0.27 |
| 568565 | 32.74 | 627 | 0.07 | 0.17 |
| 696837 | 28.10 | 501 | 0.06 | 0.23 |
| 550196 | 27.62 | 95 | 0.02 | 0.05 |
| 462804 | 27.89 and 27.52 | 1,128 | 0.06 | 0.25 |

At 509 W 12th, 59 of 64 classified points above 33.17 m belonged to pulses with multiple returns within the outline or its 3 cm margin. The scattered high points may include foliage. The fit follows the continuous pitched surfaces and leaves the high returns in the error statistics. The largest individual cell discrepancy there is 7.63 m. The historical data cannot establish present-day roof condition.

[Checks](../tests/nueces-east.test.ts) exercise the footprints, roof stations, frame geometry, glass clearance, four front stoops, turning landing and rear staircase at both levels of detail. The walking profile interpolates between steps. Roof collision uses stacked volumes to approximate the pitches.
