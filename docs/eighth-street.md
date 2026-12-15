# Seventh and Eighth at Congress

The review covers the four blocks between Colorado and Brazos. The existing City junctions, 16 m cross-street widths, sidewalk lines and 20 m Congress profile remain in place. Lane spacing, paint lengths, post spacing and banner artwork are estimates.

## Direction and paint

The pinned OpenStreetMap extract records four eastbound lanes on [West Seventh](https://www.openstreetmap.org/way/201680484/history/14) and [East Seventh](https://www.openstreetmap.org/way/15404286/history/24). The four lanes use 3.12 m spacing. [East Eighth](https://www.openstreetmap.org/way/37749560/history/13) carries three westbound lanes at 3.10 m spacing. The [final approach to Congress](https://www.openstreetmap.org/way/436612059/history/4) has a shared left and through lane, a through lane, and a right turn lane. [West Eighth](https://www.openstreetmap.org/way/15377309/history/15) continues west with two lanes at 3.35 m spacing. The [Colorado approach](https://www.openstreetmap.org/way/1036558672/history/2) allows left turns and through movement in the left lane. These are visual markings. The local street graph and vehicle controls are unchanged.

The [Congress lane references](congress-lanes.md) cover the protected bike lanes down to Seventh. This pass continues the posts and green lamp treatment to that junction. The decorative poles occupy the existing streetlight stations. Actual banner design and the condition of individual posts remain uncertain.

## Service lanes

The generator verifies the hashes of both extracts in `pipeline/sources.json` and pins the individual way versions. It joins the [Ninth Street end](https://www.openstreetmap.org/way/818448574/history/2) to the [covered passage](https://www.openstreetmap.org/way/818448575/history/1) and [northern alley](https://www.openstreetmap.org/way/37783070/history/7). The [southern alley](https://www.openstreetmap.org/way/37783068/history/15) runs to Seventh. The [eastern alley](https://www.openstreetmap.org/way/818449052/history/3) is clipped at Seventh.

The nominal 5.32 m paving width follows the adjacent northern sections and narrows at the City walls. The passage fills a 5.5 m opening in the 816 Congress footprint. New slabs are split on a 2 m grid. At junctions the paving tapers below the asphalt and extends 20 cm under the road edge. These details are modeled estimates. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

With pinned inputs and the city model in place, run `python pipeline/service_lanes.py` to regenerate the geometry and `node --import tsx --test tests/north-streets.test.ts` to verify paint, post and slab placement. Run `node bench/eighth.mjs` against a local production build for fixed daytime and nighttime comparisons.
