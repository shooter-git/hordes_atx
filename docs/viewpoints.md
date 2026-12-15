# Austin reference views

Run `ATX_REVIEW=1 npm run smoke` after the static build. The test writes a side-by-side `index.html` and game renders in the review folder under `test-results`. The HTML loads unmodified reference thumbnails from Wikimedia Commons when opened online. The distributed game never requests or packages these images.

Published positions use coordinates from the file page. All headings, pitch, camera height and vertical fields of view are estimates. The Frost camera moves about 20 m to the nearest street to clear an obstructing wall. The Rainey views use late afternoon to approximate the September sunset in December lighting. The aerial position uses the published coordinates with estimated relative elevation. See [camera inputs](../tests/views.json) in degrees. Several views predate major construction, so use them for stable geometry and sight lines only. An automated capture is not a passing comparison.

| Reference and file page | Photographer | Date | License | Position |
| --- | --- | --- | --- | --- |
| [Congress Avenue Bridge north](https://commons.wikimedia.org/wiki/File%3AAustin_downtown.jpg) | Zereshk | 2005 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | approximate |
| [Pfluger Bridge east](https://commons.wikimedia.org/wiki/File%3ADowntown_Austin_from_Pfluger_Pedestrian_Bridge%2C_October_2022.jpg) | Ryan Friesen | 2022 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | approximate |
| [Main Building from South Mall](https://commons.wikimedia.org/wiki/File%3AUT_Tower_-_Main_Building.JPG) | Guðsþegn | 2012 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | published position, adjusted heading |
| [Lou Neff Point](https://commons.wikimedia.org/wiki/File%3AAustin_TX_skyline_from_Lou_Neff_Point.jpg) | Mike Credille | 2008 | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) | approximate |
| [Bullock from Capitol Mall](https://commons.wikimedia.org/wiki/File%3ABullock_Museum_Capitol_Mall_Austin_Texas_2023.jpg) | Larry D. Moore | 2023 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | published position, adjusted heading |
| [South grounds of the Capitol](https://commons.wikimedia.org/wiki/File%3AThe_Texas_Capitol%2C_Austin.jpg) | Rainer Ebert | 2010 | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | approximate |
| [East Sixth at the 600 block](https://commons.wikimedia.org/wiki/File%3ANorth_Side_600_Block_East_6th_Street_Austin_Texas_2022.jpg) | Larry D. Moore | 2022 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | published position, adjusted heading |
| [Aerial from Colorado River](https://commons.wikimedia.org/wiki/File%3AAustin%2C_TX_skyline_2026.jpg) | Quintin Soloviev | 2026 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | approximate heading |
| [Rainey skyline southeast](https://commons.wikimedia.org/wiki/File%3AThe_Rainey_Street_District_skyline_in_Austin%2C_Texas%2C_reflecting_on_Lady_Bird_Lake.jpg) | Oleg Yunakov | 2024 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | published position, adjusted heading |
| [Frost from East Fourth near San Jacinto](https://commons.wikimedia.org/wiki/File%3AFrost_Bank_Tower_in_Austin.jpg) | Odettetellsastory | 2026 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | adjusted to nearby street |
| [East Sixth at the 500 block](https://commons.wikimedia.org/wiki/File%3ANorth_Side_500_Block_East_6th_Street_Austin_Texas_2022.jpg) | Larry D. Moore | 2022 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | published position, adjusted heading |
| [Rainey skyline east](https://commons.wikimedia.org/wiki/File%3AHigh-rise_buildings_of_the_Rainey_Street_District_in_Austin%2C_Texas.jpg) | Oleg Yunakov | 2024 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | published position, adjusted heading |

Inspect ground level, skyline and occlusion independently. Check the building order, setbacks, roof outlines, facade rhythm and the road or water in the foreground. Record visible discrepancies in [POLISH.md](../POLISH.md). Keep comparisons open when a viewpoint is misaligned or the reference is too old to confirm the buildings.

## First comparison pass

The first High recording covered 12 viewpoints and two lighting states for each of 21 districts. At 960 by 540, the frame scan found 2,700 frames, 56 transitions and no uniformly blank frames. The following observations compare the game with the credited image at each position. They predate the lens, landscaping, access deck and street-detail revisions. None establishes a complete late-2026 match.

| Camera | Observation and correction needed |
| --- | --- |
| Congress Avenue Bridge north | The road points toward the Capitol. The reference uses a much tighter lens. Buildings postdating 2005 need a separate contemporary reference. |
| Pfluger Bridge east | The Independent appears left of the sail. The sail has the wrong profile and the railroad bridge, trees and water reflections are missing. |
| Main Building from South Mall | The clock is present. The foreground needs the paved mall, red roof and arched base. The tower crown and window rhythm differ. |
| Lou Neff Point | Flat teal water dominates. Trees and distant buildings disappear before reaching the horizon. The 2008 image cannot validate newer towers. |
| Bullock from Capitol Mall | The first compass heading points at the wrong part of the complex. The dome and portico need to project from the facade. |
| South grounds of the Capitol | The dome is aligned. An oversized service platform obscures the finial and the grounds lack the curved drive, trees and lawn. |
| East Sixth at the 600 block | Low buildings match the general scale. The street lacks storefront arches, brick and a varied roofline. |
| Aerial from Colorado River | Waterline is in the expected direction. The first camera crops the crown. Its stepped base, adjacent towers and shoreline need work. |
| Rainey southeast | December renders at the photo hour are too dark. Compare in late afternoon. The water needs reflections and the shoreline needs vegetation. |
| Frost near San Jacinto | The published position looks into a low brick building. Move the camera south to clear it before comparing the crown. |
| East Sixth at the 500 block | The compass looks along the road. Turn toward the storefronts and compare door spacing and facade depth. |
| Rainey east | The skyline appears behind a railing. Missing water reflections and weak variation in tower profiles remain visible. |

## Second comparison pass

The second High recording used estimated vertical fields of view and revised headings. QA inspected the earlier game render, revised render and credited reference together for each view. The geometry test checks that the peaks and upper floors of the ten landmark targets are within the camera frame and visible through the collision map. That calculation excludes the landmark's own podium, street furniture and trees. A passing projection check is insufficient for photographic parity.

| View | Changes observed | Still unresolved |
| --- | --- | --- |
| Congress Avenue Bridge | The telephoto framing now places the Capitol at the end of the street, with trees and bridge railing visible. | Traffic signal across the upper dome and small differences in facade scale. The 2005 photograph excludes newer towers. |
| Pfluger Bridge | Rail crossing, bank trees and lake reflections are present. The Independent appears to the left of Block 185. | The Independent is partially cropped. The sail needs a stronger profile from the west. |
| Main Building | The plaza now has paving and trees. Arches, red roofline and a higher-contrast clock are visible. | The upper shaft reads wide and the crown needs more architectural detail. |
| Lou Neff Point | Reflections and shoreline have replaced the flat lake. | The back row has simplified block silhouettes. The 2008 skyline cannot establish current tower order. |
| Bullock Museum | The revised angle centers the rotunda and shows a domed roof and masonry trim. | The monument, arcade, glazing and mall foreground differ from the photograph. |
| Capitol south grounds | The dome has a visible finial and a framed entrance. The lawn includes paths, trees and monuments. | Path alignment and density of mature trees differ. Scaffolding in the 2010 reference limits the comparison. |
| East Sixth, 600 block | Ground-floor storefronts and awnings now line the street. | Missing variations in brick, archways, colors and parapets. |
| Colorado River aerial | The new lens includes Waterline's crown, stepped floors, bridge crossings and reflected skyline. | The transition at the edge of the map remains visible. The near tower's crown, bays and lower massing need refinement. |
| Rainey southeast | Late-afternoon lighting, trees and reflections expose the shoreline and skyline. | Haze and simplified towers obscure individual details. The photograph predates completion of Waterline. |
| Frost near San Jacinto | The shifted camera clears the immediate brick wall and frames the correct block. | The broad podium obscured most of the crown. A narrower midrise was added after capture and passed geometry tests. Visual sign-off is pending. |
| East Sixth, 500 block | The view now faces shops and awnings instead of the road center. | The local venue silhouettes remain too uniform. |
| Rainey east | Late-afternoon sun, trees and visible water reflection improve skyline legibility. | A bridge post obscures part of the view, and the reference shows construction in progress. |

All twelve comparisons remain open for visual sign-off. The screenshots establish progress on specific features and sight lines. No photographic accuracy threshold was inferred from them.

## Moving street review and fourth comparison

All twelve cameras were repeated in the production renderer at High. The following observations describe that pass and the changes it prompted. Sign-off is still open for every pair.

| Camera | Observation and follow-up |
| --- | --- |
| Congress Avenue Bridge | The Capitol reads at the end of the corridor. Signals still cross the frame and the skyline is too bright around the dome. |
| Pfluger Bridge | The Independent and the sail have the right left-to-right order. The sail appeared rounded and blue. Reworked the leading edge, silver fins and roof line. The rail span, vegetation and podiums remain approximate. |
| UT South Mall | Clock and arcade are legible. Plaza edges are sparse, the steps and roof are simplified, and the historic photograph predates restoration. |
| Lou Neff Point | The bank and skyline reflect in the lake. There is too little foreground water. The older photograph predates most of the current west skyline. |
| Bullock Museum | The facade now has an arched rotunda. It needs a recessed entrance, a better scale relationship with the wings and more detail along the mall. |
| Capitol grounds | The dome and steps read against the sky. The wide straight approach and sparse trees miss the lawn, monument and circulation pattern in the photo. |
| East Sixth, 600 block | The revised frontage has brick-colored upper stories and arched windows. Roof heights, material breaks and the narrow frontages still repeat. |
| River aerial | The upper floors of Waterline repeated the podium grid. Reworked the setbacks, crown and upper lattice. The waterfront landscaping and distant silhouettes remain incomplete. |
| Rainey southeast | The shore curves around the tower cluster. Haze, apartment silhouettes and tree density differ. The photo shows construction. |
| Frost from Fourth | The dark blue shaft comes into view above the podium, but the foreground and crown proportions differ. A portrait reference makes lens matching difficult. |
| East Sixth, 500 block | The intersection frames the mixed-height frontage, but cornice details, wall colors and tree coverage remain approximate. |
| Rainey east | A traffic signal and bridge railing overlap the skyline. Review camera placement and street furniture against a more recent view before judging the tower order. |

## Extended skyline pass

The [current camera file](../tests/views.json) contains the positions, field of view and angles for the High comparison. These are estimated viewpoints. For the southeast Rainey view the camera moves toward the edge of the bridge and uses a 54° vertical field of view and 11.5° upward tilt. This keeps the top of Waterline in frame. The updated series includes the rebuilt museum arcade, clock hands, separate East Sixth frontages, the riverbank, The Travis and a wider skyline. The inspection waits for visible outlying tiles to decode. The [review log](../POLISH.md) distinguishes geometry checks from photographic approval.

## Six skyline comparisons

The latest High study uses the same camera table and 1152 × 648 frames for both versions. It compares views 0, 1, 7, 9, 5 and 8, with the first camera numbered zero. No photograph or geographic input changed. Daylight haze on High and Ultra is lighter, with the largest change at midday. The construction years and perspective limitations above still apply.

* At Congress Avenue Bridge and the Capitol grounds, the lantern has a darker drum behind a ring of columns. Signals still cross the approach in the longer view.
* From Pfluger, the western edge of Block 185 has a stronger curve and the silver fins project farther from the wall. The riverside trees, rail crossing and neighboring blocks still differ.
* The Colorado River aerial now shows pale posts in front of a recessed top floor on Waterline. The podium and lower landscape need detail. The earlier southeast Rainey view shows the broader context but predates completion.
* At East Fourth, Frost has five stepped tiers with chamfered corners and paired crown facets. The rooftop landing remains on the third tier. The foreground and perspective are still different from the photograph.

These changes address visual differences. The comparisons remain open for final review.
