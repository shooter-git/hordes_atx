# Bus stops at Eighth and Seventh

The [City Capital Metro Bus Stops layer](https://maps.austintexas.gov/gis/rest/Shared/Transportation_1/MapServer/3) shows both stops active in the August 15, 2026 source. The inventory supplies the counts below. I checked the records by STOP_ID, requesting WGS84 points and checking them against the latitude and longitude fields. No new map extracts are bundled. Coordinates use the game’s [avenue axes](../src/avenuePlan.ts) in metres.

| Stop | Record | Point u,v | Shelters | Benches | Bins | Racks |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| [5937 at 104 Eighth](https://www.capmetro.org/ride/plan/schedmap/stopdetail/5937) | 1747 | −11.44, 560.60 | 1 | 1 | 0 | 0 |
| [6314 at 115 Seventh](https://www.capmetro.org/ride/plan/schedmap/stopdetail/6314) | 2001 | −142.46, 682.09 | 2 | 1 | 0 | 0 |

[OpenStreetMap 12421303000](https://www.openstreetmap.org/node/12421303000) previously guided an uncovered stop farther east on Eighth. [OpenStreetMap 10566581621](https://www.openstreetmap.org/node/10566581621) records a bin on Seventh roughly 50 metres east of the City point. The game now uses the agency inventory for both.

[City 2023 Impervious Cover](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) identifies Paved Road 1329703 and adjoining sidewalks. On Seventh the road’s southern edge sits near v680.60 at the stop, leaving about six metres to the building. The shelters occupy part of the widened pavement, leaving the through walk behind them. The Eighth sign is 1.18 metres north of the transit pin, clear of the road. The [fixture tests](../tests/furniture.test.ts) check counts and orientation, including corner clearances against the traffic, walking and building maps.

The [Austin shelter photo in Metro Magazine](https://www.metro-magazine.com/news/tolar-manufacturing-begins-capmetro-bus-shelter-installs) shows a shallow arched aluminum roof, blue fascia, metal screens, open boarding side and a bench with armrests. This system reference guides original geometry at both locations. I could not confirm the model or precise layout at either stop. The 3.2 m roofs are shortened to fit the local walks. Screen openings, finish colors, support spacing, seating position and the original bus icon are estimates. No source image or logo is included.

## Four-block audit

The review covers groups 0284, 0289, 0304 and 0310 from Colorado to Brazos, between Seventh and Ninth. The [pinned source extracts](../pipeline/sources.json) and [furniture importer](../pipeline/furniture.mjs) supply point observations. [City sign records](https://catalog.data.gov/dataset/roadway-sign-assets) and streetlight spacing use the [existing street checks](north-streets.md). These samples do not inventory every present-day fixture.

- Four of eight mapped bins fit. Two rejected points were too close to trunks, one conflicted with a sign and one overlapped the walking line. No separate bench, bicycle stand or pedestrian lamp point was found in the four-block sample.
- The initial street pass kept 40 of 60 candidate sign locations. Most omissions fell inside the display roadway. Road alignment and clearance need review before adding more poles. Lamp spacing remains estimated.
- The [2008 view of Brazos Place](https://commons.wikimedia.org/wiki/File:MexicoConsulateAustin.JPG) shows a mature tree in the corner planter. A retained City tree stands near [the mapped tree](https://www.openstreetmap.org/node/14400787593). A separate historical crown near the service lane south of Eighth remains uncertain.

Map data © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).
