# Fire alarms, church bells and the Grackle siren

Each effect has three independent recordings. BigSoundBank publishes all nine under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The recordings supply the sound of the equipment. They do not document particular Austin buildings or vehicles.

| Loop | Recording | Recordist | Capture | Source start (s) | Loop (s) |
| --- | --- | --- | --- | ---: | ---: |
| `alarm-1` | [1925 · Industrial doorbell #5](https://bigsoundbank.com/industrial-doorbell-5-s1925.html) | Joseph Sardin | Indoor industrial bell | 2.960 | 1.691 |
| `alarm-2` | [2249 · Fire Alarm: Communities #3](https://bigsoundbank.com/fire-alarm-communities-3-s2249.html) | Joseph Sardin | Indoor fire alarm | 1.331 | 1.468 |
| `alarm-3` | [3411 · Evacuation Alarm #1](https://bigsoundbank.com/evacuation-alarm-1-s3411.html) | Axeline T. | Indoor concert hall evacuation alarm without the announcement | 1.586 | 2.040 |
| `bells-1` | [0829 · 4 church bells](https://bigsoundbank.com/4-church-bells-s0829.html) | Joseph Sardin | Four church bells outdoors | 14.657 | 3.490 |
| `bells-2` | [0830 · 1 church bell](https://bigsoundbank.com/1-church-bell-s0830.html) | Joseph Sardin | One church bell outdoors | 14.631 | 2.128 |
| `bells-3` | [0994 · Church Bells 10 Hours](https://bigsoundbank.com/church-bells-10-hours-s0994.html) | Joseph Sardin | Clock chimes outdoors in Illiers-Combray | 8.740 | 4.020 |
| `siren-1` | [3259 · National Alert Signal](https://bigsoundbank.com/national-alert-signal-s3259.html) | Joseph Sardin | Civil alert siren outdoors, edited by the recordist | 13.251 | 6.678 |
| `siren-2` | [3171 · Megaphone, alarm #6](https://bigsoundbank.com/megaphone-alarm-6-s3171.html) | Joseph Sardin | Electric megaphone outdoors | 0.810 | 4.170 |
| `siren-3` | [1464 · 2 Ton Siren](https://bigsoundbank.com/ambulance-siren-2-s1464.html) | Joseph Sardin | Two-tone ambulance horn outdoors with the engine off | 0.712 | 1.002 |

The three bell recordings used a Tascam DR-40 and Sennheiser ME66. The industrial bell used a Sound Devices MixPre-3 with a Neumann KM184. The sirens used a MixPre-3 with an ME66. Sardin built the civil alert sequence from his [field recording in Rémalard](https://bigsoundbank.com/national-alert-signal-remalard-61-s3257.html). Only one take uses that sequence.

## Rebuild and check playback

Save the original Ogg files from the [download list](../pipeline/sfx-downloads.tsv) under `raw/sfx/x/` using the listed filenames. The [edit list](../pipeline/sfx-sources.json) pins each original by SHA-256. The encoder checks the file, cuts the passage and blends the tail into the head. The crossfades last 120 ms for alarms, 360 ms for bells and 105 ms for sirens. The short attack and release keep both ends quiet even if a decoder trims part of an Opus packet.

```sh
node pipeline/sfx.mjs alarm bells siren
npm run smoke -- tests/recordings.spec.ts
npm run test:mix
```

The two formats together use 418,237 bytes. Loading one format takes about 4.89 MiB as 48 kHz mono, down from 5.54 MiB. FFmpeg measured integrated loudness between −15.2 and −14.9 LUFS for the alarms, −18.3 and −16.8 LUFS for bells and −17.4 and −17.3 LUFS for sirens. The loudest decoded true peak was −1.1 dBTP.

To check the joins, decode each file with Chromium's Web Audio API at 44.1 and 48 kHz. Loop the buffer for exactly three cycles in an `OfflineAudioContext`. At each wrap compare the last sample with the first and the RMS levels of the adjacent 35 ms windows. Across all 36 cases, the largest step measured −43 dBFS and the levels differed by at most 2.1 dB. Each cycle reproduced the same samples.
