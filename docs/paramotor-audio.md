# Paramotor sound

With the throttle open, two powered paraglider excerpts play together. The higher buzz and the lower propeller beat rise with the square root of the power setting. Full throttle plays both at the recorded speed. Releasing the throttle fades both loops while the wind follows airspeed through the glide. The engine also fades with distance and obstruction for observers. Boarding the open rig uses a short equipment rattle.

## Recordings

All four sources are marked [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The complete recordings stay out of the build and repository. The game never contacts their hosts.

* **Engine and propeller.** [Powered paraglider October 2026](https://freesound.org/people/kvgarlic/sounds/874504/) by kvgarlic, recorded outdoors in southern Illinois on October 9, 2026 with a Sony PCM D100. The input is the public [high quality MP3 preview](https://cdn.freesound.org/previews/874/874504_1050391-hq.mp3). The six nonoverlapping excerpts come from a flying event. Each includes the entire rig. The edits emphasize different frequency bands to approximate the pilot's perspective. There is no verified match to a particular engine model or onboard microphone position.
* **Airflow.** Strong Wind and Trees [1](https://bigsoundbank.com/strong-wind-and-trees-1-s1450.html), [2](https://bigsoundbank.com/strong-wind-and-trees-2-s1451.html), [3](https://bigsoundbank.com/strong-wind-and-trees-3-s1452.html) by Joseph Sardin, BigSoundBank 1450–1452. These are three separate ground recordings from storm Miguel in France. The selected windows give the glide a broad wind sound without audible voices, animals or gate rattle. The city ambience retains its own separate wind bed.

Each layer cycles through its three takes from a random start when that layer restarts. Continuous playback stays on one take to avoid abrupt changes in engine speed. The edits target −16 dBFS RMS for the two power layers and −18 dBFS for wind before encoding.

| Key | Input interval in seconds | Passband in Hz | Crossfade | Finished loop |
| --- | ---: | ---: | ---: | ---: |
| wing-motor-1 | 31.91–36.88 | 109–4150 | 0.52 s | 4.45 s |
| wing-motor-2 | 40.20–44.82 | 109–4150 | 0.52 s | 4.10 s |
| wing-motor-3 | 149.13–152.90 | 109–4150 | 0.52 s | 3.25 s |
| wing-prop-1 | 114.38–118.27 | 61–955 | 0.46 s | 3.43 s |
| wing-prop-2 | 165.10–169.89 | 61–955 | 0.46 s | 4.33 s |
| wing-prop-3 | 229.10–232.99 | 61–955 | 0.46 s | 3.43 s |
| wing-wind-1 | 59.00–64.93 | 340–5100 | 0.91 s | 5.02 s |
| wing-wind-2 | 133.10–138.91 | 340–5100 | 0.91 s | 4.90 s |
| wing-wind-3 | 45.12–49.00 | 340–5100 | 0.91 s | 2.97 s |

## Rebuild and verify

Place the four entries from [the source list](../pipeline/sfx-downloads.tsv) in `raw/sfx/x/` with the names below. The [edit list](../pipeline/sfx-sources.json) pins each SHA-256 hash. The builder checks the hashes before overwriting the corresponding clips.

| Local input | SHA-256 |
| --- | --- |
| fs-874504.mp3 | `2f24f91f5bc305404b1dca2d0de35a5439fa268f5f2c6afe45941cc6f8f4e6cf` |
| bsb-1450.ogg | `936a903900286203de4c1daca1f650b87ffd7b9c9c8c1e5f8ffd0c66e0639b6a` |
| bsb-1451.ogg | `54b0797992561fbb41e60186303efbc23a76d69eb31a006e1a003b5fe39d3ff8` |
| bsb-1452.ogg | `73a867566d9f3300c7cf9277174140a8b6822b6cd35211d85b729bcd7772439c` |

```sh
node pipeline/sfx.mjs wing-motor wing-prop wing-wind
node --import tsx --test tests/flight-recordings.test.ts tests/offline.test.ts
npm run build
npm run smoke -- tests/paramotor-audio.spec.ts
```

The service worker caches all 18 files, covering WebM/Opus and MP3. The nine decoded buffers together occupy about 6.57 MiB at 48 kHz mono. They use the effects slider. The mixer still generates the musical horde pulse and victory chord on the separate music bus. No runtime oscillator or generated waveform supplies a sound effect. The bank test checks the packaged variants and both formats. Browser checks render three starts per codec and verify that each layer uses all three takes. Each cycle measures takeoff power, cruise, a silent motor in a windy glide and a stop, with music muted. They also force the three Opus decodes to fail together and check that each retries its own MP3. These checks measure the digital mix, independent of phone speakers.
