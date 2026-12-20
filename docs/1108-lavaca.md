# 1108 Lavaca and 307 West Twelfth

The [City of Austin survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) groups the office and adjoining Granger Garage into one six-corner outline, **465780**. The [state project record](https://www.tdlr.texas.gov/TABS/Projects/EABPRJB6805393) names the office the TADA Building. The [Texas Hospital Association](https://www.tha.org/i-am-a/hospital-advocates/action-center/address-and-directory/) occupies space here.

## Two street fronts

The [2013 Austin sublease report, page 61](https://www.austinofficelocator.com/wp-content/uploads/2013/07/Austin-Sublease-Report-3Q-2013.pdf#page=61) shows the northeast corner, pale panel joints, dark grouped windows, warm stone base and adjacent open garage. Eight office bays face Twelfth. On Lavaca seven bays lead to four under the taller southern end. The base steps along both sidewalks. The [property listing](https://www.cityfeet.com/cont/listing/1108-lavaca-st-austin-tx-78701/cs27934605) also describes garage parking and a terrace.

[Platinum Parking](https://platinumparking.com/facilities/granger-garage/) and [ParkMobile](https://parkmobile.io/parking/locations/tx/austin-parking/parking-lot/granger-garage) show the Twelfth entrance, concrete bands, payment board, booth and the office service bay immediately east. The signs are original approximations. The model simplifies the center island to leave the drive clear. No source photography is included.

| Approach | City driveway | Opening center in avenue metres (u, v) | Modeled width | Threshold above lake |
| --- | --- | --- | --- | --- |
| Twelfth, southbound | 602093 | −329.535, 121.70 | 6.17 m | 38.15 m |
| Lavaca, westbound | 727444 | −287.43, 160.31 | 6.13 m | 35.67 m |

The driveway edges constrain the two openings. [OpenStreetMap contributors, entrance 10223051819](https://www.openstreetmap.org/node/10223051819) also place an entrance near the Lavaca drive. The clearances, hidden side walls, doors, lighting, equipment finish, stall stripes and circulation behind the openings are estimates. The evidence does not establish a current indoor layout or underground connections.

## Elevation check

[USGS 2017 tile 3097433c1](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7) supplies the class 6 elevations. The dominant strips, 1150 and 1151, show a break 47.95 m east of the western end of the Twelfth frontage. The [building plan](../src/lavacaOfficePlan.ts) preserves both sides of the original outline along that split. Heights are metres above the game's lake datum.

- The office terrace is at 62.49 m. The upper roof steps diagonally to 71.04 m, with an edge at 72.26 m. The largest equipment enclosure reaches 75.94 m and narrow lips reach 76.80 m.
- The exposed garage ramps run in opposite directions across a central barrier 19.8 m behind the north wall. The two surfaces range from about 55.8 to 58.5 m. The north fascia repeats at roughly 2.72 m. The small southeast enclosure reaches 64.55 m. Collision uses flat sections to approximate the sloped top deck.

The [exterior mesh](../src/lavacaOffice.ts) was sampled at half-metre cell centers at least one metre inside the City outline, using the highest building return in each occupied cell. Across 13,583 paired samples the median absolute height difference was 0.04 m and the 90th percentile was 0.22 m. The 95th percentile was 1.07 m. Some cells straddle the diagonal setback. Low returns near outer walls differ by up to 18.91 m. This comparison measures fit to the historical scan. It cannot verify the current facades. [Geometry tests](../tests/lavaca-office.test.ts) check both detail levels, projected openings and roof stations.

## Corner check

Two views of the same northwest corner showed the west ledges ending 35 cm below the north ledges. Projecting strips stopped independently at their wall ends. The rendered fall now runs from zero at the north joint to 67 cm at the south return. The strips share the intersection of both offset lines. The inner shadow faces sit 15 cm behind the fascia, outside the playable interior lining. The 2017 roof returns place the grade change between about 15.5 and 25 m south of the northwest joint. Each ledge, recess and underside stays level outside that interval. The intermediate floors follow the same profile by inference. The exact corner construction remains an estimate.

For a check on the slope, project class 6 points onto the local axes of the office. Take the highest return within one metre of the west plane in each whole metre from 2 to 30 m south, avoiding the corner and the stair enclosure. Compare those 28 values to the modeled top edge at the centres of the intervals. The median absolute difference went from 12.6 cm for a uniform slope to 5.0 cm. The 90th percentile fell from 28.6 to 9.3 cm. The largest difference increased from 32 to 42 cm in a sparse interval at 15–16 m. The same historical flight informs both the fit and this check.

Run `node --import tsx --test tests/lavaca-office.test.ts` to sweep the upper and lower edges across four bearings at both detail settings. An independent review sampled 665,280 rays at ten bearings and checked 81,528 shell and interior pairs. Both sets passed. Compare the walking views numbered 57 south and Twelfth west with the close oblique views in [the camera script](../bench/earle.mjs).
