# West Seventh to Ninth, Nueces to Guadalupe

West Seventh separates into two eastbound carriageways beside San Antonio. Traffic from north of Seventh turns left onto the higher road. Traffic from Nueces reaches the lower junction. The two lanes converge toward Guadalupe. The two San Antonio approaches do not form a through street across the bank.

## Street observations

| Segment | Survey evidence | In-game treatment |
| --- | --- | --- |
| Nueces, 51 and 147 | [North of Eighth](https://www.openstreetmap.org/way/327172653) and [south of Eighth](https://www.openstreetmap.org/way/327172652), City sidewalk 703982 and paved approach 602750 | Four nominal lanes north of Eighth and two south. The local bikeway inventory uses shared lanes. The parking opening on 147 is estimated around [service way 1317135863](https://www.openstreetmap.org/way/1317135863). |
| San Antonio, 41 and 352 | [Two-way section](https://www.openstreetmap.org/way/27401243), [one-way bend](https://www.openstreetmap.org/way/27401241) and City parking 541508 | Preserve the inset at the southeast corner of the block. The west curb breaks for the parking apron between Eighth and Seventh, with a short throat at the driveway opposite. |
| West Eighth, 238 and 647 | [Through street](https://www.openstreetmap.org/way/41287628), City paved drives 595270, 736365 and 689124 | Two-way, with different curb spacings east and west. Sidewalks 518140, 564915, 666201 and 682019 follow the block perimeter. |
| West Seventh, 353 | [Lower approaches](https://www.openstreetmap.org/way/27401253), City sidewalk 497337 | Keep the narrower section beside the bank. The southern leg of San Antonio ends at the low pavement before the hillside. |
| West Seventh, 1213 and 1214 | [Southern arm](https://www.openstreetmap.org/way/27401240), [northern arm](https://www.openstreetmap.org/way/149706995), City sidewalk 727581 | The eastbound lanes share one longitudinal paint line after the island. The taper and lane division are estimates. |

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The [City of Austin 2023 impervious cover study](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) provides the paved outlines. The street and tree inventories follow the [existing sources](north-streets.md). See [project credits](../CREDITS.md) for attribution.

## How the surfaces meet

The display uses nine profiles in `westRoads.json`. Original road polylines remain in the source map. For the three bending sections the renderer projects the surveyed edges onto the chord joining the original endpoints. This keeps the signal keys and avoids drawing a second full roadway through the bank. The 222 rows include interpolated junction returns. Each row gives a station and two edges in the local avenue frame, in metres. On a north–south street the row gives south, west and east coordinates. On a numbered street it gives east, north and south coordinates.

At east coordinate −488 m the upper surface spans roughly 660.50 to 665.41 m south and the lower surface spans 674.45 to 680.61 m. At −422.5 m only 0.79 m remains between the paved edges. Beyond the mapped tip the asphalt is contiguous. The model limits the nominal width of the traffic markings where a tight curve leaves less pavement than on the through section.

The four groups of adjacent ground panels in `westPaving.json` are clipped to the road meshes, curb bands and registered walls. They include the lower parking field 537843, service strips 646266 and 641953, parking apron 541508, [alley 608097](https://www.openstreetmap.org/way/37782972) and the [service alignment south of Eighth](https://www.openstreetmap.org/way/328078201). Heights follow the local game terrain. The 15 opening ranges include the long apron, the estimated parking throat and the alley connection. Individual stalls and occupancy remain unverified.

## Street furniture and limits

Eleven crossing groups use the positions of OSM crossings 6409939514, 6432109947, 8361766756, 8361766759, 11698556383–85, 12250748998, 6300307201, 11182027856 and 11182027859. Exact stripes, bar widths and lighting spacing remain estimates. The 45 poles avoid mapped openings and use the curb line near lamp observations 13036454284, 13036454287 and 13036454288 as guides. Eight City sign records move toward the nearest usable return, retaining their panels and bearings. The [existing transit furniture](middle-streets.md) stays on Guadalupe.

Sixteen tree positions move to clear pavement and walls. Four repeated or near-coincident centers are omitted along with three positions inside building 571037 where the historical flight returned buildings without corresponding high vegetation. The inferred planting locations and present canopy need a dated view. The [previous county profiles](county-streets.md) supply Ninth, and the two Guadalupe sections retain their existing fits.

Run `node --import tsx --test tests/west-roads.test.ts tests/side-streets.test.ts tests/upper-streets.test.ts tests/north-streets.test.ts` to check the island, lane directions, drive openings, lights, trees, blade positions, road projections and polygon winding. The geometric checks do not establish present-day striping or plant health.
