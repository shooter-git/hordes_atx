# Rio Grande to Nueces, West Eleventh to West Twelfth

The central alley divides [five outlines to the north](rio-north.md) from [eight to the south](rio-villas.md). Block 0192 continues uphill from [Nueces](nueces-street.md). The model climbs 4.14 m going west on Eleventh and 2.28 m on Twelfth. The two Twelfth carriageways separate around a 317 m² median. The service lane and the parking areas behind the houses stay open.

## Streets and sidewalks

The [City planimetric survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) supplies 153 features in the query area. The [paving script](../pipeline/rio_eleventh_paving.py) clips the road, four parking areas, six drives, sidewalks and private walks at the block boundaries. On Twelfth, a single nominal width per direction previously covered the refuge. The new bends clear both of its narrow ends. Three dropped curbs connect to the lots and vehicle storage wing. The marked bays fit inside the parking areas. Their spacing and the short links to the house steps are estimates.

| Survey segment | East or south end, m | West or north end, m | Grade pairs | Largest residual, m |
| --- | ---: | ---: | ---: | ---: |
| West Twelfth north, 213 | 25.344 | 27.628 | 24 | 0.022 |
| West Twelfth south, 931 | 25.344 | 27.628 | 24 | 0.023 |
| West Eleventh, 992 | 22.595 | 26.738 | 24 | 0.017 |
| Rio Grande, 1053 | 26.738 | 27.628 | 29 | 0.029 |
| Nueces, 1054 | 22.595 | 25.344 | 29 | 0.029 |

Heights use the game datum of 130.42 m. The [grades](grades.csv) measure agreement with the 2017 ground survey used to fit the streets. The 2 m grid blends into the neighboring patch. These residuals describe sampled centerlines only. Changes since the flight and small features such as curb ramps are uncertain.

## At walking height

The four hoops and pay station at 1111 Rio Grande follow the [City photograph on page 64](https://services.austintexas.gov/edims/document.cfm?id=349478#page=64). The pair at Capitol Quarters interprets the [engineer's account of bicycle parking](https://structurestx.com/portfolio/capitol-quarters/) and the City's bicycle parking sign 266469. Their count and location on Nueces are estimates. The planter, landscaping, garden beds and 14 new lamp positions are also inferred. Two pairs of duplicate tree positions and two trunks inside buildings were removed.

The City sign inventory includes two school warning panels (757662, 757989), 25 mph limits (757676, 757723), permit restrictions (757655, 757658), loading zones (757673, 757703, 758007, 758010), payment signs and a stop sign at Rio Grande and Eleventh (758001). The render uses short labels. Three secondary panels share existing poles. The northern Eleventh signs were seated behind the curb, with additional spacing near tree trunks. The southern speed post moves roughly 2.5 m west to clear the junction. Current exact pole positions and restrictions need a site check.

## Checks

- Recreate the generated panels with `python3 pipeline/rio_eleventh_paving.py`. Add `--check` to compare. The query and SHA-256 are pinned in [sources](../pipeline/sources.json). Check the ground with `python3 pipeline/rio_grade.py --twelfth --check`.
- Run `node bench/west-surfaces.mjs --eleventh --dense --details`. The five segments passed at 162,515 points. The maximum difference between the road mesh and ground after subtracting the asphalt offset was 49 mm. The largest axial step was 18 mm.
- Independent checks covered 402,167 wall rays and 30,919 roof positions at both detail levels. All five staircases passed 30 approaches and descents. The largest measured step discrepancy on the north porches after repair was 2 mm. Fourteen routes past the new furniture passed. All six racks stopped a direct approach.
- Run `node bench/rioEleventh.mjs` against a production build for both directions of the five road sections and 21 additional street-level cameras, by day and at night. The cameras show the game. Matching contemporary photographic coverage remains open.
