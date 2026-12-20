# Austin district sound

## Field recordings

The game uses licensed stand-ins for wind and water. These recordings were made outside Austin. The water follows the City map, and the wind profiles are sound design choices. The game makes no requests to the source websites.

| Layer | CC0 recording | Source interval in seconds |
| --- | --- | --- |
| Street wind | Joseph Sardin, [Strong Wind in a Village](https://bigsoundbank.com/strong-wind-in-a-village-s0625.html) | 47–90 |
| Wind through trees | Joseph Sardin, [Strong Wind and Trees 2](https://bigsoundbank.com/strong-wind-and-trees-2-s1451.html) | 225–268 |
| Wind through trees | Joseph Sardin, [Strong Wind and Trees 3](https://bigsoundbank.com/strong-wind-and-trees-3-s1452.html) | 117–160 |
| Lake wash | kvgarlic, [LakeWavesOct25th2015](https://freesound.org/people/kvgarlic/sounds/326097/) | 1.85–22.25, 26.3–46.7 and 63.8–84.2 |

The lake recording captures waves at a rocky bank in Illinois with two Sennheiser ME66 microphones and a Marantz PMD-661. The [public preview](https://cdn.freesound.org/previews/326/326097_1050391-hq.mp3) supplies three different passages. High-pass filtering reduces low-frequency wind at the microphones. A short limiter catches splash peaks before level matching. The wind cuts exclude the excerpts used by the [paramotor](paramotor-audio.md). All four sources have SHA-256 checks in the [edit list](../pipeline/sfx-sources.json).

## Where the layers play

The listener follows the local player. The [21 district profiles](../src/ambience.ts) set wind exposure and brightness. The blend includes any centre within 90 metres of the distance to the nearest one. This softens district boundaries and lets open areas such as the Capitol grounds sound brighter than sheltered downtown streets. The mix changes gradually between 5:30 and 7:30 am and between 6:30 and 8:30 pm in game time. Night brings quieter, darker wind and a little more water relative to wind. Going indoors reduces both layers to a quarter of their outdoor gain.

Lake volume falls with horizontal distance from the mapped bank and height over water. It reaches zero 65 metres from the shore on land. A separate near-water floor keeps waves audible from boats in the middle of the lake. It fades out over the first 14 metres of altitude. The game stops lake streams after three seconds away from audible water.

## Playback checks

Wind takes last 40 seconds and lake takes 18.5 seconds after editing. Each layer starts on a random take and cycles through the others. The next file loads four seconds before the end. Playback overlaps for a 2.5 second equal-power crossfade. A slow download leaves the current take looping. Pausing or muting freezes the transition.

A media decode failure retries the MP3. If the browser requires another user gesture for a replacement media element, the mixer decodes that file at 16 kHz on the Web Audio path. At most two wind buffers and two lake buffers can be active together, about 7.2 MiB of mono audio at that rate. The normal streaming path keeps the compressed files and lets the browser handle decoding. Neither path changes the effect slider, pause state or music routing.

The [district tests](../tests/ambience.test.ts) sample each district and the surveyed bank. The [browser checks](../tests/ambience.spec.ts) measure actual waveform output through each crossfade, force a bad Opus response and simulate a denied autoplay request. A separate mobile-mode WebKit run checked natural take changes, shore departure and return. A physical iPhone interruption check remains open.
