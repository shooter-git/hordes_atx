# Seventh and Eighth at Congress

The review covers the four blocks between Colorado and Brazos. The City junctions, nominal cross-street widths and 20 m Congress profile remain in place. Lane spacing, paint lengths, post spacing and banner artwork are estimates.

## Direction and paint

The pinned OpenStreetMap extract records four eastbound lanes on [West Seventh](https://www.openstreetmap.org/way/201680484/history/14) and [East Seventh](https://www.openstreetmap.org/way/15404286/history/24). The four lanes use 3.12 m spacing. [East Eighth](https://www.openstreetmap.org/way/37749560/history/13) carries three westbound lanes at 3.10 m spacing. The [final approach to Congress](https://www.openstreetmap.org/way/436612059/history/4) has a shared left and through lane, a through lane, and a right turn lane. [West Eighth](https://www.openstreetmap.org/way/15377309/history/15) continues west with two lanes at 3.35 m spacing. The [Colorado approach](https://www.openstreetmap.org/way/1036558672/history/2) allows left turns and through movement in the left lane. These are visual markings. The local street graph and vehicle controls are unchanged.

The [Congress lane references](congress-lanes.md) cover the protected bike lanes down to Seventh. This pass continues the posts and green lamp treatment to that junction. The decorative poles occupy the existing streetlight stations. Actual banner design and the condition of individual posts remain uncertain.

## Service lanes

The generator verifies the hashes of both extracts in `pipeline/sources.json` and pins the individual way versions. It joins the [Ninth Street end](https://www.openstreetmap.org/way/818448574/history/2) to the [covered passage](https://www.openstreetmap.org/way/818448575/history/1) and [northern alley](https://www.openstreetmap.org/way/37783070/history/7). The [southern alley](https://www.openstreetmap.org/way/37783068/history/15) runs to Seventh. The [eastern alley](https://www.openstreetmap.org/way/818449052/history/3) is clipped at Seventh.

The nominal 5.32 m paving width follows the adjacent northern sections and narrows at the City walls. The passage fills a 5.5 m opening in the 816 Congress footprint. New slabs are split on a 2 m grid. At junctions the paving tapers below the asphalt and extends 20 cm under the road edge. These details are modeled estimates. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

With pinned inputs and the city model in place, run `python pipeline/service_lanes.py` to regenerate the geometry and `node --import tsx --test tests/north-streets.test.ts` to verify paint, post and slab placement. Run `node bench/eighth.mjs` against a local production build for fixed daytime and nighttime comparisons.

## West Seventh boarding area

[City of Austin 2023 Impervious Cover](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) feature 1329703 gives both edges of the roadway. Feature 735899 defines the pavement at the stop. The display profile interpolates eleven sections between Colorado and Congress. At avenue coordinate u = −142 m the road spans v = 665.10 to 680.60 m. The south sidewalk extends to approximately 686.8 m. The pavement widens into a loading strip east of the stop. The model returns to the original City road at both junctions, retaining the simulation graph and its nominal 16 m width.

The [City bus stop inventory](https://maps.austintexas.gov/gis/rest/Shared/Transportation_1/MapServer/3) lists two shelters and one bench at [CapMetro 6314](https://www.capmetro.org/ride/plan/schedmap/stopdetail/6314). The design leaves the walk centered on v = 685.2 m open behind the canopies. An estimated lamp position shifted eight metres east to clear the stop. Post spacing, curb reveals, lane centers, the transition to each intersection and the shelter arrangement are modeled estimates. The road survey predates the stop inventory and does not establish current field conditions.
