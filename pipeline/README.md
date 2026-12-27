# Offline map build

The tracked `public/data/world.json` is ready to use. The game reads it locally. Rebuild only when refreshing data, comparing the source overlay or changing the geometry pipeline.

From the repository root, use Python 3.11 and Node 22. Allow at least 1.5 GB of free space for dependencies and the untracked cache. The DEM download alone is about 462 MB.

```sh
python3 -m venv pipeline/.venv
. pipeline/.venv/bin/activate
python -m pip install -r pipeline/requirements.txt
python pipeline/fetch.py
python pipeline/build.py
python pipeline/gardens.py
python pipeline/university.py
python pipeline/halls.py
python pipeline/campus_scan.py --check
python pipeline/campus_scan.py --county --check
python pipeline/court_scan.py --check
python pipeline/signals.py
python pipeline/frontage.py
python pipeline/lakeside.py
python pipeline/levels.py
python pipeline/exteriors.py
python pipeline/clearance.py
python pipeline/square.py --check
python pipeline/skyline.py
python pipeline/cover.py
python pipeline/light.py
python pipeline/probes.py
python tests/check_overlay.py
python pipeline/inventory.py
python pipeline/height_review.py --check
npm ci --prefix pipeline
npm --prefix pipeline run build
node pipeline/tiles.mjs --skyline
```

The Capitol check uses a 70 MB LAZ file. It checks the SHA-256 digest of 3097433c1, projects the survey into game coordinates and reproduces the [radial bands](../docs/court-survey.json) after excluding withheld and noise points. All classes of usable returns count here because the open floor and elevated walk are different surfaces. The [site notes](../docs/avenue.md#capitol-extension-and-the-north-garden) give the radii and elevations.

The campus check uses an additional 83 MB LAZ file. Run it from the repository root after installing the Node dependencies. The script verifies the source digest and uses Laspy and Lazrs to decode the 2017 TX Central B1 USGS survey with NAD83(2011) / UTM zone 14N horizontal coordinates and NAVD88 elevations in metres. The regional projection uses the same geographic coordinates as the game. The reference lake elevation is 130.420395 m. Run without `--check` to regenerate [campus-survey.csv](../docs/campus-survey.csv).

Each 50 cm cell uses the highest non-withheld class 6 return and the highest projected game triangle at the center, excluding the inner courts and the first metre near walls. Signed roof gaps are game minus observed elevation. The paired percentage covers modeled cells in the inset with survey data. Class 2 ground within 0.9 to 4 m of the outline is compared separately with bilinear game terrain. Ground percentiles are metres above the lake. Half-metre sampling, classification, surface slope, datum registration and later construction limit this assessment. The [building notes](../docs/halls.md) identify the five adjusted records.

The height comparison checks the [cached OSM and City pairs](../docs/heights.csv). Run `python pipeline/height_review.py` without the check flag to regenerate the CSV after refreshing a source.

Fetch reads the public services in [sources.json](sources.json). City and OSM endpoints are live. The extraction date, ID digests, OSM way versions, DEM digest and output digest identify the snapshot. A future download may differ. Keep the checked-in map until a replacement passes independent review. To refresh, move the existing `raw/` cache aside before fetching. Raw downloads and offline core exports stay out of Git. Runtime skyline GLBs are tracked with LFS.

GDAL via rasterio resamples the USGS terrain. Shapely projects and simplifies exterior rings. The runtime grid uses a local tangent approximation around the Capitol. See [the contract](../docs/contracts/world.md) for axes and units. The map uses published City height fields and an elevation raster instead of a separate point-cloud pass. Six newer OSM ways are extracted from the small API response. The maps do not require PDAL or a state-wide PBF.

`tiles.mjs` groups by first footprint vertex in 240 m cells. It emits a manifest in `raw/tiles/` with triangle counts, SHA-256 hashes and compressed GLBs. Levels keep all buildings, those at least 20 m, and those at least 70 m respectively, retaining landmarks at each level. Each generated file is decoded before indexing. This is an offline massing export. The browser builds its own procedural facade meshes and landmarks in matching cells, so the GLBs are not additional runtime downloads.

The separate `--skyline` pass uses the rings in `raw/skyline.json` that intersect the terrain outside the playable boundary. It builds 62 cells of 720 m, with 120 Meshopt GLBs under `public/skyline`. The first level keeps every structure. The second retains heights of at least 10 m. A cell with no qualifying structures needs no second file. The manifest records the world hash and checksums. The exporter decodes the meshes to check roof corners. See [the outlying building register](../docs/skyline.csv) and [the runtime decoder test](../tests/skyline-geometry.test.ts). `cover.py` combines streets, tree locations, parks and exterior aprons into a terrain mask.

The City of Austin Watershed Protection Department, Austin Technology Services GIS, Parks and Recreation and Transportation and Public Works supplied map features under the [City open data terms](https://datahub.austintexas.gov/stories/s/ranj-cccq). Elevation comes from USGS 3DEP. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The combined geographic database is provided under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Game code is separate.

## Junctions

Run `python pipeline/signals.py --check` to compare the pinned traffic inventory and the exported street geometry to the runtime table. The script requests public signal IDs, junction names, status, type and position. It does not use live control data. A changed download stops the bake before the local table is replaced. The resulting rows are [east, south, source ID, metres from inventory point]. The City marks the location as approximate. Only active traffic signals within five metres of a shared cross-street node are eligible. The in-game positions of individual poles, stop lines and crossing paint are illustrations.

## Street paint

Run `python pipeline/street_sources.py` to fetch the City's markings and parking inventories and the OpenStreetMap streets, then `python pipeline/street_paint.py` to match them to the streets of `world.json` and write `src/data/streetPaint.json`. `--check` compares without writing. [How it is used](../docs/street-paint.md).

`python pipeline/street_widths.py` then measures the streets against the City's 2025 paving and writes `src/data/streetWidths.json`, with the outlines of the medians. It needs the paint table, for the number of lanes. [What it changes](../docs/street-widths.md).

`node bench/paving-map.mjs` and `python pipeline/ground_cover.py` lay the lots, drives and walks the game had left bare. [How](../docs/ground-cover.md).

`python pipeline/street_photos.py` finds which block fronts open street photographs show, and whether they are out of date. `python pipeline/street_pairs.py` sets them beside the game. Both need a Mapillary token and make nothing the game uses. [Rules](../docs/real-austin.md#seen-from-the-street).

The [north Capitol study](../docs/avenue.md#capitol-extension-and-the-north-garden) uses the same pinned north extract. The terrain build levels the pedestrian rim independently of the sunken court floor. The gardens build exports the court center, glass bounds and versions. It preserves original public path points alongside the adjusted paving. Run the two builds in the order shown above.

Run `python pipeline/square.py` without the check flag to regenerate the [Capitol Square data](../src/data/square.json). It needs the north OSM extract, 3097433c1.laz, world, garden and clearance exports. The script separates mapped trees from peaks of a smoothed one-metre height grid. The [site notes](../docs/avenue.md#capitol-square-and-the-great-walk) describe the method and source IDs. Retain raw observations locally.

The county study reuses the roof sampling tool with `--county` and the local Capitol LAZ file. Omit `--check` to regenerate [the comparison](../docs/county-survey.csv). The mesh includes the separate playable landing. Both the campus and county modes compare elevations in the common lake datum. The City maximum above a low base is a different quantity from roof elevation at an arbitrary point on a slope.

## Optional full flight and fitted roof checks

The citywide comparison uses eleven USGS TX Central B1 point clouds, about 933 MB total. Nine are additional to the two local studies. Fetch these separately to keep the ordinary map build small. From the repository root with the pinned Python and Node dependencies installed, run

```sh
python pipeline/fetch.py --survey
python pipeline/setbacks.py --check
python pipeline/city_scan.py --check
```

Omit the check flag on those two generators to refresh the geometry file and the [comparison table](../docs/flight.csv) in that order. The survey verifies byte counts, checksums and datums before taking per-cell maxima across seams. It uses the game mesh exporter for the fifteen fitted blocks. [Field definitions and coverage](../docs/setbacks.md) include exclusions and incomplete areas. After changing the plates, run both lighting and probe bakes again. The aerial flight remains outside Git and the browser bundle.

To reproduce the [Congress profiles](../docs/frontages.md), run `python pipeline/congress_scan.py --check` with the pinned survey files available. Omit the flag to regenerate `docs/congress-roofs.csv`. The profile pass uses `node --import tsx pipeline/campus-roofs.mjs --congress` to sample the rendered buildings.

### Waterfront surfaces

After fetching the pinned City files and OSM extracts and building the world, run the following from the repository root in the map environment. The scripts read the ignored raw files. The pavement mask, lightmaps and skyline textures use Git LFS. `pavement.py` also needs Pillow. It leaves the pixels beside the freeway as `east_avenue.py paint` made them.

```sh
python3 pipeline/pavement.py
python3 pipeline/stalls.py
python3 pipeline/landings.py
python3 pipeline/setbacks.py
python3 pipeline/light.py
python3 pipeline/probes.py
python3 pipeline/inventory.py
python3 pipeline/city_scan.py --check
```

The [waterfront worksheet](../docs/waterfront.md) distinguishes mapped boundaries from estimated details. The ground survey queries pin object sets. Later changes within an existing object can still change the bake. Review the output diff when refreshing the City data.

## South Mall and 21st Street

With the pinned north extract, world file, Python requirements and all eleven survey tiles available, run these commands from the repository root.

```sh
python3 pipeline/gardens.py
python3 pipeline/inventory.py
python3 pipeline/city_scan.py --check
python3 pipeline/light.py
python3 pipeline/probes.py
node --import tsx --test tests/littlefield.test.ts
```

The garden exporter calls the basin cutter and joins adjacent path strips with a 1 mm precision grid. Its triangulation follows the 10 m terrain lattice. Run the scan without the check flag only when intentionally regenerating the table. The building projection includes custom church geometry as well as the nineteen stepped lots. [Source and validation notes](../docs/littlefield.md).

## State Capitol

With the pinned 2017 data present, the Capitol comparison reads tile 3097433c1. The wider comparison also includes the six extension houses. Run these from the repository root.

```sh
node --import tsx pipeline/campus-roofs.mjs --capitol > /tmp/atx-capitol-roof.json
python3 pipeline/campus_scan.py --capitol --check
python3 pipeline/city_scan.py --check
node --import tsx --test tests/capitol.test.ts tests/geometry.test.ts tests/extension.test.ts
```

Omit the check flag when regenerating the CSVs. The [Capitol notes](../docs/capitol.md) explain the upper-surface metric and why the two ground masks differ.

## East 21st and Speedway

Run `python3 pipeline/plaza.py --check` to verify the 16 source triangles around the light well. The surface uses the same campus axes as the library wall. The [library block](../docs/library.md) remains one City record. Recheck both roof plates with `python3 pipeline/city_scan.py --check` and the plaza with `node --import tsx --test tests/library.test.ts`. Rebuild lighting and skyline probes after changes to the profiles.

## Guadalupe Street

With the pinned USGS tiles available, run these from the project root. The park generator uses tile 3097433c1. The roof checks compare separate county and city masks as described in the [survey](../docs/guadalupe.md).

```sh
python3 pipeline/wooldridge.py --check
python3 pipeline/campus_scan.py --county --check
python3 pipeline/setbacks.py --check
python3 pipeline/city_scan.py --check
```

## Seventh Street and Congress

The [site study](../docs/seventh.md) covers City 697547, 633923 and the elevated garden on 651841. The two western sites use the standard half-metre comparison in `python3 pipeline/city_scan.py --check`. Use `python3 pipeline/congress_scan.py --check` for the six theatre and restaurant strips. Both read the original survey tiles. The 2017 returns cannot establish the height of the newer tower. The ground and reflection bakes invoke `pipeline/avenue-plates.mjs` via Node with tsx for the roof sections and tree offsets. Rebuild with `python3 pipeline/light.py` and `python3 pipeline/probes.py`.

## Eighth Street

After preparing the world, survey tiles and the extracts referenced in the [street study](../docs/north-streets.md), run the following from the project root. These commands rebuild the two joined outlines, street geometry, furniture filters, survey tables, lighting and reflections. The other three models read their City rings directly.

```sh
python3 pipeline/eighth.py
python3 pipeline/transit.py --check
python3 pipeline/avenue_grade.py
python3 pipeline/service_lanes.py
node --import tsx pipeline/furniture.mjs
node --import tsx pipeline/bike_racks.mjs
python3 pipeline/inventory.py
python3 pipeline/city_scan.py
python3 pipeline/block_scan.py
python3 pipeline/light.py
python3 pipeline/probes.py
npm run build
node bench/eighth.mjs .cache/eighth
```

See the [four-block study](../docs/eighth.md) for the reference dates, disputed addresses and comparison limits.

## Sixth to Seventh

Use the Eighth Street inputs and the same npm setup. The two new massing modules use the half-metre survey and the municipal ring in world.json. They are hand-authored. The Colorado hotel postdates the survey. For the [street comparison](../docs/historic-streets.md), regenerate in order.

```sh
python3 pipeline/avenue_grade.py
python3 pipeline/service_lanes.py
node --import tsx pipeline/furniture.mjs
python3 pipeline/inventory.py
python3 pipeline/city_scan.py
python3 pipeline/block_scan.py
python3 pipeline/light.py
python3 pipeline/probes.py
npm run build
node bench/historic.mjs .cache/historic
```

## Fifth to Sixth

Follow the regeneration order above. The two blocks share four hand-authored plate sets with the ground visibility and lighting passes. The [pavement profiles](../src/pavedEdges.ts) use the 2023 Paved Road polygon. The service slab fits the recessed east ground walls. See the [street study](../docs/fifth-streets.md) for sources and known differences. To reproduce the 30 camera pairs for both presets after building, run `ATX_BUILD_DIR=dist node bench/fifth.mjs .cache/fifth`.

## Fourth to Fifth

Use the regeneration order above. The [street study](../docs/fourth-streets.md) identifies the five new road sections and [surface comparison](../docs/flight.csv). Split the single combined Frost record with the same plates in the city and lighting passes. The two post-flight Colorado towers are excluded from the historical comparison. The bicycle station is a dated observation. Recheck the operator feed before revising dock count or alignment. Run `ATX_BUILD_DIR=dist node bench/fourth.mjs` after a production build for both day and night on Low and Medium.

## Third to Fourth

Regenerate the section table with `python3 pipeline/setbacks.py` before running the roof comparison. Record 570352 now uses dedicated geometry. Follow the Sixth Street regeneration order above for the [street grades, service alleys, furniture, inventory and lighting](../docs/third-streets.md). The [pavement strips](../src/data/thirdPaving.json) are simplified in the avenue frame from the listed City features. The street construction phase is an estimate. Recheck the bulletin before changing it. Run `ATX_BUILD_DIR=dist node bench/third.mjs` after building to capture the 36 fixed viewpoints.

## Second to Third

Run the Third Street sequence above. Record 655110 now uses a dedicated set of plates. The [street study](../docs/second-streets.md) lists the height samples, plan references and remaining installation checks. The curb and divider points in `src/data/secondStreet.json` use the avenue frame in metres. Track and centerline samples store south first, other points east first. The Congress lamp table uses the original segment start coordinate as key and the banner layer object ID as the third column. Zero denotes an estimate. The test for the 54 northern lamps checks road clearance and distinct record IDs. Use `ATX_BUILD_DIR=dist node bench/second.mjs .cache/second` for both presets.

## From Second to César Chávez

Follow the [street study](../docs/first-streets.md). Generate the world before fitting trees. Run `python3 pipeline/tree_heights.py` with the same dependencies and pinned lidar files as `city_scan.py`. The output packs decimetres as 100 times the height plus the radius, with zero for unmatched trees. Rebuild it whenever the ordered City tree inventory changes. The tree coordinates stay in the world register.

Use the Second Street sequence above, with the new tree file in place before the light bake. The residence at 653992 now has dedicated geometry. The hotel and terrace share one projection for roof comparisons. Pavilion 589044 stays in the inventory as a sparse historical observation. The survey-derived vertices and plan stations in `gatewayPaving.json`, `firstStreet.json` and `gatewayTrees.json` are authored inputs in avenue metres. The cleared approaches, planted beds and curb changes use these inputs.

After a production build, run `ATX_BUILD_DIR=dist node bench/first.mjs` for the 40 paired day and night cameras.

## Lavaca and San Jacinto through Fifth

The map builder restores two pinned OSM rings from the shared extract using [brazos_pair.py](brazos_pair.py). Keep the source polygons intact for the overlay. The game plates separate the surviving public house from the kitchen. Run the usual street, clearance, lighting and city survey sequence before comparing [the new blocks](../docs/side-streets.md). With project dependencies installed, the horizontal cross sections can also be regenerated independently.

```sh
python3 pipeline/frontages.py
python3 pipeline/frontages.py --check
python3 -m unittest discover -s pipeline
node bench/sides.mjs
node bench/signals.mjs
```

The browser scripts use a local production build by default. The first looks along each of the 26 shared streets from both directions and adds 28 exterior views. The second reloads a local snapshot for each lighting state and checks that the two signal phases render identically after power loss.

## Uptown roofs, trees and paths

After `python pipeline/fetch.py --survey`, run `python pipeline/uptown.py --grid raw/uptown.npz --existing trees.json` to rebuild `src/data/uptown.json` and `src/data/uptownTrees.json`. The first run bins the flight and saves it at the `--grid` path; later runs read it back. `--existing` takes a JSON list of `[x, z]` tree sites that the game already plants outside the City inventory, so none is doubled. `python pipeline/uptown_walks.py extract.json` rebuilds `src/data/uptownWalks.json` from an Overpass JSON extract of highway ways and their nodes; the script names the bounding box. [The study](../docs/uptown.md) separates what is measured from what is inferred.

## Blocks along Interstate 35

`python pipeline/east_avenue.py STEP` writes the five `src/data/eastAvenue*.json` files. `roofs --grid FILE --skyline raw/skyline.json` fits roofs, `trees --grid FILE` finds crowns, `ground --grid FILE` measures the 2.5 m ground correction, `lots --cover FILE` packs the City impervious cover and `site --cover FILE --osm FILE --grid FILE` finds retaining walls and places fences, courts, billboards, lamps and signs. The grid is the binned flight that `uptown.py` describes, over x 60 to 1,790 and z -1,700 to 3,380. The cover is a GeoJSON feature list from the City layer named in [the study](../docs/east-avenue.md); the OSM file is an Overpass extract with geometry. Run `roofs` first. Run `ground`, `site`, `trees` and `lots` again after `src/data/freeway.json` changes, since all four stop at the roadway. `paint --cover FILE` repaints the freeway's banks in `public/surfaces/pavement.webp` and `cover.png`; run it after `pavement.py` or `cover.py`. Then run `node pipeline/tiles.mjs --skyline`, which leaves these buildings out of the distant meshes.

## Interstate 35

The freeway keeps its own surveyed surfaces beside the terrain grid. [The study](../docs/interstate-35.md) lists its sources and the rebuild steps: plan, surfaces, routes, error check and clearances, in that order.

## Union Pacific line

`python pipeline/union_scan.py --raw raw` bins the ground of the 2017 flight along the railway into `raw/union/ground.f32`; `node --import tsx pipeline/union-ground.mjs` writes the bank into `src/data/unionBank.json`. Run the second again after any change to `src/unionPlan.ts`, then the map below. [The study](../docs/union-pacific.md) names the sources.

## Upper Congress Avenue

`python pipeline/upper_congress.py` writes `src/data/upperCongress.json`: the kerbs from Sixth to Eleventh, the parking bays with their brick corners, and the green marks over the crossings. It reads the City's impervious cover and markings inventory under `raw/real-austin`. `--check` compares without writing. [The study](../docs/congress-lanes.md) lists the sources.

## What is underfoot

`node bench/paving-map.mjs .cache/kinds --kinds`, then `npx tsx pipeline/footing.ts`, writes `public/data/ground.bin`: hard, grass, brush or gravel for every metre of the city, for the sound of a step. Run it after anything that lays paving, or changes `public/surfaces/pavement.webp` or `zilker.bin`. [How it is used](../docs/sound.md#underfoot).

## Zilker Park

The ground west of Lamar is a sheet of its own, `public/data/zilker.bin`. [The study](../docs/zilker.md#rebuild) lists its sources and the rebuild steps: fetch, scan, build, error check and skyline tiles, in that order.

## Roofs

`python pipeline/roof_colours.py --raw raw/real-austin/roofs` reads a colour for every roof from the City's aerial into `src/data/roofColours.json`; `python pipeline/courts.py --grid grid.npz` finds the courtyards in the binned 2017 flight and writes `src/data/courts.json`. See [the roofs](../docs/roofs.md).
