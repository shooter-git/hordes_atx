# Pease school block and West Twelfth

Block 0187 occupies the full block between Rio Grande Street, West Avenue, West Eleventh and West Twelfth. From Rio Grande, the longer of two pullouts opens beside the path to the main door. The school lot opens onto Eleventh. The grounds have no public through alley. The west walk passes below the retaining wall.

## Survey and imagery

The [City planimetric survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) supplied 141 features in the query window. The [source register](../pipeline/sources.json) pins the request, response size and SHA-256 digest under `pease.json`. The [paving generator](../pipeline/pease_paving.py) uses those polygons in the same local grid as [the next block east](rio-eleventh.md).

| City feature | Representation |
| --- | --- |
| 1329705 | Curb cross sections along West and Eleventh, continuous paving under the two Twelfth carriageways and both Eleventh corner returns |
| 538686 | Narrow east tip of the median. The uninterrupted hole in the road defines the full 292 m² island. |
| 704301, 553260 | North walk and returns across Twelfth |
| 661945 | Perimeter walk and the approach to the east door |
| 709797 | School lot with two narrow breaks in the paving and an exit onto Eleventh |
| 460814, 458675 | Short and long bays west of Rio Grande. Both are open along the full length of the recessed curb. |
| 469819, 610036, 583580 | Paved areas flanking the main building and the Eleventh apron |
| 581520, 575302 | Play court and the adjoining open ground |

The [2023](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2023/ImageServer) and [2025 City aerials](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer) show the shape of the parking aisle, lines of stalls and striped crossings. The 2025 view supports continuing the lawn across the former southwest shed footprint, 677951. See also the [City packet, page 3](https://services.austintexas.gov/edims/document.cfm?id=478020#page=3) for the west side. No photographs ship with the model.

Stall counts, pitch, wheel stops, stripe dimensions, curb profiles and unrecorded lamp positions are estimates. In particular the two pullouts have no assigned stalls in this model. Each Twelfth travel strip fits between the tightest surveyed edges. The full road surface continues out to the curved curbs and around the tapered median. The graph retains both original junctions.

## Reproduction and checks

Run `python3 pipeline/pease_paving.py --check` against the pinned survey and current Twelfth grade grid. The generator starts on the 2 m elevation cells and refines nonplanar cells according to the difference between the triangle and the bilinear grade. At West Avenue it cuts directly along the toe and top of the short, steep bank. The [street tests](../tests/pease-street.test.ts) check the solid exclusions, lot boundaries, play surfaces, grade-dependent geometry and travel lanes.

## Signs and covered paths

The [City roadway sign inventory](https://data.austintexas.gov/d/ggnk-3ykn) supplies the location, bearing and message for each of the [21 supplemental posts](../src/peaseSigns.ts). They include the speed beacon on Rio Grande (757677), the three pull-forward signs (757691, 757694, 757695), school warnings on Eleventh (758026, 758038), paired bicycle warnings on Twelfth (755830, 761577) and the keep-right sign at the median nose (755851). The school beacon is dark. Its schedule is unknown. Other panels use original pictograms and short text. Payment flags share both faces on one post. The model shifts some positions to clear the road, a trunk, or the returned seats near the entrance. It omits supplemental restrictions on several shared signs.

The southeast projection of gym 734780 is a canopy. The path continues below it to the diagonal wall. The canopy corner and both retaining-wall seams have regression checks in the street tests.
