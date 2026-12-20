# Impact recordings

Each of these effects cycles through four takes, starting with a randomly chosen take. All 11 sources are recordings by Joseph Sardin, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Each link opens the publisher's page with the individual license and recording conditions. These sounds serve as foley for events in the game.

## Debris

Three rock drops and a spill of limestone follow the blast.

| Take | Recording | Source range (s) | Clip (s) |
| --- | --- | ---: | ---: |
| 1 | [1022 · Fall of Stone](https://bigsoundbank.com/fall-of-stone-s1022.html) | 11.660–12.150 | 0.383 |
| 2 | [1022 · Fall of Stone](https://bigsoundbank.com/fall-of-stone-s1022.html) | 18.600–18.970 | 0.299 |
| 3 | [1022 · Fall of Stone](https://bigsoundbank.com/fall-of-stone-s1022.html) | 27.890–28.510 | 0.519 |
| 4 | [1634 · Wheelbarrow of limestone, reversed](https://bigsoundbank.com/wheelbarrow-of-limestone-reversed-s1634.html) | 6.185–7.137 | 0.952 |

## Glass

A champagne glass hits a hard floor. The other three takes are performed glass foley.

| Take | Recording | Source range (s) | Clip (s) |
| --- | --- | ---: | ---: |
| 1 | [1591 · Broken Glass of Champagne](https://bigsoundbank.com/broken-glass-of-champagne-s1591.html) | 0.053–0.943 | 0.630 |
| 2 | [0771 · Broken glass](https://bigsoundbank.com/broken-glass-s0771.html) | 0.142–0.762 | 0.437 |
| 3 | [0771 · Broken glass](https://bigsoundbank.com/broken-glass-s0771.html) | 1.965–2.615 | 0.464 |
| 4 | [0771 · Broken glass](https://bigsoundbank.com/broken-glass-s0771.html) | 3.847–4.557 | 0.414 |

## Breach

Two interior doors slam and a heavy wooden barn door supplies two separate impacts.

| Take | Recording | Source range (s) | Clip (s) |
| --- | --- | ---: | ---: |
| 1 | [1339 · Door Slamming #3](https://bigsoundbank.com/door-slamming-3-s1339.html) | 0.000–0.464 | 0.288 |
| 2 | [1501 · Door Slamming #4](https://bigsoundbank.com/door-slamming-4-s1501.html) | 0.158–0.680 | 0.321 |
| 3 | [0538 · Wooden barn door](https://bigsoundbank.com/wooden-barn-door-s0538.html) | 6.964–7.355 | 0.391 |
| 4 | [0538 · Wooden barn door](https://bigsoundbank.com/wooden-barn-door-s0538.html) | 14.257–14.576 | 0.319 |

## Crash

One or two pieces of sheet steel fall on a path. The game uses these for vehicles and street fixtures.

| Take | Recording | Source range (s) | Clip (s) |
| --- | --- | ---: | ---: |
| 1 | [1776 · Fall 2 sheet steel bars #1](https://bigsoundbank.com/fall-2-sheet-steel-bars-1-s1776.html) | 0.029–1.011 | 0.862 |
| 2 | [1777 · Fall 2 sheet steel bars #2](https://bigsoundbank.com/fall-2-sheet-steel-bars-2-s1777.html) | 0.039–0.737 | 0.579 |
| 3 | [1778 · Fall 2 sheet steel bars #3](https://bigsoundbank.com/fall-2-sheet-steel-bars-3-s1778.html) | 0.072–0.482 | 0.398 |
| 4 | [1771 · Falling sheet steel bar #1](https://bigsoundbank.com/falling-sheet-steel-bar-1-s1771.html) | 0.040–0.452 | 0.406 |

## Rebuild

Use the Ogg files from the [download list](../pipeline/sfx-downloads.tsv). Save the 11 numbered originals as `raw/sfx/x/bsb-NNNN.ogg`. The [edit list](../pipeline/sfx-sources.json) pins their SHA-256 digests, start times, lengths and gain settings. The builder validates the originals for each effect before writing its variants. It trims silence and fades the edges, so playback durations differ from source ranges.

```sh
node pipeline/sfx.mjs debris glass breach crash
npm run smoke -- tests/recordings.spec.ts
npm run test:mix
```

Each format contains about 7.66 seconds of 48 kHz mono audio, or 1.40 MiB of decoded 32-bit samples. The two compressed formats together use about 132 KiB. Chromium decoded all 16 takes in both WebM/Opus and MP3. The scripted 24-second mix measured −15.9 LUFS and −1.6 dB true peak before and after the change. This mix check excludes the streamed ambience.
