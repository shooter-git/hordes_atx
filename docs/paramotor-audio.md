# Paramotor sound

With the throttle open, two recordings of powered paragliders play together. The higher buzz and the lower propeller beat rise with the square root of the power setting. Full throttle plays both at the recorded speed. Releasing the throttle fades both loops while the wind follows airspeed through the glide. The engine also fades with distance and obstruction for observers. Boarding the open rig uses a short equipment rattle.

## Recordings

Both sources are marked [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The complete recordings stay out of the build and repository. The game never contacts their hosts.

* **Engine and propeller.** [Powered paraglider October 2026](https://freesound.org/people/kvgarlic/sounds/874504/) by kvgarlic, recorded outdoors in southern Illinois on October 9, 2026 with a Sony PCM D100. The input is the public [high quality MP3 preview](https://cdn.freesound.org/previews/874/874504_1050391-hq.mp3). The two excerpts come from separate passes at a flying event. Each includes the entire rig. The edits emphasize different frequency bands to approximate the pilot's perspective. There is no verified match to a particular engine model or onboard microphone position.
* **Airflow.** [Strong Wind in a Village](https://bigsoundbank.com/strong-wind-in-a-village-s0625.html) by Joseph Sardin, BigSoundBank 0625. This is a separate, brighter edit of the field recording used for city wind. The short loop is decoded into memory so airflow continues even when the browser cannot start a background media stream.

| Key | Input interval in seconds | Passband in Hz | Crossfade | Finished loop |
| --- | ---: | ---: | ---: | ---: |
| wing-motor | 31.91–36.88 | 109–4150 | 0.52 s | 4.45 s |
| wing-prop | 114.38–118.27 | 61–955 | 0.46 s | 3.43 s |
| wing-wind | 56.74–63.15 | 340–5100 | 0.91 s | 5.50 s |

## Rebuild and verify

Place the two entries from [the source list](../pipeline/sfx-downloads.tsv) in `raw/sfx/x/` with the names below. The [edit list](../pipeline/sfx-sources.json) pins the SHA-256 of each input. The builder checks these digests before overwriting the corresponding clips.

| Local input | SHA-256 |
| --- | --- |
| fs-874504.mp3 | `2f24f91f5bc305404b1dca2d0de35a5439fa268f5f2c6afe45941cc6f8f4e6cf` |
| bsb-0625.ogg | `35e2aff744da4a575401e552e9f9a8d4e74d71bef521de87daa51666feade2d8` |

```sh
node pipeline/sfx.mjs wing-motor wing-prop wing-wind
node --import tsx --test tests/flight-recordings.test.ts tests/offline.test.ts
npm run build
npm run smoke -- tests/paramotor-audio.spec.ts
```

The service worker caches all six files, covering WebM/Opus and MP3. The three decoded buffers together occupy about 2.45 MiB at 48 kHz mono. They use the effects slider. The mixer still generates the musical horde pulse and victory chord on the separate music bus. No runtime oscillator or generated waveform supplies a sound effect. The bank test checks the packaged variants and both formats. Browser checks render takeoff power, cruise, a silent motor in a windy glide and a stop, with music muted. They also force the three Opus decodes to fail together and check that each retries its own MP3. These checks measure the digital mix, independent of phone speakers.
