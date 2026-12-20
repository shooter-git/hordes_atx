# West side of Guadalupe, Eleventh to Twelfth

The five buildings use the 2023 City of Austin outlines on block 0217. The church occupies a single City polygon with a deep recess on the Guadalupe side. Its east courtyard remains open. The light bake and collision code use the same horizontal sections. Sloping roofs use continuous geometry for drawing and stepped sections for those two calculations.

## Roof survey

The table compares the City's maximum elevation with a fit to the [2017 USGS point cloud](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7), tile `3097433c1`. All numbers are metres above the game origin, 130.42 m. The fit uses sections through class 6 returns, omits vegetation and follows the City perimeter where eaves differ between surveys. A two-metre-wide clerestory end or a small enclosure can be several metres above the general roof.

| City outline | City maximum | Modeled elevations |
| --- | ---: | --- |
| 732323 | 56.29 | Aisles 44.30–46.00, nave 51.15–54.13, ridge ends 56.22, small tower 51.81, hall 49.98–51.18, connector 46.08–47.87 |
| 567624 | 59.07 | Flat field 55.85, parapet 57.08, north and central equipment 57.89 and 57.60, southwest enclosure 58.54 |
| 589406 | 41.47 | Low hip 39.83–41.39 |
| 590676 | 46.88 | Hipped roof 43.08–46.72 |
| 657123 | 40.42 | Small gable 39.54–40.36 |

The southwest office enclosure is lower than the single City maximum. The measured roof surface there repeats around 58.5 m. The model follows that surface. The hall, apartment and low roof ridges simplify small changes of slope.

## Façades and limits

**Central Christian Church.** The [Society of Architectural Historians entry and Gerald Moorhead photograph](https://sah-archipedia.org/buildings/TX-01-AU7) show the pale patterned brick, red tile, tall arched glazing, grilles, small stone roundels, paired upper openings of the tower, recessed arcade and three-storey hall at [1110 Guadalupe](https://www.openstreetmap.org/way/379165900). The nave and the hall have separate Guadalupe entrances. The side arches, tracery and the hall's paired niches are original simplified forms. Rear windows and the blind sides are estimates.

**408 West Eleventh.** The [planning file](https://services.austintexas.gov/edims/document.cfm?id=200438#page=1) describes the proposal. A [subsequent office listing](https://www.showcase.com/408-w-11th-st-austin-tx-78701/27571184/) confirms five storeys and the shared use. The [diner's downtown photograph](https://phoebesdiner.com/downtown-austin-tx) confirms paired glazed entrances, a central pane, a canopy below a black balcony and a pale brick surround. The sign uses original generic lettering. Office bay spacing, balcony dimensions and the back walls are inferred.

**1100 Guadalupe.** The [1935 Council minutes](https://services.austintexas.gov/edims/document.cfm?id=118319#page=3) document apartment construction at [this corner](https://www.openstreetmap.org/way/379165879). The record does not confirm survival of every original wall or later uses. The two visible levels, window placement and wall finish are estimates.

The [low building along Eleventh](https://www.openstreetmap.org/way/379166312) and [small outbuilding west of the church](https://www.openstreetmap.org/way/379166174) have roof and outline evidence only. Openings, doors and finishes are intentionally simple. No tenants or identifying signs are assigned to them. None of these references verifies every feature as of late 2026. OpenStreetMap references © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Reference photos are not bundled.

Run `node --import tsx --test tests/guadalupe-west.test.ts` to check the City perimeters, mesh limits, lighting probes, roof slopes, raised southwest enclosure and clear courtyard at both detail levels.

## The church lawns

The [Moorhead view from Guadalupe](https://sah-archipedia.org/buildings/TX-01-AU7) shows low hedge rows beside both entrances, a taller clipped bed under the south aisle windows and a freestanding brick display. The [City survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) constrains the beds to grass outside sidewalk 471129, paved approach 620872, corner walk 648284 and the building. The hedge ends, heights and leaf colors are estimated. The display cap follows 2017 returns at elevation 39.85–39.88 m near street coordinates u −397.55 and v 147–149.4. Its lettering is generic. The five collision contacts cover only the masonry. Run `node --import tsx --test tests/church-garden.test.ts` to check the lawn limits and sign placement.
