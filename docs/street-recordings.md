# Howler calls, car doors, menu clicks and blade impacts

Each group has three distinct recorded events. The BigSoundBank pages below listed [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) when checked on 20 December 2026. Joseph Sardin and Axeline T. recorded the deer calls. Joseph Sardin made the other recordings. The times refer to the downloaded Ogg Vorbis files before trimming and fades.

## Howler

The whistles are rut calls of sika deer recorded in the forest of the Château de Rambouillet, France, on 12 October 2026. The first and third whistles in recording 3617 supply two separate calls.

| Slot | Recording | Source seconds | Capture |
| --- | --- | --- | --- |
| 1 | [3618 · Sika deer rut call #2](https://bigsoundbank.com/sika-deer-rut-call-2-s3618.html) | 1.500–6.500 | Sound Devices MixPre-3, Telinga and Clippy EM272Z1 |
| 2 | [3617 · Sika deer rut call #1](https://bigsoundbank.com/sika-deer-rut-call-1-s3617.html) | 0.300–2.500 | Zoom H4e |
| 3 | [3617 · Sika deer rut call #1](https://bigsoundbank.com/sika-deer-rut-call-1-s3617.html) | 4.361–6.381 | Zoom H4e |

## Car doors

Each cut isolates one closure heard from outside the vehicle. All three recordings used a Sound Devices MixPre-3 and Sennheiser ME66 outdoors.

| Slot | Recording | Source seconds | Vehicle |
| --- | --- | --- | --- |
| 1 | [1524 · Car door #3](https://bigsoundbank.com/car-door-3-s1524.html) | 2.380–2.830 | Peugeot 107 |
| 2 | [1526 · Car door #4](https://bigsoundbank.com/car-door-4-s1526.html) | 3.250–3.750 | Peugeot 107 |
| 3 | [1276 · Car door #2](https://bigsoundbank.com/car-door-2-s1276.html) | 10.492–10.972 | Kia Carnival |

## Menu clicks

Each click includes one press and release. The second cut ends before the next press. All three studio recordings used a Sound Devices MixPre-3 and Røde NT5.

| Slot | Recording | Source seconds |
| --- | --- | --- |
| 1 | [1735 · Raspberry Mouse, Single Click](https://bigsoundbank.com/raspberry-mouse-single-click-s1735.html) | Whole file |
| 2 | [1737 · Raspberry mouse, double click #2](https://bigsoundbank.com/raspberry-mouse-double-click-2-s1737.html) | 0.036–0.258 |
| 3 | [1742 · Apple Magic Mouse, Single Click](https://bigsoundbank.com/apple-magic-mouse-simple-clic-s1742.html) | Whole file |

## Blade impacts

A short peak limiter brings out the body of the impacts. The original sword effect has a gain adjustment to keep its loudness close to the previous mix. The second slot replaces a cut from [2582 · Gore (zucchini) #1](https://bigsoundbank.com/gore-zucchini-1-s2582.html) that shared an impact with the flesh hit. That recording remains in the flesh group alone.

| Slot | Recording | Source seconds | Capture |
| --- | --- | --- | --- |
| 1 | [0127 · Sword That Cuts](https://bigsoundbank.com/sword-that-cuts-s0127.html) | Whole file | Studio foley of a sword cutting soft material |
| 2 | [2586 · Gore (zucchini) #5](https://bigsoundbank.com/gore-zucchini-5-s2586.html) | 0.313–0.782 | Indoor zucchini foley |
| 3 | [2068 · Cutting board, zucchini #1](https://bigsoundbank.com/cutting-board-zucchini-1-s2068.html) | 0.306–1.032 | Knife cutting zucchini on wood, studio, Sound Devices MixPre-3 and Neumann KM184 |

## Rebuild and playback

Save the eleven active originals from the [download list](../pipeline/sfx-downloads.tsv) in `raw/sfx/x/`. Run `node pipeline/sfx.mjs howl car-door ui-click hit-blade`. The builder checks the SHA-256 values in the [manifest](../pipeline/sfx-sources.json) before encoding each group.

The twelve mono 48 kHz clips use 86,566 bytes as Opus WebM or 98,148 bytes as MP3. Decoding one set takes about 2.14 MiB at 48 kHz. Each group's mean integrated loudness stayed within 0.4 LU of its previous mix in each format. The FFmpeg EBU R128 measurement padded sounds shorter than 400 milliseconds with silence for measurement only.

Chromium decoded all 24 files. The game mixer rendered a menu hover, car entry, blade hit and Howler call with Opus, MP3 and a forced Opus decode error followed by MP3 recovery.
