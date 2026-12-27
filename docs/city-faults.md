# Faults of the game's own making

Places where the city looked wrong because of how it is drawn, not because the survey was. Found by the [survey](real-austin.md) and while the creek bridges were built.

| Fault | Cause | Now |
|---|---|---|
| Interstate 35's lanes, ramps and frontage roads ended in teeth, up to 4 m long | The sides of the pavement were points in the surveyed mesh but not edges, so its triangles ran across them. Along banks the plan also lies up to 3 m inside the slope | Every side is an edge of the mesh. Lanes level out to their kerb and the bank begins there. Corners sharper than 45 degrees along the edges: 1,344 before, 527 after |
| Black jagged patches at the foot of four garages, from the air | Points that only the distant ground uses had no direction to be lit from | They take it from the distant ground's own triangles |
| Roofs that nearly touched the ground | On 27 steep wings the samples round the rim fell past the wall, so the eave came out less than 2.4 m above the ground | The surveyed ridge stays and the roof falls at 45 degrees. The eave is estimated |
| Trees in the lanes of I-35 and through the decks of MoPac and Barton Springs Road | Crowns were planted from the park's survey without a look at the roads above | 68 crowns left out |
| A straight bar of land across the lake at the western seam, and a smaller one in the east | The first map's outermost ground posts were never asked whether they lie in the lake, and stood 0.3 m above it | 27 posts and 422 cells of the park's sheet laid on the bed (`pipeline/lake_seam.py`) |
| A stray kerb on the lawn of the Sandra Muraida roundabout | A street's kerb was drawn across the ring | Left out |
| Thin dark slits in the pavement beside garage ramps | The paving was cut out for the ramp and left without a face, so where the ground slopes one looked under it, at 130 of 134 gates | Both sides of the cut have a face now. `bench/ramp-edges.mjs` still finds a step at 18 gates, mostly at planters and door posts |
| Dark lines across the pavement in front of garages | The drive ran 1.15 m past the place where the paving was cut for it, and ended there in an upright face on whole slabs. The faces along its sides stood a few millimetres out of the ground | At 125 gates the drive now dips under the slabs and ends in one clean line. The faces beside it slope, so that they catch the light as the slabs do |

## I-35 after the change

[freeway_check.py](../pipeline/freeway_check.py) finds the lanes a median of 0.018 m from the lidar (0.017 before) and the ground 0.025 m, as before. The bridge decks have not changed. The ways that the infected take between levels were walked again.

## Checked and left

- The black patches on the roof of building 591738 (x 642, z 1118) are the shadow of the tower beside it.
- No tree stands on the asphalt of a city street. Those that seem to are in planted medians.

## Still open

- The lake's north bank still turns in steps of 5 to 10 m in places.
- The street mapped over Waller Creek at East Second, and doubled trees near x 316, z 2113.
- Where a kerb stops short of a junction its end is open, and one sees that it is hollow.
