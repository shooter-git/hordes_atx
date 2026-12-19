# Paving from Fifth to Eleventh

The new sheets use ground-level building outlines and the active road and sidewalk meshes. The two strips cover Lavaca to Colorado and Brazos to San Jacinto. Coordinates are in metres in the Congress frame, with u increasing east and v increasing south.

## Limits and sources

The [City of Austin 2023 impervious cover survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) supplies the plan features below. Alley continuity follows the public street geometry and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). Plates whose lower surface is above the street do not occupy the ground. Flares, colors, parking pitch, paint and continuation beneath roofs are estimates. New paving ends at closed portals. A separate building or terrace sometimes supplies the last few metres.

|Block|Surface fit|
|---|---|
|0328|Keep the Lavaca crossing under 653216 open. Draw the outer arrival from 621049 and approaches from 726777, 452487 and 582957. The descending garage slab already extends to u−267.34 between v828.68 and 843.54.|
|0312|Driveways 508437 and 508436 meet Colorado. Exclude the park floor u−266.66…−218.61 v685.25…732.91 and the post office steps.|
|0293|Preserve the alley between the UT and Brown blocks along v619.18 and the Lavaca apron 617214.|
|0278|727732 follows the alley behind Probate Court. Keep both courthouse lawns and the v546.44…552.32 stair court intact. 516071 and 586333 meet Colorado.|
|0260|The alley crosses from v401 to 402. Lot 668743 reaches u−179.85. 495431 enters from Ninth. Preserve the arcade of 726444 and the narrow turn behind 732706 on 577748.|
|0244|Only the surveyed walks, road returns and paved features on the grounds receive hardscape. Retain the lawns. Colorado has an existing service connection.|
|0356|Aisle v839.18 follows the Fifth block at both ends. Take 508434 through to u119.80 under the garage.|
|0330|Service access v731.05 uses 630372 along its north edge. Fill the firehouse opening 579247 to u132.55. Place 495941 inside the separate east drive.|
|0315|709108 and 726600 define both ends of the angled arrival. The southwest patio follows 688902.|
|0297|736196 and 736195 continue beneath the elevated link along v512.07. Preserve the church court, 540472 flank, 537050 lot, and driveways 489208 and 707376.|
|0280|Keep service access near v405 and the L-shaped turn past 474143. Reach through 451065 to u187.07. Pave the cathedral court from 521326.|
|0262|Leave the north-south 706449 connection and the full east-west link open. Inset 462616 is under an upper floor. Use 617993, 664276, 522987 and 474939 for the surface lots.|

## Mesh and verification

The clipped ground partition uses the same centimetre encoding as [the southern blocks](side-paving.md). The surface batches share geometry and shading code. Material 5 reserves the grass texture coordinates for lawn pockets. Footway 596582 cuts through the church garden. Paths 601905, 449686 and 599252 retain their own finish at the Rusk building. The broad lawn limits between mapped paths are estimated. Each vertex samples the current game grade and the adjoining materials share their boundary.

Register `upperWalks(sideWalks(...))` before creating sidewalk cells, and call `upperPaving` after `sidePaving` in the same batch. Run `node --import tsx --test tests/upper-paving.test.ts tests/side-paving.test.ts` to verify passages, covered drives, shade tags, tile independence, strip placement and upright triangles.

## Contact checks

The registered walks reach 4.00 m east of Lavaca by the park, 1.65 m by the bank drive, 4.95 m north of Eighth by the court and 2.22 m north of Sixth by the post office. The concrete returns make up the balance away from these features. At the Lavaca underpass near v834 the survey partly follows the loading drive and loses the far curb under the roof. Continue the west curb near u−287.66 until v841.5 and keep the east edge near u−269.99 beside the sloping garage drive. Extending the roadway to the extremity of the drive here would cover the descent.

When changing a profile or moving a ground wall, check material ownership at both ends of the corresponding aisle. Keep neighboring polygons on one centimetre grid before splitting at the grade sample intervals. This avoids a narrow second surface beside diagonal planting beds and long, nearly straight parking edges.

## East Tenth between Congress and Brazos

Road 695 is the approach immediately west of the 41 segments in the main comparison. The City survey shows a parking recess along the south edge. Its street-grid coordinate changes from v358.67 to v355.91 over 1.38 m approaching Brazos. The [profile](../src/pavedEdges.ts) keeps the original signal endpoints and follows the two edges of 1329703 separately. The sidewalks have varying widths.

| City surface | Use |
| --- | --- |
| 453846 and 681997 | North walk and Congress return |
| 511147 and 578736 | South walk, the studio frontage and the corner at Brazos |
| 598040 | Congress parking access |
| 625829, 625830, 625831 | North apron and paving under the elevated links of 626468 |
| 647950 | Alley south of the studio driveway |

The 2023 survey supplies plan positions. Slab joints, surface colors, continuity under overhead buildings and the curb tapers are estimates. The dense local review projects the two edges, eight lamp bases, six sign locations and two trunks. All eight lamp placements are approximately 0.58 m behind the modeled edge. None of these fixtures obstructed the two passage mouths. This tests placement against the mapped drives. Current curbside equipment still needs dated photographs.

Across the local test window, 151,814 unblocked samples at 0.14 m spacing over eight City polygons all hit hardscape or asphalt. This tests contact, not material or curb classification. For instance, 65 of 9,703 sidewalk 578736 samples hit the road. The garage approach, return and alley sweeps checked 54,729 points at each level of terrain detail. A fine pass found a small lip at the southwest return and two along the west side of the alley. Their supports now extend beneath the adjoining edges. Three lines through the northern passage crossed the joins without a vertical step above 9 cm at 5 cm intervals. Use [eight street cameras](../bench/tenth.mjs) for the surface, station and cathedral.
