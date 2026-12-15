# The Capitol and its north garden

The central axis runs about 18.33 degrees west of south. Heights here are metres above the game lake, which is at 130.4204 m in the survey. The Great Walk study follows the simulation at one metre intervals for 162 m. The player climbs from 28.405 m to 38.119 m, passing the south steps. The original terrain comes from a 10 m grid. Sampling the game more frequently describes the walk between grid points.

## Shape and grade

City building 533822 includes part of the south stairs. The full outline remains in the register. The walls stop behind the steps and the covered north passages stay clear between the four stone piers. The approach rises over the paving to a threshold. The north entrance is scenery. Indoor play uses the south door. The rotunda interior is an interpretation. A save from the previous flat east roof retains the visitor's jump height when the landing moves from 58.419 to 64.68 m.

The [National Park Service description](https://npgallery.nps.gov/GetAsset/d0141028-4d8a-48d8-b0a7-9e8043d83615#page=2) distinguishes the triumphal arch and the columned north portico. The [historical account](https://texashistory.unt.edu/ark:/67531/metapth101212/m1/274/) describes the paired columns. The State Preservation Board documents the [oak doors](https://tspb.texas.gov/prop/projects/tc-projects/post/2018-door-preservation/Exterior_Door_Preservation_Project.pdf), [two north decks](https://tspb.texas.gov/prop/projects/tc-posts/2018-deck-replacement/Deck_Replacement_Update_2-20-18.pdf#page=2), [dome finish](https://tspb.texas.gov/prop/projects/tc-projects.html), [figure](https://tspb.texas.gov/plan/brochures/doc/out_of_print/capitol_goddess/capitol_goddess.pdf#page=3) and [302.64 ft height](https://tspb.texas.gov/prop/tc/tc-history/myths-legends/index.html). These are architectural references only.

The library of local comparisons adds [Texas Capitol Building – North](https://commons.wikimedia.org/wiki/File:Texas_Capitol_Building_-_North.jpg) by Clairissa Simmons, 2015, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The review photograph is resized, with embedded metadata removed. It stays outside the runtime and the Git tree. The original file SHA-256 is 37b301bd8774c3916120c31ccc83dfa6cbf66a4ecaf244483a0b5fe65a5a243c. The viewpoint is estimated. The photograph informs the four shafts, three arches, seven paired window bays, six roundels and the oculus. The emblems, plantings, flag folds, surfaces, lighting and furnishings are simplified.

## Survey evidence

The [single-site result](capitol-survey.csv) uses the 2017 USGS 3DEP tile 3097433c1, class 6, a 1 m inset and 50 cm cells. The [city study](flight.csv) uses the same roof points and a different surrounding-ground mask. Return heights under the projecting porticos remain in both studies. A flat extrusion at the height of the star has a median error of 64.359 m. The previous playable model already separated the dome from the roof.

| Surface | Paired cells | Median absolute error | P90 | Maximum |
| --- | ---: | ---: | ---: | ---: |
| Previous playable Capitol | 26,826 | 5.60 | 11.84 | 24.24 |
| Revised Capitol | 26,826 | 0.16 | 1.16 | 36.73 |
| Ground around the building, single-site mask | 5,737 | 0.30 | — | — |

The maximum increased. A return at 38.14 m beneath the south pediment shares the same plan position with a modeled surface at 74.87 m. This comparison always uses the highest rendered triangle. Individual returns under the covered entrances can be well below that surface. All 26,826 observed roof cells intersect the mesh. Coverage is 84.0% of the inset. The same survey guided the fit, so the errors describe agreement with historical data. They cannot certify present-day condition.

The chamber ridges, end pavilions, north skylight, shoulder hips, pilasters and dome use distinct profiles. The star reaches 128.649 m, 2.9 cm above a 128.62 m unclassified high return. The underlying datum and the sculpture shape have greater uncertainty than that difference. Both detail levels share the same main silhouettes.

Four small extension houses (549696, 588778, 633420 and 732333) rise to 42.31 m. The central pair (590681 and 676189) reach 45.67 m. Their median differences from paired 2017 roof cells range from 0.15 m to 0.76 m. The source maximum heights remain in the inventory. The visual roofs use the surveyed crests. Lowering the north light well to about 1 m above grade restores the hedge line. The beds, portal finish and curved metalwork are estimates. The generic shadows and visibility bounds of the six houses still use the source heights.

## Review procedure

Run the Capitol survey check and citywide check in the [pipeline guide](../pipeline/README.md). The tests exercise the two detail levels, four pavilion peaks, roof support, ten south steps, five north steps, all three north passages, roof sight lines and saves. The local comparison includes 14 matched High views, the Great Walk trace and the north photograph. The city gallery also uses twelve other reference cameras. Photo parity, current construction, mobile GPU timing and a complete motion review remain open.
