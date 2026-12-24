# Impact recordings

Each of these effects cycles through four takes, starting with a randomly chosen take. The debris, glass and breach takes are recordings by Joseph Sardin, released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Each link opens the publisher's page with the individual license and recording conditions. These sounds serve as foley for events in the game.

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

Cars crashing, recorded for film, from the effects libraries of the USC School of Cinematic Arts and Sunset Editorial. The Internet Archive's own staff account published them, each item marked [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

How hard a crash was, 0 to 1, comes with it from the game (`struck` in `src/sim.ts`, full at 18 m/s). Below 0.42 it is a bump: a dented wing or a scrape. Above, a wreck with a bump under it, louder the faster. Big vehicles play lower, small ones higher, and what has no bodywork only bumps.

| Take | Recording | Source range (s) | Clip (s) |
| --- | --- | ---: | ---: |
| 1 | [Heavy automobile crash](https://archive.org/details/SSE_Library_VEHICLES) | 0.290–1.990 | 1.70 |
| 2 | [Big auto car crash with glass](https://archive.org/details/SSE_Library_DESTRUCTION) | 0.030–1.630 | 1.61 |
| 3 | [Heavy short car crash](https://archive.org/details/SSE_Library_VEHICLES) | 0.280–1.730 | 1.49 |
| 4 | [Car Crashes; four versions](https://archive.org/details/SSE_Library_METAL) | 0.480–2.230 | 1.75 |

## Bump

| Take | Recording | Source range (s) | Clip (s) |
| --- | --- | ---: | ---: |
| 1 | [Car crash sweetener; sideswiping fender](https://archive.org/details/SSE_Library_METAL) | 0.000–0.600 | 0.62 |
| 2 | [Car crash sweetener; sideswiping fender](https://archive.org/details/SSE_Library_METAL) | 1.130–1.930 | 0.82 |
| 3 | [Car crash metal sweetener](https://archive.org/details/SSE_Library_METAL) | 0.480–1.230 | 0.79 |
| 4 | [Two cars crash foley; good metallic bump](https://archive.org/details/SSE_Library_METAL) | 0.060–1.010 | 0.98 |

## Street furniture

Bins, booths and signs knocked over.

| Take | Recording | Source range (s) | Clip (s) |
| --- | --- | ---: | ---: |
| 1 | [Car hits two phone booths; metal & glass](https://archive.org/details/SSE_Library_DESTRUCTION) | 2.820–3.570 | 0.79 |
| 2 | [Car hits two phone booths; metal & glass](https://archive.org/details/SSE_Library_DESTRUCTION) | 3.680–4.480 | 0.84 |
| 3 | [Car in; breaks; hits trash can](https://archive.org/details/SSE_Library_DESTRUCTION) | 1.940–2.790 | 0.89 |
| 4 | [Garbage Cans](https://archive.org/details/GOLD_TAPE_26_Crashes) | 7.330–8.180 | 0.89 |

## Rebuild

Use the files in the [download list](../pipeline/sfx-downloads.tsv). Save each under `raw/sfx/x/` with the name listed there. The [edit list](../pipeline/sfx-sources.json) pins their SHA-256 digests, start times, lengths and gain settings. The builder validates the originals for each effect before writing its variants. It trims silence and fades the edges, so playback durations differ from source ranges.

```sh
node pipeline/sfx.mjs debris glass breach crash crash-bump crash-scrap
npm run smoke -- tests/recordings.spec.ts
npm run test:mix
```

The recordings and peaks tests decode every take in both formats and check that close blasts stay below full scale.
