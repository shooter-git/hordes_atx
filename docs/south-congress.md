# South Congress and East Riverside

The City street and sidewalk extracts in [the source manifest](../pipeline/sources.json) locate these display details. The street links are from Property MapServer layer 1. The sidewalk lines are from Transportation_1 MapServer layer 15, December 13, 2026. Attribution belongs to the City of Austin under its [open data terms](https://datahub.austintexas.gov/stories/s/ranj-cccq). See [the map build](../pipeline/README.md) for cache and database licensing.

## Driveways

Ten lines classified `DRIVEWAY` represent the walking route across a vehicle entrance. The model already included these sidewalk strips. The previous curb and grass verge separated them from the road. The display now lowers the curb, joins the road to each crossing with concrete and reserves clearance for the new surface when placing inferred trees and lamps.

Stations run south in metres along the **first segment** of each exported City road link. The station starts at Barton Springs Road for link 16046 and Riverside Drive for link 30211. Each endpoint projects onto the street axis. The perpendicular distance gives the depth to the sidewalk center. Projecting the rounded world coordinates keeps the rendered crossing aligned to the current sidewalk.

| Street ID | Side | City sidewalk ID | World walk index | Start to end (m) |
|---|---|---:|---:|---:|
| 16046 | east | 180465933 | 2717 | 55.12–67.42 |
| 16046 | east | 180344937 | 1842 | 85.29–97.02 |
| 16046 | east | 180467501 | 2754 | 114.35–122.86 |
| 16046 | east | 180344957 | 1843 | 137.79–146.71 |
| 16046 | east | 180502824 | 3545 | 200.21–212.23 |
| 16046 | west | 180478154 | 3051 | 67.29–78.52 |
| 16046 | west | 180344816 | 1839 | 119.27–127.81 |
| 16046 | west | 180558517 | 4733 | 135.28–143.19 |
| 30211 | east | 180477887 | 3044 | 37.19–50.12 |
| 30211 | west | 180469048 | 2804 | 38.62–52.85 |

The apron shape, concrete, taper over 0.85 m and curb heights are inferred. Each apron ends 0.45 m short of the walk center, overlapping the 1.5 m modeled strip. The two southernmost entrances are close to the playable boundary and one extends into the surrounding display area. There is no extension onto private lots. An unmapped gap on the east side between stations 11 and 39 stays open.

## East Riverside

On the first 182.54 m of City street 33158, sidewalk 180572621 lies only 5.65–7.36 m south of the centerline. The opposing walk 180523958 is about 15.3–15.5 m north of it. A symmetric 16 m road covered the nearer sidewalk. Clearance processing consequently removed four records and shortened two.

The display now tapers the centerline toward the north walk. Offsets in metres at stations 0, 28, 100, 168 and 182.54 are 0, 4.4, 3.7, 1.1 and 0 respectively. This is a visual estimate between opposing walks. Both original endpoints and the 16 m width remain fixed. The sidewalk candidates below must clear the revised road before the display accepts the adjustment. The recovered length is 97.534 m.

| City sidewalk ID | World walk index | Former display |
|---:|---:|---|
| 180549272 | 4445 | partial |
| 180572621 | 5051 | missing |
| 180507708 | 3690 | missing |
| 180489808 | 3267 | missing |
| 180294539 | 76 | missing |
| 180329369 | 1298 | partial |

All changes are local display geometry. The City lines, simulation routes, positions, spawn points and authoritative world file remain unchanged. Run `node --import tsx --test tests/street-profiles.test.ts` to check the profiles against the exported records.
