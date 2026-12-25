# Austin district sound

## Field recordings

The game uses licensed stand-ins for wind and water. These recordings were made outside Austin. The water follows the City map, and the wind profiles are sound design choices. The game makes no requests to the source websites.

| Layer | CC0 recording | Source interval in seconds |
| --- | --- | --- |
| Street wind | Joseph Sardin, [Strong Wind in a Village](https://bigsoundbank.com/strong-wind-in-a-village-s0625.html) | 47–90 |
| Wind through trees | Joseph Sardin, [Strong Wind and Trees 2](https://bigsoundbank.com/strong-wind-and-trees-2-s1451.html) | 225–268 |
| Wind through trees | Joseph Sardin, [Strong Wind and Trees 3](https://bigsoundbank.com/strong-wind-and-trees-3-s1452.html) | 117–160 |
| Lake wash | kvgarlic, [LakeWavesOct25th2015](https://freesound.org/people/kvgarlic/sounds/326097/) | 1.85–22.25, 26.3–46.7 and 63.8–84.2 |
| Running creek | rubberduck, loop_water_02 of [100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2) | all 8.7 |

The lake recording captures waves at a rocky bank in Illinois with two Sennheiser ME66 microphones and a Marantz PMD-661. The [public preview](https://cdn.freesound.org/previews/326/326097_1050391-hq.mp3) supplies three different passages. High-pass filtering reduces low-frequency wind at the microphones. A short limiter catches splash peaks before level matching. The wind cuts exclude the excerpts used by the [paramotor](paramotor-audio.md). The creek is a small brook with bubbles between 200 and 700 Hz over a soft rush. The pack has three water loops. The first is as steady as a tap and the third has loud surges in it, so only the second is used. Each of its three takes lays the recording end to end three times, at speeds between 0.89 and 1.09 and in a different order, which makes 22 seconds. All five sources have SHA-256 checks in the [edit list](../pipeline/sfx-sources.json).

## Where the layers play

The listener follows the local player. The [21 district profiles](../src/ambience.ts) set wind exposure and brightness. The blend includes any centre within 90 metres of the distance to the nearest one. This softens district boundaries and lets open areas such as the Capitol grounds sound brighter than sheltered downtown streets. Zilker and Auditorium Shores are open too, but their wind is kept dull: most of a strong wind in trees lies between 500 Hz and 2 kHz, where a stream does, and on a lawn beside the lake it can be taken for one. The mix changes gradually between 5:30 and 7:30 am and between 6:30 and 8:30 pm in game time. Night brings quieter, darker wind and a little more water relative to wind. Going indoors reduces every layer to a quarter of their outdoor gain.

Water is heard from the water that is drawn, not from the City's outline of it (`src/waterside.ts`). A place is in the lake when it lies inside the outline and its bed is below the lake's sheet. Height counts three times over, because a bank hides the water at its foot.

- The open lake laps along its edge and is gone 22 metres away. Out on it there is a floor under the sound, so a boat hears water in the middle. That fades out by six metres up. A bridge is above all of it.
- Barton Creek and the lake's other inlets are too narrow for waves. They are heard at a third of the lake's level, darker, and only within nine metres.
- Waller, Shoal and West Bouldin Creeks run. They are heard within 14 metres, more where the bed is steep, and not where the lake backs them up. So are the inlet's falls in Waterloo Park and the fountains that are drawn playing.
- Only the louder of the lake and a creek plays. Either stops its stream after three seconds out of earshot. With the head under water both the wind and the water are a dull rumble.

The lake's song starts by the same measure: eight seconds within 25 metres of open water that shows, counting height. Barton Creek keeps it playing but does not start it.

## Playback checks

Wind takes last 40 seconds, lake takes 18.5 and creek takes 22 after editing. Each layer starts on a random take and cycles through the others. The next file loads four seconds before the end. Playback overlaps for a 2.5 second equal-power crossfade. A slow download leaves the current take looping. Pausing or muting freezes the transition.

A media decode failure retries the MP3. If the browser requires another user gesture for a replacement media element, the mixer decodes that file at 16 kHz on the Web Audio path. At most two wind buffers and two of water can be active together, about 7.6 MiB of mono audio at that rate, with a third of water for the three seconds in which a creek gives way to the lake. The normal streaming path keeps the compressed files and lets the browser handle decoding. Neither path changes the effect slider, pause state or music routing.

The [district tests](../tests/ambience.test.ts) sample each district and the lake's edge. The [ground tests](../tests/ground-sounds.test.ts) walk the Great Lawn, Lou Neff Point, Barton Creek's bank, Auditorium Shores, the trail, Congress Avenue, the landings, three bridges and the creeks' beds, then look at the whole map every 11 metres for water heard more than 25 metres from any. The [browser checks](../tests/ambience.spec.ts) measure actual waveform output through each crossfade, force a bad Opus response and simulate a denied autoplay request. A separate mobile-mode WebKit run checked natural take changes, shore departure and return. A physical iPhone interruption check remains open.
