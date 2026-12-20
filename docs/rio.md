# Rio Grande to Nueces, West Sixth to Eighth

Follow West Eighth uphill from Rio Grande to the arched red-brick house. On West Seventh, compare the two residential porches on opposite ends of the block with the recessed office entrance. On Sixth, look over the lower hotel courtyard to see the diagonal tower behind the brick wings.

The [City outlines](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) provide the IDs and ground plans. The [2017 USGS survey](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7), tile 3097433c1, separates the main roofs, galleries and lower terraces. Elevations here are in metres above the game lake. The [shadow volumes](../src/rioPlan.ts) group sloped surfaces into steps. The visible roofs use separate faces. [Exterior targets](../pipeline/rio_inventory.py) describe the principal levels, excluding partial basements. See [credits](../CREDITS.md) for data licensing, including © OpenStreetMap contributors.

## Block 0271, Seventh to Eighth

| City ID | Building | Street evidence and interpretation |
| --- | --- | --- |
| 675245 | Sayers House, 709 Rio Grande | The [2026 City review, pages 1 and 4](https://services.austintexas.gov/edims/document.cfm?id=469830#page=4) shows ochre walls, white piers, divided upper sash and boarded doors. The model keeps this recorded state. The proposed paint and school conversion need later confirmation. |
| 588988 | 707 Rio Grande | The [zoning review](https://services.austintexas.gov/edims/document.cfm?id=333590) describes two office levels. The roof holds at 25.48 with a short rise at its north edge. Brick color and bay spacing are estimates. |
| 588017 | Gilfillan House, 603 West Eighth | [National Register district photo 3, 2019](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=82) shows separate east and west arches, a curved central parapet, stucco trim and low garden walls. The rear hip follows the lower returns. Some side windows and the brackets are inferred. |
| 486167 | Nueces alley outbuilding | [Mapped structure](https://www.openstreetmap.org/way/379166138) with a low ridge around 26.79. A few higher returns do not establish a second wing. Its use and openings are unconfirmed. |
| 568273 | Martin House, 600 West Seventh | [National Register district photo 10, 2019](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=89) shows the west gable, paired shuttered windows, entrance awning and stacked galleries. The small gable above the gallery is a dormer. Rear openings are approximate. |
| 506563 | 701 Rio | This building **postdates the flight**. The [builder](https://www.henselphelps.com/project/701-rio/), [architect](https://www.bgkarchitects.com/project/701-rio-workplace) and [completed glazing photographs](https://www.guardianglass.com/gb/en/projects/project-details/701-Rio) inform five office levels, two-storey white frames and a recessed lobby with timber soffit and bronze screen. The plant enclosure is inferred. |

The [house meshes](../src/rioHouses.ts) use separate masonry piers, trim and openings. Three residential stair runs share their landings with the [ground details](../src/rioGrounds.ts) and pedestrian grade. Plant shapes and the spacing of individual shrubs are estimates.

## Block 0287, Sixth to Seventh

| City ID | Building | Street evidence and interpretation |
| --- | --- | --- |
| 735287 | Seven Apartments, 615 West Seventh | The [24-floor record](https://www.skyscrapercenter.com/building/seven/16090), [owner’s seven parking levels and pool](https://www.sevenapts.com/) and [November 2019 photograph by Sk5893](https://commons.wikimedia.org/wiki/File:Seven_Apartments_Austin.jpg) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)) inform the tower. The southeast wall cuts across the parking roof at 35.79. Four balcony stacks interrupt that face below the tall glazed crown at 92.31. Pool edges follow a gap in the returns and remain approximate. |
| 587544 | Nueces dining and bar group | The municipal outline combines several roofs. [Restaurant frontage](https://ranch616.com/) and the [mapped building](https://www.openstreetmap.org/way/99868611) help distinguish the north and south volumes. The arched roof along Nueces reaches 25.96. The rear pitch rises from 24.94 to 27.36 at the alley. Current occupancies, awnings and trim remain uncertain. |
| 462908 | Small alley trailer | The [mapped food venue](https://www.openstreetmap.org/way/1350777573) overlaps a City footprint with no usable roof cells. The model uses the City maximum and an inferred hatch and roof. A mobile asset may have moved. |
| 487808 | Bar at 600 West Sixth | The [venue](https://starbartexas.com/about) and [hotel opening photograph](https://austin.towers.net/lake-flato-designed-canopy-by-hilton-hotel-opens-tomorrow-on-west-sixth/) show a low front, slatted rails and a light canopy. The main rear roof reaches 19.12. Side glazing and rear trim are estimates. |
| 530377 | Canopy Austin Downtown, 604 West Sixth | This hotel **postdates the flight**. [Completed exterior and pool photos from 2020](https://austin.towers.net/lake-flato-designed-canopy-by-hilton-hotel-opens-tomorrow-on-west-sixth/) and the [owner’s gallery](https://www.hilton.com/en/hotels/ausskpy-canopy-austin-downtown/gallery/) show contrasting tan and red brick wings, a low central pavilion, balconies and a drive under the eastern rooms. Upper setbacks, pool limits and plant dimensions are estimates. |
| 569049 | 620 West Sixth at Rio Grande | The [2026 alteration filing](https://www.tdlr.texas.gov/TABS/Search/Project/TABS2026016821) lists a first-floor remodel into 2027. The 2017 roof has raised side strips above a lower terrace. Temporary frontage panels and the finish are estimates. No completed future restaurant is assumed. |

The [mid-rise and tower meshes](../src/rioModern.ts) and [storefronts](../src/rio.ts) use procedural geometry and generic glazing. References span different years. No source photograph is embedded in the game and no tenant branding is reproduced. Run `node --import tsx --test tests/rio.test.ts` to check ground outlines, individual roof samples at both detail levels, clearance through both alleys and streets, window probes, geometry and landings.

## Checking the large error over Seven

The [original 2017 point cloud](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz) contains conflicting elevations under the tower. At game coordinates (−874.75, 464.25), the half-metre cell contains a single class 6 return from strip 1150 at 15.26 m. Four points from strip 1151 lie 0.29–0.37 m from the cell center, in the four adjacent cells. They measure 92.27–92.29 m. Within this part of the roof a hole would contradict both the surrounding returns and the visible continuous crown. The model retains the slab at 92.31 m and the [comparison](flight.csv) retains the full 77.05 m error. The reason for the low return is unresolved.

The west and north ledges are distinct from the upper glazing. The updated wall and collision volumes separate them at 85.93 m. Five thin bands enclose the rooftop plant at about 94.42 m. The survey supports their alignment, while the screen material and individual equipment remain inferred. The pool occupies the long gap in the southeast deck. The lower buildings use a curved roof on Nueces, a separate pitch down from the alley, divided strips around the terrace on Rio Grande and narrow raised sections behind the bar.

The table compares the initial block model and revised surfaces with exactly the same classified cells in the [city scan](../pipeline/city_scan.py). Values are absolute vertical errors in metres. The 2017 survey cannot test the later hotel.

| City ID | Cells | Median, before → after | 90th percentile, before → after | Maximum, before → after |
| --- | ---: | ---: | ---: | ---: |
| 735287 | 5,653 | 0.13 → 0.09 | 1.29 → 0.95 | 77.05 → 77.05 |
| 587544 | 2,056 | 0.21 → 0.03 | 1.105 → 0.51 | 7.19 → 5.82 |
| 487808 | 1,317 | 0.02 → 0.02 | 0.65 → 0.424 | 1.75 → 1.75 |
| 569049 | 2,200 | 0.11 → 0.05 | 3.13 → 1.20 | 5.44 → 5.40 |
