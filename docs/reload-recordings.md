# Recorded reloads

Five sound groups use 21 separate takes. The game chooses a random starting take and then cycles through the group. Menu feedback shares the magazine, pump and shell sounds. The clips also stand in for similar actions on other weapons, so their source models do not identify the player's weapon.

## Original recordings

The four Freesound pages below identify the physical source, recording equipment and [CC0 license](https://creativecommons.org/publicdomain/zero/1.0/). NoonerBear recorded a Taurus G2c indoors with a Blue Yeti and cleaned up the tracks in Audacity. AugustSandberg recorded a PA08 pump shotgun indoors in stereo at 96 kHz and 24 bits with a Sony PCM-M10. The edits use their public high quality MP3 previews.

| Sound group | Freesound recording | Excerpts, in seconds from the start of the preview |
| --- | --- | --- |
| Magazine removal | [NoonerBear, Magazine Release](https://freesound.org/people/NoonerBear/sounds/589845/) | 0.070–0.290, 2.780–3.140, 6.390–6.640, 9.020–9.290 |
| Magazine insertion | [NoonerBear, Magazine Release](https://freesound.org/people/NoonerBear/sounds/589845/) | 1.590–1.840, 4.715–5.090, 8.180–8.490, 10.640–11.160 |
| Magazine insertion, fifth take | [NoonerBear, Misc. Foley](https://freesound.org/people/NoonerBear/sounds/589844/) | 0.445–0.875 |
| Slide | [NoonerBear, Slide Racking](https://freesound.org/people/NoonerBear/sounds/589849/) | 0.060–0.534, 3.270–3.750, 10.030–10.490, 15.380–15.780 |
| Pump | [AugustSandberg, Pump Action Shotgun Reload](https://freesound.org/people/AugustSandberg/sounds/508746/) | 1.400–1.830, 2.410–2.844, 2.850–3.240, 3.290–3.750 |
| Shells | [AugustSandberg, Pump Action Shotgun Reload](https://freesound.org/people/AugustSandberg/sounds/508746/) | 7.415–8.150, 9.870–10.475, 11.960–12.710, 13.790–14.625 |

The release recording includes both halves of each magazine change. The shell and pump excerpts come from different portions of the same take. The labels describe the audible actions in the edits. The authors do not provide individual event timestamps.

## Rebuild and verification

Save the four MP3 previews from the [download list](../pipeline/sfx-downloads.tsv) under `raw/sfx/x/`. The [edit list](../pipeline/sfx-sources.json) pins each input by SHA-256. Original files stay outside the repository and the game makes no requests to Freesound.

```sh
node pipeline/sfx.mjs mag-out mag-in rack pump shell
node --import tsx --test tests/flight-recordings.test.ts tests/audio-clock.test.ts
npm run test:soundwalk
```

The builder uses mono at 48 kHz with high and low passes at 115 Hz and 14.5 kHz. The pump and shell groups use a look-ahead limiter to bring quieter mechanical detail up behind the loudest impacts. The edits preserve the original event schedule, playback speeds and volume controls. The pump takes run 0.28–0.32 seconds. The shell takes run 0.52–0.74 seconds.

These five groups total 63,499 bytes of WebM/Opus and 92,169 bytes of MP3. A single decoded set occupies 1,420,192 bytes at 48 kHz before any codec padding, about 0.20 MiB more than the previous set.
