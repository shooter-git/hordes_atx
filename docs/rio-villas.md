# West Eleventh between Rio Grande and Nueces

The eight [City survey outlines](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) south of the service lane form the lower half of block 0192. The [models](../src/rioVillas.ts) use original geometry. Photographs are references only. Addresses were cross-checked against © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

## Street views

- **507823** at [606 West Eleventh](https://www.openstreetmap.org/way/379165947) is the circa 1900 Queen Anne house on [district inventory page 19](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=19). The model has a deep hip, crossing gables, a three-part attic window with a fanlight, green siding, a columned porch, sidelights and a transom. The approach follows City walk 703000. The street fence and gate are outside this model.
- **699100** is the rear section of the [Hatzfeld House at 604](https://services.austintexas.gov/edims/document.cfm?id=478979#page=2), which passed the City's 2025 inspection. [Photo 13](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=92) looks north at the brick front, arched door, divided windows, covered well and upper addition. The [district history](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=44) identifies the 1856 structure as an outbuilding of the former Edward Clark homestead where enslaved people likely lived. Work in 1930 and 2004 changed the house.
- **588678** at [602 West Eleventh](https://www.openstreetmap.org/way/1442756380) follows [photo 19](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=98). The 1930 Prairie house has buff brick, a low hip and vent dormer, square porch piers, open brick balustrade and metal railing. The upper floor steps back from the porch.
- **502450** at [1100 Nueces](https://www.openstreetmap.org/way/379165880) faces Eleventh. [Photo 51](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=130) guides the two-level office's pale masonry, clerestory, tall central glazing, steel balcony and sheltered entrance by deck 536203.
- **486760** at [1104 Nueces](https://www.openstreetmap.org/way/379165885) is the [1933 duplex](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=29). The eastern gables have white siding and grouped sash windows. The twin doors in the recessed link are inferred where trees obscure the entrance.
- **700214** and **614706** match the two single-storey 1931 buildings at 1105 Rio Grande in the [2017 City review](https://services.austintexas.gov/edims/document.cfm?id=281339#page=1) and [district photographs](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=34). They have light siding, rust-colored hips and small louvered gables. The street bungalow and rear garage assignments follow their positions and openings. The review describes a possible replacement. The later survey retains two buildings.
- **506281** is the [small structure toward the alley](https://www.openstreetmap.org/way/379166306). Only the perimeter and a section of flat roof have strong support. The assumed two levels, finishes, openings and west roof are estimates. Its use is unknown.

## Ground and roof checks

The [plan](../src/rioVillasPlan.ts) retains all eight perimeters. The Hatzfeld street wing is modeled separately because feature 620707 labels part of the photographed house as open decking. A band of 201 classified building returns supports the low gable. Its reconstructed footprint, connection to the upper addition and well placement are approximate.

The table compares the visible near roof with the highest class 6 return per occupied half-metre cell at least one metre inside each original footprint, using [2017 USGS tile 3097433c1](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7). The Hatzfeld street addition is outside this comparison. Heights are metres above the game lake. The last two columns are absolute differences in metres.

| City ID | Roof surfaces | Cells | Median | 90th percentile |
| --- | --- | --- | --- | --- |
| 507823 | 36.08 and 34.69 | 727 | 0.09 | 0.23 |
| 699100 | 32.59 and 29.01 | 105 | 0.10 | 0.29 |
| 588678 | 32.89 | 337 | 0.07 | 0.54 |
| 502450 | 29.97 and 31.20 | 315 | 0.05 | 0.15 |
| 486760 | 31.92 and 32.10 | 705 | 0.08 | 0.39 |
| 700214 | 32.89 | 105 | 0.37 | 0.69 |
| 614706 | 32.07 | 135 | 0.19 | 0.64 |
| 506281 | 31.43 | 49 | 0.03 | 3.50 |

Coverage at 506281 is sparse. Seven of its eleven returns above 32 m were first returns from multi-return pulses. The higher points may include foliage. The largest discrepancy on the block is 8.20 m at 602. The historical flight cannot establish current roof condition. Rear elevations, paint, fine trim, steps and handrails are approximations. [Tests](../tests/rio-villas.test.ts) compare tread tops with player height, check the side guards, and sample the roofs and glass at both detail levels.
