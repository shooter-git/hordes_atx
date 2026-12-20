# West Sixth to Ninth, Rio Grande to Guadalupe

West Sixth climbs about 5.8 m from Rio Grande to Guadalupe. A block north, San Antonio ends on lower Seventh. At street coordinates u −472 m, the upper and lower lane samples are 4.61 m apart vertically. The southern approach and the nearest vehicle position both stop 4.8 m short of the graph node, keeping them below the [bank on Seventh](west-roads.md).

## Street layout

Blocks 0255, 0271, 0287, 0294 and 0303 use eleven new profiles. Each keeps the original City endpoints. The 271 sections record both transverse edges in avenue metres. Their source is the [City of Austin 2023 impervious cover survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1). At a median the two outer curbs define the full width. The islands have their own raised, closed edges.

| Street | City segments | Evidence and treatment |
| --- | --- | --- |
| West Sixth | 483, 871, 802 | Four westbound lanes [west of Nueces](https://www.openstreetmap.org/way/315904415), [to San Antonio](https://www.openstreetmap.org/way/989393067) and [to Guadalupe](https://www.openstreetmap.org/way/37020142). Signals at Rio Grande, Nueces and Guadalupe. No verified angled parking or protected bikeway here. |
| Nueces | 482 | The [bicycle register](https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/TRANSPORTATION_bicycle_facilities/FeatureServer/0) lists bike lane 159379. The [mapped road](https://www.openstreetmap.org/way/315904410) has a lane in each direction. The two [alleys](https://www.openstreetmap.org/way/37782970) [meet Nueces](https://www.openstreetmap.org/way/576636149) at different stations. |
| San Antonio | 330 | [Two-way street](https://www.openstreetmap.org/way/989393068) with west driveway 619092 and an alley farther south. [Stop control](https://www.openstreetmap.org/node/3147351521) at Sixth. |
| Rio Grande | 273, 243, 474 | The road narrows near the islands at Eighth. Preserve the west and east lanes south of the intersection. Allow for service approaches including [the middle alley](https://www.openstreetmap.org/way/37782971), 541689 and 609212. |
| West Seventh, Eighth and Ninth | 419, 52, 962 | Two-way local sections with [marked crossings at Seventh](https://www.openstreetmap.org/node/6427191489), [an uncontrolled crossing at Eighth](https://www.openstreetmap.org/node/12250748995) and [a crossing at Ninth](https://www.openstreetmap.org/node/6427189781). |

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The shared road register and previous profiles retain the remaining block edges. The new surfaces include 21 drive and alley openings. The seven median polygons at Eighth are 731364, 594501, 473553, 558013, 626613, 458680 and 538336. Widths of painted lanes, drive flares and crossing strokes are estimates.

## Sidewalks and planting

Five pavement groups cover sidewalks, driveways, paved parking, service approaches and the medians. The 2023 layer leaves gaps along the newer tower outline. The model extends the walks between the walls and curbs along the mapped [San Antonio](https://www.openstreetmap.org/way/622910494), [Sixth](https://www.openstreetmap.org/way/622910495), [Guadalupe](https://www.openstreetmap.org/way/622910493) and [Seventh](https://www.openstreetmap.org/way/622910496) paths. Eighteen steel-edged tree wells follow the local slope and fitted tree centers. Their profiles and materials are inferred.

The fit moves 23 trees clear of streets and walls and omits two conflicting locations inside footprints. Two sign posts move clear of the roadway or mast while retaining their bearings. Five of the 69 lamp locations use [City banner supports](https://maps.austintexas.gov/arcgis/rest/services/AmandaROW/SignsBanners/MapServer/1) 266, 277, 281, 287 and 293. A [lamp near the lower junction](https://www.openstreetmap.org/node/13036454290) informs the San Antonio approach. Other lamp positions use estimated spacing. Stop 1967 includes its pole and one bin. Present-day canopy, stall usage and precise street furnishings need dated field confirmation.

## Grade and checks

The 2017 USGS flight predates recent development. With the pinned 3097433c1 tile available, run `python3 pipeline/rio_grade.py --check`. The two grids use 2 m spacing and heights in centimetres relative to the lake datum. Samples use the local median of classified ground returns in half-metre cells. Values in gaps beneath buildings are interpolated. The earlier split-level fit takes precedence where the patches overlap. Terrain regions with more than 65,535 unique vertices use 32-bit indices to avoid wrapping distant faces back across the district.

Run `node --import tsx --test tests/{rio-roads,west-roads,west-spawn,side-streets,upper-streets,north-streets}.test.ts` to check the fitted road joins, access points, lamps, traffic direction, terrain indices and island rims.

## The Seventh Street apartments

[Seven’s parking instructions](https://www.sevenapts.com/austin/seven/amenities/) distinguish the public garage on West Seventh from resident parking on Rio Grande. The [2015 site plan, sheet 6](https://services.austintexas.gov/edims/document.cfm?id=227301#page=6) shows both access points. The 2023 sidewalk polygon 552706 has a rectangular return from u −656.64 to −649.38 on Seventh. The modeled driveway follows it. The west drive is estimated near v 709 m from the plan and the spacing between the surveyed tree wells. Gaps between the public walk and tower face have been paved. The plan alone does not establish the current signs.

Eight openings in sidewalk 552706 have high vegetation returns in the historical flight. Their heights guide the trees around the corner. The [bench](https://www.openstreetmap.org/node/12641083374) sits behind one opening. The [bicycle parking](https://www.openstreetmap.org/node/12641115902) has four stands for eight spaces, with spacing estimated. The two waste bins follow [the corner](https://www.openstreetmap.org/node/12641063742) and [Seventh](https://www.openstreetmap.org/node/12641089026). Three lamp supports shift away from the trees and public approach. At Posada del Rey, driveway 619092 meets the east wall at v 716–722 m. One previously fitted tree moved west of the front steps on Seventh.
