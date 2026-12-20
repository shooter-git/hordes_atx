# West Tenth from Rio Grande to Nueces

Block 0223 is bounded by Rio Grande, West Eleventh, Nueces and West Tenth. The west parking entrance and the east drive end on separate sides of a planted court. The game keeps the two approaches separate.

The [City planimetric survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) returned 129 intersecting features, including parts of neighboring blocks. The [source register](../pipeline/sources.json) pins the query and SHA-256 under `nueces-tenth.json`. The [City 2025 aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer) supports the roof arrangement, pool, paths, crossings and parking areas. No aerial pixels ship with the game.

| City feature | Treatment |
| --- | --- |
| 1329703, 1329705, 737039 | Measured street edges and the small asphalt wedge joining [the circle](west-tenth-street.md) |
| 650746, 642454 | Paved parking with a separate unpaved area north of it |
| 482375, 564128, 642902 | The Eleventh driveway and two entrances along Nueces |
| 565267, 646248 | Two distinct curb cuts facing West Tenth, with a narrow raised return between them |
| 475212, 493582, 683268, 669608 | Main sidewalk runs and four corner returns |
| 725926, 468277, 689764 | Pool deck, north path to the building and a stepped 102 m² opening for water |

The [grade generator](../pipeline/rio_grade.py) adds a 2 m grid from the 2017 USGS class 2 ground returns on tile 3097433c1. Lawn elevations had carried onto the deck. Cells touching the pool or deck now share a 22.93 m game elevation, with a 3.5 m transition to the surrounding yard. The [paving generator](../pipeline/nueces_tenth_paving.py) adapts triangle spacing to the slope and keeps the old circle ramp ends. The west carriage route and south walk follow the [historic HABS plan, sheet 2](https://tile.loc.gov/storage-services/service/pnp/habshaer/tx/tx1100/tx1121/sheet/00002v.jpg). Short porch links, the deck height, curb heights, six lamp locations, paint dimensions and stall spacing are estimates.

The [City sign inventory](https://data.austintexas.gov/d/ggnk-3ykn) supplies bearings for [eight additional supports](../src/nuecesTenthSigns.ts). The yield sign shares a pole with two street-name faces. Some positions shift back from the projected travel lane, particularly beside the east splitter. Graphics use original lettering and shortened messages.

[Mesh tests](../tests/nueces-tenth-street.test.ts) sample both sides of the pool edge, all six lowered curb openings and the circle seam. [Sign tests](../tests/nueces-tenth-signs.test.ts) check clearance and support. To verify generated data, run `python3 pipeline/rio_grade.py --twelfth --check`, `python3 pipeline/nueces_tenth_paving.py --check` and `python3 pipeline/west_tenth_paving.py --check`.
