# West Ninth from Rio Grande to Nueces

West Tenth, Rio Grande, West Ninth and Nueces bound block 0238. A through alley divides the block into a northern half of 4,377 m² and a southern half of 4,455 m². The usable paving narrows from about 4.9 m at the Rio Grande end to 4.1 m at Nueces. The four rear lots open onto that alley. The residential garage has its own approach from Nueces.

The [City planimetric survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) supplied 135 intersecting features, including neighboring parcels. The [source register](../pipeline/sources.json) pins the query and digest under `nueces-ninth.json`. The [City 2025 aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer) helped identify the painted crossings and parking rows. No aerial pixels ship in the game.

| City feature | Street treatment |
| --- | --- |
| 1329703, 1329705 | Fitted Rio Grande curbs between the [Tenth Street circle](west-tenth-street.md) and Ninth, the through lane and both alley mouths |
| 646341, 458410, 692668, 511207 | Four irregular rear parking lots |
| 627126, 685123, 648370 | The garage apron, a southward alley driveway and the driveway facing Ninth |
| 488589, 563401, 683379, 539102 | Tenth and Nueces walks, preserving the [existing Tenth landing](nueces-tenth-street.md) |
| 469453, 469839, 476608, 480335 | Ninth and the separate links to the raised house approaches |
| 574485, 461898, 450414 | Opposite sidewalk returns and the short connecting slab west of Rio Grande |
| 671767, 685720 | Paved patio areas separate from the raised deck at 665582 |

The [grade generator](../pipeline/rio_grade.py) samples 2017 USGS class 2 returns from tile 3097433c1 on a 2 m grid. These elevations predate some current improvements. The [paving generator](../pipeline/nueces_ninth_paving.py) uses 25 cm cells beside the garage sill and adapts triangle density to each slope elsewhere. It clips the new work against both of the adjoining blocks' concrete meshes. The three short paths from the Tenth sidewalk to the entrance steps are inferred. Curb heights, paint dimensions, stall positions and six lamp locations are estimates.

The [City sign inventory](https://data.austintexas.gov/d/ggnk-3ykn) locates [18 additional supports](../src/nuecesNinthSigns.ts). The all-way stop at Ninth carries both street names. Yield face 844699 shares the existing Rio Grande pole at the splitter. Signs 845595 and 845596 mark the 15-minute service zone on Nueces. Some positions shift away from lanes and vegetation. Lettering is original and the parking messages are shortened. Among the game's indexed trees, 4801 was inside the current building outline at 484770. The revised placement omits it and shifts 4775, 4856 and 7264 clear of the drives and curbs.

[Mesh tests](../tests/nueces-ninth-street.test.ts) check the traversable alley, curb cuts, lots, walks and garage approach. [Fixture tests](../tests/nueces-ninth-signs.test.ts) check pole support and clearance. Verify the generated data with `python3 pipeline/rio_grade.py --twelfth --check` and `python3 pipeline/nueces_ninth_paving.py --check`.
