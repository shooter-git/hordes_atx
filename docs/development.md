# Building and testing Hordes ATX

[Player guide](../README.md) · [Play online](https://shooter-git.github.io/hordes_atx/)

## Online play

The Pages site serves the static game from the latest successful deployment of `main`. Saves and preferences are stored in the browser for that site. A local development session has separate storage. Use a WebGL 2 browser with hardware acceleration enabled.

## Run locally

Use Node 22, npm and a browser with WebGL 2. Install Git LFS before checking out the project elsewhere. Run `git lfs pull` if artwork or textures are still pointer files in a checkout with a configured LFS source.

```sh
npm install && npm run dev
```

Open the loopback URL Vite prints. Select a role and choose **New game**. The game needs a click or keypress for sound and mouse capture. Use the same browser, host and port to see previous saves. On a phone, tap **New game**, drag the left stick to move and swipe the open area to look. Rotate for a wider view. Tap **Ⅱ** to pause and save. When driving, push the stick forward or back to accelerate or reverse, steer sideways and tap **Exit** to get out.

To produce the static site, run `npm run build`, then `npm run preview` to test it locally. Serve the **contents** of `dist/` over HTTP or HTTPS with WebAssembly support. Asset paths are relative. Do not open index.html directly as a file. Install copies the Basis transcoder and generates third-party notices. The map, fonts, textures and scripts are local.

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

The local CI script runs lint, type checks, simulation and geometry tests, production build, transfer budget, the check for private words and Chromium smoke tests, including a Low frame-time guard. Last comes `npm run smoke:friends`: two and more real pages with a relay between them, on a build of their own that knows its address. The browser tests use SwiftShader. The stationary timing probe steps the game six ticks per animation frame, samples 45 real frame intervals and checks that the simulation stays active for all 270 ticks. Set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH if needed. The campaign bot sends commands with a two-second game hour. It can inspect the world for routing. The browser suite separately tests all three control schemes on staged final encounters. Use the [co-op notes](../docs/coop.md) to inspect two local IDs. How well a line does is judged by the clock (`performance.now`), so a unit test with two pages in it ties the clock to its ticks, as `tests/room.ts` does. Otherwise a busy computer passes for a slow line.

The browser campaigns exercise the input module and simulation from a fresh game to victory. Add `mouse`, `gamepad`, `touch` or `mixed` to run one case. These are synthetic controls, with no GPU rendering in the long runs. The mixed case checks switching devices and disconnects. [QA results](../POLISH.md) give the limitations and tick counts.

Starting a run makes its shaders before the first frame, not during it (`src/shaders.ts`). `GameView.prepare` rehearses a frame: each draw is listed instead of drawn, and its shader is ordered for the same target, lights and geometry. The driver then makes them side by side while the menu keeps answering. A shader ordered by hand with `compileAsync` on the scene missed most of what a frame uses. When a new kind of object can appear at the start of a run, draw it in the rehearsal. `bench/start.mjs` reports how many shaders the first frames still had to make: keep it at zero. The game draws only when the simulation has stepped, at most 60 times a second.

The stationary browser benchmark submits eight warmup frames, waits for a single pixel readback, and records that wait separately as `warmupDrainMs`. It then times 45 uninterrupted frames. The Low software renderer check has a p90 ceiling of 450 ms on a machine that draws a fixed picture, with nothing of the game in it, in 12 ms (`paceMs`). A slower machine gets as much longer, up to 900 ms, because the hosted runners differ by about half. These checks detect regressions. Measure play speed and startup on actual devices separately.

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

### Mobile checks

Run `node bench/survey.mjs dist .cache/survey` to photograph the whole map from fixed places: 128 squares of 300 m from above, from the air and along a street. Give squares or kinds (`K4 L4-ahead`, `down`) for a few of them, `--time` for frame times, and `--at=name:x,z,yaw,up,pitch` for a place of your own. [The survey of the city](real-austin.md) uses its names.

Run `node --expose-gc bench/scene-memory.mjs` to measure retained geometry and JavaScript allocations in the city without graphics drivers, UI or textures. Run `node bench/phone.mjs` after building for a Chromium touch tour. The test restores player health so movement and memory samples cover the same locations. To measure your own GPU, use `ATX_NATIVE=1 node bench/phone.mjs`. Test on physical phones before drawing conclusions from an emulated viewport.

### How long the city takes to build

The city's streets, terrain and buildings are made in script as a run starts. `node bench/city-build.mjs` times that without a browser: the simulation, the city's constructor and its streaming around a start, the longest the page goes without a turn, and with `--alloc` the memory it goes through. `--quality=0,1,2`, `--start=plaza` (All the Spaces) or `congress` and `--runs=3` choose what to time, and `--root=../other` times another checkout.

After changing how something is built but not what, run `node bench/city-build.mjs --same=../other` against a checkout from before. It compares every vertex, index and height of both.

- Builders add to a `Batch` (`src/mesh.ts`). Whole blocks use `CityBatch`, which takes the same calls and keeps its lists in buffers that pass from block to block. Reading a whole list with `list[i]` is slow there: use `raw(list)` from `src/column.ts`.
- `Downtown` gives the page a turn at every `yield`. A step that takes long should have one in the middle. A helper with pauses is a generator with a plain twin for tests and tools: `atOnce` (`src/slices.ts`) runs all its steps.
- What the view makes as it's constructed or for the first frame is made ahead in steps too, in `src/ahead.ts` and `GameView.readying`. Put a slow new picture or lookup there, not in `onBeforeCompile`.

### Memory on phones

A phone's browser closes a page that holds too much, with no error the page can see. The player gets the browser's own "a problem repeatedly occurred" page or lands back on the splash. No limit is published. Reports for recent iPhones put it near 2 GB for the whole page process, graphics included, and Safari's own share is about as large again as what the game asks for.

The budget on the phone preset (Low, touch) is **450 MB held and 600 MB at the highest point of loading**, adding up graphics, script heap, array buffers and decoded audio. The build is still over it. On a computer with a graphics card it holds about 580 MB at the default start, with a peak of 605 to 695 MB while loading, and 665 to 685 MB after five minutes that end in a fast drive. That drive peaks at 723 to 757 MB, depending on when the browser collects. A slower computer without a graphics card collects later: its peak while loading has reached 745 MB. Don't add to any of these.

- `node bench/phone-memory.mjs dist 300 --owners` plays a touch session on a built copy and prints the total by owner at the first frames, 30 seconds, two minutes and five minutes, with the peak of each stage. It counts a song's samples once, as arrays or as audio. Drawing canvases still held are printed beside the total, not in it. `--formats=etc`, `astc` or `none` leaves the page only those compressed textures. `--webkit` uses Playwright's WebKit, which is closer to Safari than Chromium but isn't iOS.
- `node bench/city-memory.mjs` counts the city's part alone, without a browser. `--same=../other` checks that every draw gets the same vertices and triangles as in another checkout, and that ground rays find the same heights.
- `tests/phone-budget.test.ts` fails when the streets and buildings around the start pass 100 MB on that preset.

`src/device.ts` holds what a phone does differently. It decodes sound in mono at a lower rate, holds the survey maps at half size, skips the largest level of the infected's skins and drops its own copy of a picture once the graphics card has it. `src/memory.ts` does the same for the city's vertices, and keeps terrain tiles on the graphics card only while they're near. A block's own copies go with the block, and a song's samples with the song. Long loops that seldom play, such as the bells or a car alarm, are decoded at their first use, and a paramotor's motor as its pilot walks up (`rare` in `src/audio.ts`). `free` (`src/free.ts`) gives an array's memory back at once rather than when the browser next collects it. Use it for large arrays that only lead to the next one. `Batch.pack()` stores a finished batch compactly, for parts that are worked out once but drawn a stretch at a time, as beside I-35. On Low, blocks over 240 m away are built in their plain form.

On a phone or tablet the game also notes on the device, once a second, its stage, how long that has lasted, the build and the graphics memory (`src/trace.ts`). A start that finds the last note unfinished uses the lightest settings and says so in one line on the splash. It stays that way until a new build. The note stays in the browser's own storage. Inside All the Spaces, whose frame has none, it goes with the player's saved data ([ats/README.md](../ats/README.md)).

Keep text in the bundle to Latin-1 and take arrows, bullets, curly quotes and ellipses from `src/glyphs.ts`. A single character past that makes Safari hold the script at two bytes a letter, 14 MB more for each copy it keeps.

## Home Screen releases

The main menu reads its version from `package.json`. Keep it in sync with the lockfile. The icon source is `pipeline/icon.svg`. Regenerate the PNG set with `node pipeline/icons.mjs` after installing Playwright Chromium. The compact tab mark lives in `public/favicon.svg`.

Run `node bench/install.mjs` after building to verify icons, launch identity, safe areas, install prompts and a worker-controlled offline restart with the server shut down. It uses a disposable Chromium profile and simulated installation flags.

The manifest resolves relative to the deployment directory. Standalone launches and installation events register the production worker once the starting scene is ready. Installing a release saves only the page, scripts and styles, so an update is ready within seconds. Files the previous release already saved, byte for byte, are copied instead of downloaded. The page looks for a release when it opens, when it comes back into view and every ten minutes on the menu. On the main menu, outside a run or a friend's room, it waits for a gap between file requests, asks the waiting worker to take over and reloads. (A file asked for during the change makes Chromium keep the old worker until 30 seconds after the last one.) The worker declines while another page of the game is in view, also when the one that asks is hidden behind it. Without such a page, the next launch after the game is closed uses the new release. The other 100 MB follow four files at a time while no run is being played. `tests/update.browser.ts` plays this through with two releases. The previous release is deleted once they are all in and no page still runs on it. Use HTTPS or loopback for installation tests.

## All the Spaces

The game also runs as an [All the Spaces](https://github.com/shooter-git/all-the-spaces) creation. That build leaves the Pages site as it is: its code lives in `src/ats` and loads only when `vite.config.ts` isn't used. [ats/README.md](../ats/README.md) explains what differs, how `node ats/pack.mjs` writes the creation project, how each push to `main` that passes Verify updates the `ats` branch the creation follows, and how to run the publishing checks.

## World and artwork

The [offline pipeline](../pipeline/README.md) regenerates the browser database and Meshopt GLB massing tiles. Follow its full sequence to rebake land cover, lighting and reflections. Run `bash pipeline/surfaces/build.sh` on Linux x64 to redraw the [street surfaces](surfaces.md); it needs Python with NumPy, SciPy and Pillow. Source refreshes use the network. Playing the built game does not require a network beyond the static server.

The renderer uses Three.js WebGLRenderer, three-mesh-bvh, postprocessing, KTX2 and 240 m cells built from the JSON database. The inner city retains offline GLB exports. The wider skyline streams Meshopt GLBs in 720 m cells from the static host as you turn and move. Elevation comes from USGS 3DEP through GDAL and rasterio. Published city height fields and selected updates substitute for point-cloud processing. OSM data comes from limited map extracts. The pipeline does not yet process raw lidar with PDAL or regional PBFs with osmium. The two [thermal cameras](../docs/thermal.md) draw the same scene by its temperature instead. See [building evidence](../ACCURACY.md), [secondary height checks](../docs/heights.csv), [street treatments](../docs/streets.md), [East Sixth](../docs/east-sixth.md), [Rainey](../docs/rainey.md) and [licensed viewpoints](../docs/viewpoints.md). No Google Maps, Street View, Earth or 3D Tiles data was used.

For Blender contributions, use meters and export glTF with **+Y up and −Z forward**. Apply transforms, align origins to ground level and give simplified collision meshes a `_col` suffix. Use empties named `spawn_*`, `entry_*`, `roof_*`, `weapon_*` and `vehicle_*`. Use [the coordinate contract](../docs/contracts/world.md) to register the export. Keep large binaries in Git LFS. Keep unprocessed source downloads outside Git.

Read [assets](../ASSETS.md), [credits](../CREDITS.md) and [optional purchases](../NEEDS_PURCHASE.md) before redistribution. The database has its own ODbL terms. No public release license has been selected for the original game code and artwork.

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

The close character sheet lives in Git LFS at `public/surfaces/cast.ktx2`. The game loads it alongside the other compressed surfaces during startup. To rebake ambient occlusion after a glove changes shape, run `node --import tsx pipeline/propShade.ts` and check in both generated JSON files under `src/data`. The script measures the rest pose offline. It uses no network resources. Run `node --import tsx --test tests/foreground.test.ts tests/complexion.test.ts tests/actor-pool.test.ts` to check vertex counts, expressions and shared actors.

The local CI script also runs `node --import tsx tests/check-stair-contact.mjs`. It measures the lowest skinned vertex relative to the floor at that vertex for 1,392 poses on UT stairs and the garage ramp. Run `node --import tsx tests/check-headroom.mjs` separately for clearance across all accessible rooms.

The [Main Building sheet](../docs/university.md) explains the UT light courts, active restoration, terrain and roof access. After building, run `node tests/check-university-clock.mjs` with local Chromium to check the four clock faces at twelve times. The local inspection writes its frames to `previews/university/clock`.

The [citywide elevation comparison](../docs/setbacks.md) includes an offline check for 32 fitted sites and the convention center redevelopment. At [Sixth and Congress](../docs/sixth.md) the source overlay and modeled sidewalk wall diverge by up to 3.8 m. The [pipeline instructions](../pipeline/README.md#optional-full-flight-and-fitted-roof-checks) explain how to reproduce the survey without adding the raw point clouds to the browser build.

[Theatre row and South Congress](../docs/frontages.md) describes the December restoration setting, original storefront artwork, walkable canopy recesses and six additional measured roof profiles.

See [West 10th and San Antonio](../docs/garage.md) for the parking structure, the two sloped roof decks, the county offices and the difference between a surveyed driveway and a game entry.

The east side has five studies: [Rainey Street towers](../docs/rainey-towers.md), [its bungalow bars](../docs/rainey-street.md), [Waterloo Park and the hospital blocks](../docs/waterloo-park.md), [Red River's music rooms](../docs/red-river.md) and [the convention hotels](../docs/convention-hotels.md). [East Sixth from Trinity to Sabine](../docs/east-sixth-rows.md) follows the same pattern. They share the facade helpers in `src/towerKit.ts`, which draw one glazed sheet per wall. `tests/east-side.test.ts` holds each set to a triangle budget and compares every drawn roof with its collision height.

## Walking routes and survey references

Follow Congress south across the lake to the pizza storefronts near Elizabeth, then uphill to Monroe. North of the Capitol, follow the campus walk from Littlefield Fountain toward the Tower. The [site and elevation notes](../docs/avenue.md) describe which features have measurements and which use estimates.

On West 10th and 11th, compare the lower courthouse wings with the twin green roofs to the west. The [county elevation study](../docs/avenue.md#county-block) explains the height difference across the block.

From 11th Street, follow the Great Walk uphill over its paving of diamonds, between the four monument groups. On the north Capitol grounds, look down through the railing at the intermediate gallery and the star in the lower courtyard. Follow the garden paths around the opening toward the Bullock Museum.

Walk north beneath the covered wing of Welch Hall to reach the open courtyard. The [campus route and building notes](../docs/halls.md) explain the changes in elevation around the Main Building.

The [campus survey](../docs/halls.md#survey-comparison) compares roof and ground elevations against a 2017 USGS flight. The point cloud is only needed for the offline comparison.
