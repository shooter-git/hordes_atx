# Hordes ATX

**[Play in your browser](https://shooter-git.github.io/hordes_atx/)** · [Controls](#play) · [Map accuracy](ACCURACY.md) · [Credits](CREDITS.md)

A local, single-player first-person survival game covering 21 Austin districts. Start on Congress Avenue, track infected on the district map, clear the streets and interiors, and hold the whole city at zero for 24 continuous game hours. Any new arrival resets the counter.

**This is a playable development build.** [Progress](PROGRESS.md), [map accuracy](ACCURACY.md) and [remaining defects](POLISH.md) describe the measured results and open release gates. Much of the city uses estimated facades. This build has no multiplayer, telemetry, external asset host or cloud saves.

Follow Congress south across the lake to the pizza storefronts near Elizabeth, then uphill to Monroe. North of the Capitol, follow the campus walk from Littlefield Fountain toward the Tower. The [site and elevation notes](docs/avenue.md) describe which features have measurements and which use estimates.

On West 10th and 11th, compare the lower courthouse wings with the twin green roofs to the west. The [county elevation study](docs/avenue.md#county-block) explains the height difference across the block.

From 11th Street, follow the checkerboard Great Walk uphill between the four monument groups. On the north Capitol grounds, look down through the railing at the intermediate gallery and the star in the lower courtyard. Follow the garden paths around the opening toward the Bullock Museum.

Walk north beneath the covered wing of Welch Hall to reach the open courtyard. The [campus route and building notes](docs/halls.md) explain the changes in elevation around the Main Building.

The [campus survey](docs/halls.md#survey-comparison) compares roof and ground elevations against a 2017 USGS flight. The point cloud is only needed for the offline comparison.

## Online play

The Pages site serves the static game from the latest successful deployment of `main`. Saves and preferences are stored in the browser for that site. A local development session has separate storage. Use a WebGL 2 browser with hardware acceleration enabled.

## Run locally

Use Node 22, npm and a browser with WebGL 2. Install Git LFS before checking out the project elsewhere. Run `git lfs pull` if artwork or textures are still pointer files in a checkout with a configured LFS source.

```sh
npm install && npm run dev
```

Open the loopback URL Vite prints. Select a role and choose **New game**. The game needs a click or keypress for sound and mouse capture. Use the same browser, host and port to see previous saves. On a phone, tap **New game**, drag the left stick to move and swipe the open area to look. Rotate for a wider view. Tap **Ⅱ** to pause and save. When driving, push the stick forward or back to accelerate or reverse, steer sideways and tap **Exit** to get out.

To produce the static site, run `npm run build`, then `npm run preview` to test it locally. Serve the **contents** of `dist/` over HTTP or HTTPS with WebAssembly support. Asset paths are relative. Do not open index.html directly as a file. Install copies the Basis transcoder and generates third-party notices. The map, fonts, textures and scripts are local.

## Play

* The clock starts at **10 AM**. The 2× default advances one hour per 30 minutes of active simulation. The final streak alone takes 12 hours at that rate. Use **Settings → Game clock** to change it even during a run. Pick 30× for two minutes per hour or 1× for real time. Pausing freezes the clock. Slow frames can slow the simulation.
* Press **M** to check counts, identify access points and select a destination. The marker shows a bearing and straight-line distance. Find an orange entrance canopy and follow the interaction prompt. The far end of the interior leads to the roof, and the entry end leads back outside. Return to the roof landing to descend.
* The opening population is 474. Nine reinforcement waves enter at the boundary, waterways, drains and underpasses. Night shortens the interval between waves. Nearby infected respond to noise. When both ammunition counters are empty, stand still for five seconds for emergency supplies.
* **Escape → Save game** writes one snapshot in this browser. Saving again replaces the slot. **Continue** loads it. Preferences live separately. Clearing site data removes both. Save before leaving the page.

| Action | Mouse and keyboard | Standard gamepad |
| --- | --- | --- |
| Move, steer and look | WASD and mouse | Left and right sticks |
| Sprint | Left Shift | Press left stick |
| Jump or brake | Space | A |
| Interact, board or dismount | E | X |
| Fire, aim, reload | Left click or F, right click or C, R | RT, LT, Y |
| Change magnification while zoomed | Wheel or + / − | D-pad up / down |
| Select gear | Wheel outside zoom, Q or 1–9 | Bumpers |
| Map, pause | M, Escape | View, Start |
| Navigate menus | Arrows and Enter | D-pad and A |

Hold **right mouse**, **C** or **LT** for a smooth camera zoom. The Rifle opens at 2× and offers 1.5×, 2× and 3×. The Scoped rifle opens at 5× and offers 3×, 5× and 7×. Release to restore the normal view. On touch, tap **Aim**, then **Zoom** to cycle magnification. Tap **Aim** again to return. Custom bindings take priority over the + and − shortcuts.

The district map shows visible row numbers and the full district count. Focus a district to highlight it. Use **+** and **−** to zoom around the player or highlighted district. Choose a numbered marker or a row to set a waypoint.

**Settings → Resolution** allows adaptive or fixed rendering. Fixed uses the active preset's pixel limit. Adaptive allows a minimum of 64% of that scale on Low and Medium, 84% on High and 92% on Ultra. Higher resolutions can slow the game on integrated graphics.

Remap keys in **Controls**. Adjust sensitivity, controller deadzone, sound and quality under **Settings**. Touch uses a virtual stick, a drag area for looking and context buttons. Push the stick fully to sprint. Touch and controller input enable light assist. Phones start at Low. Desktop starts at Medium. High and Ultra increase detail and effects.

## Verify

```sh
npx playwright install chromium
npm run ci
npm run campaign
ATX_NO_ASSIST=1 npm run campaign
node tests/browser-campaigns.mjs
node bench/traverse.mjs
node bench/presets.mjs
node --import tsx bench/inspection.mjs rooms
npm run review:city
```

The local CI script runs lint, type checks, simulation and geometry tests, production build, transfer budget and Chromium smoke tests, including a Low frame-time guard. The browser tests use SwiftShader. The stationary timing probe steps the game six ticks per animation frame, samples 45 real frame intervals and checks that the simulation stays active for all 270 ticks. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH if needed. The campaign bot sends commands with a two-second game hour. It can inspect the world for routing. The browser suite separately tests all three control schemes on staged final encounters. Use the [co-op notes](docs/coop.md) to inspect two local IDs.

The browser campaigns exercise the input module and simulation from a fresh game to victory. Add `mouse`, `gamepad`, `touch` or `mixed` to run one case. These are synthetic controls, with no GPU rendering in the long runs. The mixed case checks switching devices and disconnects. [QA results](POLISH.md) give the limitations and tick counts.

The stationary browser benchmark submits eight warmup frames, waits for a single pixel readback, and records that wait separately as `warmupDrainMs`. It then times 45 uninterrupted frames. The Low software renderer check retains its 450 ms p90 ceiling. These checks detect regressions. Measure play speed and startup on actual devices separately.

The traversal check loads a production preview on loopback and records 36 samples of a short street sprint and walk. The summary omits six warmup samples. It fails if gameplay stops or the character travels less than ten meters. The fixed animation clock controls the simulated workload. Frame times use the real browser clock. `ATX_CPU_RATE=2` requests CPU throttling. `ATX_NATIVE=1` removes forced software rendering. Verify the reported renderer before drawing hardware conclusions. The JavaScript heap samples exclude native and graphics memory.

For a before and after comparison, keep a copy of the earlier static build in `.cache/previous`. Build the candidate in `dist` and run these checks from the project root. The browser measurements run sequentially.

```sh
node bench/check-culling.mjs
node bench/sightlines.mjs .cache/previous dist .cache/street-check
ATX_WATER=1 node bench/sightlines.mjs .cache/previous dist .cache/lake-check
ATX_BUILD_DIR=.cache/previous ATX_CPU_RATE=2 node bench/traverse.mjs .cache/start
ATX_CPU_RATE=2 node bench/traverse.mjs .cache/end
node bench/compare-routes.mjs .cache/start .cache/end
```

The geometry test checks 21 districts with four camera poses per preset on Low and Medium, then restores each reflection pass. It skips image loading and distant GLBs. The browser comparison uses fixed resolution, a repeatable wind clock and identical simulation ticks on Low, Medium and High. It compares full PNG hashes, including a half turn and a return to the same heading. The water pass checks Shoal Creek and two lake views. Inspect each directory's `comparison.json` and images if a hash changes. The separate route comparison rejects mismatched positions, ticks, dimensions, renderer or throttle. It reports the slowest interval including warmup, plus timing and geometry statistics for the last 30 frames.

Run `node bench/check-creeks.mjs` to compare projected creek triangles with fine terrain, coarse terrain, road surfaces, paths and bridge decks. The test computes the minimum height difference across each shared polygon and checks that both ground resolutions cover the full mesh. The surface total counts overlapping strips separately. Only the deck is tested for clearance. Structural supports extend through the water by design.

For a local play session on a target device, append `?profile=1` to the game URL. Pause or finish the run and select **Save performance report**. The JSON summarizes frames by preset and motion since the page opened. It omits the first interval after each resume. Frame percentiles are rounded to 0.25 ms. The report keeps sparse counts of stalls over 1,250 ms without capping their durations. Average fps includes full active intervals. The movement flag uses avatar speed, so a stationary turn counts as stationary. Browsers without heap sampling show null. Use a device profiler for total memory. No report is uploaded or stored by the game.

Run `node --import tsx tests/check-stair-contact.mjs` to repeat the 1,392-pose stair and ramp check. The inspection script stages arrivals at the doors of nine different interiors and sends the interact key. Use `streets` in place of `rooms` for short movement captures across all 21 districts at noon and 10 pm. Use `changes` for Congress and the five relocated markers. PNGs and frame metadata appear under `previews/active/`. The debug camera loads each area before the excerpt. The output is a series of short inspections, separate from campaign evidence.

The High review writes a video, stills and comparison gallery to `.cache/gallery/`. The gallery links to external reference photos. Run `python tests/scan_review.py PATH_TO_CAPTURE_DIRECTORY` with ffmpeg and NumPy for the frame audit. Run `CHROMIUM_PATH=/usr/bin/chromium npm run test:mix` with a locally installed Chromium and ffmpeg for the audio sample. For a moving listener, run `npm run test:soundwalk` with the same browser and FFmpeg. Set `CHROMIUM_PATH` if the bundled Chromium is unavailable. The diagnostic uses two seeded 36-second sweeps at 10 am and 10 pm, schedules the real game events and listener movement at 60 ticks per second, then writes FLAC and EBU R128 results to `test-results/soundwalk/`. It checks integrated loudness between −16 and −14 LUFS and true peak below 0 dB. It does not measure device playback or dropped audio under GPU load. Preserve test evidence before repeating a run. Raw downloads, videos, performance traces, previews and secrets are ignored by Git.

## World and artwork

The [offline pipeline](pipeline/README.md) regenerates the browser database and Meshopt GLB massing tiles. Follow its full sequence to rebake land cover, lighting and reflections. Run `bash pipeline/materials.sh` on Linux x64 to refresh CC0 KTX2 maps. Source refreshes use the network. Playing the built game does not require a network beyond the static server.

The renderer uses Three.js WebGLRenderer, three-mesh-bvh, postprocessing, KTX2 and 240 m cells built from the JSON database. The inner city retains offline GLB exports. The wider skyline streams Meshopt GLBs in 720 m cells from the static host as you turn and move. Elevation comes from USGS 3DEP through GDAL and rasterio. Published city height fields and selected updates substitute for point-cloud processing. OSM data comes from limited map extracts. The pipeline does not yet process raw lidar with PDAL or regional PBFs with osmium. See [building evidence](ACCURACY.md), [secondary height checks](docs/heights.csv), [street treatments](docs/streets.md), [East Sixth](docs/east-sixth.md), [Rainey](docs/rainey.md) and [licensed viewpoints](docs/viewpoints.md). No Google Maps, Street View, Earth or 3D Tiles data was used.

For Blender contributions, use meters and export glTF with **+Y up and −Z forward**. Apply transforms, align origins to ground level and give simplified collision meshes a `_col` suffix. Use empties named `spawn_*`, `entry_*`, `roof_*`, `weapon_*` and `vehicle_*`. Use [the coordinate contract](docs/contracts/world.md) to register the export. Keep large binaries in Git LFS. Keep unprocessed source downloads outside Git.

Read [assets](ASSETS.md), [credits](CREDITS.md) and [optional purchases](NEEDS_PURCHASE.md) before redistribution. The database has its own ODbL terms. No public release license has been selected for the original game code and artwork.

### Local release checks

After building, run `npm run privacy` in a Git checkout. CI includes this offline check. It scans the project files Git lists, including untracked files outside ignore rules, plus the static output and embedded WebAssembly. It flags common key patterns, personal directory paths, selected email domains, secret configuration files and hidden build files. Only the exact installed Rapier binary can retain its upstream CI build directory. This check cannot find every credential or replace reviewing Git history, licenses and screenshots before publishing. Keep raw sources and review media out of the package.

### Local daylight review

With ffmpeg and the local inspection gallery available, run `node --import tsx tests/check-daylight.mjs previews/daylight`. This checks exposure and UT clock hands across twelve High settings at South Mall and Pfluger Bridge. The local gallery is excluded from Git and the distributed game.

For the staged movement review, build the game, then run the following commands in a shell with Chromium available.

```sh
ATX_ENCOUNTER=1 node --import tsx bench/inspection.mjs rooms
ATX_ENCOUNTER=1 ATX_STEPS=6 node --import tsx bench/inspection.mjs streets
node tests/check-walks.mjs previews/latest
```

The recorders disable adaptive resolution and write fixed 960 × 540 High captures and tick data to the ignored `previews/latest` directory. The room checks enter from outside. The street checks restore the original simulation at each anchor and bring four existing infected into view before advancing the player. The final command uses FFmpeg to check the six frames from each walk for duplicates, mismatched positions, exposure and day/night separation. It does not measure normal crowd density or hardware frame rate.

### Character and prop review

The close character sheet lives in Git LFS at `public/surfaces/cast.ktx2`. The game loads it alongside the other compressed surfaces during startup. To rebake ambient occlusion after a foreground mesh change, run `node --import tsx pipeline/propShade.ts` and check in both generated JSON files under `src/data`. The script measures the rest pose offline. It uses no network resources. Run `node --import tsx --test tests/foreground.test.ts tests/complexion.test.ts tests/actor-pool.test.ts` to check vertex counts, expressions and shared actors.

The local CI script also runs `node --import tsx tests/check-stair-contact.mjs`. It measures the lowest skinned vertex relative to the floor at that vertex for 1,392 poses on UT stairs and the garage ramp. Run `node --import tsx tests/check-headroom.mjs` separately for clearance across all accessible rooms.

The [Main Building sheet](docs/university.md) explains the UT light courts, active restoration, terrain and roof access. After building, run `node tests/check-university-clock.mjs` with local Chromium to check the four clock faces at twelve times. The local inspection writes its frames to `previews/university/clock`.

The [citywide elevation comparison](docs/setbacks.md) includes an offline check for 32 fitted sites and the convention center redevelopment. At [Sixth and Congress](docs/sixth.md) the source overlay and modeled sidewalk wall diverge by up to 3.8 m. The [pipeline instructions](pipeline/README.md#optional-full-flight-and-fitted-roof-checks) explain how to reproduce the survey without adding the raw point clouds to the browser build.

[Theatre row and South Congress](docs/frontages.md) describes the December restoration setting, original storefront artwork, walkable canopy recesses and six additional measured roof profiles.

See [West 10th and San Antonio](docs/garage.md) for the parking structure, the two sloped roof decks, the county offices and the difference between a surveyed driveway and a game entry.
