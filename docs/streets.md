# Street details

The street-facing side of a building is estimated from a perpendicular ray cast from the middle of each wall. The offline step in `pipeline/frontage.py` uses the exported City of Austin street network and building polygons. A candidate must have an unobstructed path to a street at least 7 m wide. Its estimated curb must be 0.67–22 m away. The output `src/data/frontage.json` associates building IDs with pairs of edge index and estimated curb distance. Rebuild it after changing the map or reordering polygon vertices.

| Visual family | Street treatment |
| --- | --- |
| High-rise | Dark metal piers, cool glass, cantilevered entrance canopies and silver stays |
| Low-rise retail | Bronze or pale stone trim, transom glazing, contrasting canvas valances and projecting signs |
| Service frontage | Ribbed steel shutter, dark kick plate and exposed header |
| Sidewalk | Timber benches with steel supports, cast planters, shrubs and litter bins |

Accent colors are oxblood, forest green, navy, ochre, walnut and deep teal. Geometry varies with a stable hash of each building and wall. All signs are unbranded. These stylized materials and furnishings are procedural approximations. The facade worksheet in [buildings.csv](buildings.csv) describes the underlying building shells. The ground floor overlay uses its own colors.

The added detail shares one existing near-cell mesh. Hero buildings keep their dedicated designs. The street treatment does not identify current tenants, real doors or surveyed sidewalk clearances. Street furniture is cosmetic and has no collision. Building access follows the game's entrance markers.

## Lake crossings

Bridge centerlines follow City street and trail records. The [Congress Avenue bridge](https://historicbridges.org/bridges/browser/?bridgebrowser=texas/congressbridge/) has eight arch spans inset under the newer deck. The [Lamar bridge](https://historicbridges.org/bridges/browser/?bridgebrowser=texas/lamar/) has six open spans. South First uses beams and paired piers. The Pfluger path follows its curved alignment. The [south bank boardwalk](https://www.austintexas.gov/parks/locations/ann-and-roy-butler-hike-and-bike-trail-and-boardwalk-lady-bird-lake) uses precast deck seams and steel railings. These are visual approximations. Pier spacing, approach elevations, sidewalk profiles, lighting, lookout areas and handrail details remain unaudited.

The rail crossing follows [OpenStreetMap way 170833594](https://www.openstreetmap.org/way/170833594), © OpenStreetMap contributors under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). It is scenery only. Its painted girders use abstract color panels. The secondary trees along the lake are deterministic synthetic vegetation on dry terrain clear of roads and buildings. `pipeline/lakeside.py` refreshes both layers.

## Mapped floors and East Sixth

The [floor crosswalk](levels.csv) links 106 non-landmark extrusions to closed OpenStreetMap ways. It records each matching way ID, version, map extract, footprint overlap and modeled height. All records are © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Sources are limited to the five small map extracts in [the manifest](../pipeline/sources.json). The compiler retains numeric above-ground floor counts when the overlapping area divided by the combined area reaches 70% and the implied floor height is plausible. This filter is deliberately conservative. Floor counts apply to window rows only. Geometry and collision heights still use the sources in [the building register](../ACCURACY.md). The crosswalk supersedes procedural row estimates in [the worksheet](buildings.csv).

The model includes the [58-floor mixed-use development at 321 West Sixth](https://austin.towers.net/atx-tower-topped-out-a-while-back-whats-atx-tower-were-glad-you-asked/). Twenty low and mid-rise buildings on East Sixth receive an additional historic-district treatment. Arched reveals, dark transoms, projecting signboards and narrow piers reflect [500 and 600 block photographs](viewpoints.md). The [design submission for 505–513 East Sixth](https://services.austintexas.gov/edims/document.cfm?id=470993) informs the olive, buff and muted rose palette along that block. This is a visual reference, not evidence of completed work or current tenants.

## Architectural studies

The [fixed views](viewpoints.md) informed the proportions of the civic entrances, upper stories on Sixth and downtown silhouettes. All geometry is built from local dimensions in metres. The studies use the following sources for distinctive features.

| View | Modeled detail | Limit |
| --- | --- | --- |
| South Mall looking north | The [UT Tower](https://news.utexas.edu/2025/12/19/tower-by-the-numbers/) has a slim shaft, recessed upper windows, four clock faces, a stepped belfry and tiled roofs over the entrance arcade. | The tower is shown unobscured during the [restoration period](https://tower.utexas.edu/restoration/). The clock faces are static. |
| Congress looking north | [Capitol Complex](https://ftp.txdot.gov/pub/txdot-info/library/pubs/travel/capitol-complex.pdf) cues include warm granite, a recessed entrance, layered cornices, clerestory and small bronze finial. | The figures, path edging, globe lamps, lawn monuments and seating are decorative interpretations. |
| Capitol Mall looking west | The [Bullock museum](https://www.tspb.texas.gov/prop/tshm/tshm-history/index.html) has an arched rotunda, metal dome and faceted five-point star. | Window divisions and the position of the star are estimates. |
| Pfluger Bridge looking east | The [Block 185 design](https://www.trammellcrow.com/projects/601-west-2nd-street) inspired curved west glazing and setbacks on the lake side. | The tapered shell uses 34 strips with a silver edge. These strips describe the silhouette and do not measure floor count. |

On East Sixth the facade pass aligns the raised cornices to the roof height of each footprint. Narrow upper sashes, lintels and projecting sills repeat along each bay. The 600 block alternates warm masonry with blue painted sections. Color boundaries and window counts are approximate. No reference photograph is embedded in a mesh or texture.
