# Car alarm lures

Each new car alarm picks the next of three recordings after a random first choice. A running alarm keeps the same recording, even when the game sends another pulse to refresh it. The three rhythms are a quick street horn, a long single-note blast and a short blast with parking garage reflections. The takes rotate independently of the car model and location.

## Recording sources

All three contributors marked their uploads [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The local inputs are the public high quality MP3 previews on Freesound. These are older field recordings, with no claim of an Austin origin. No original recording ships in full. The game requests only the edited clips from its own installation.

| Take | Recording and license page | Source interval | Output duration | Horn pulses |
| --- | --- | ---: | ---: | ---: |
| 1 | [soundingoffagain, caralarm.wav](https://freesound.org/people/soundingoffagain/sounds/150981/), night in Richmond, Virginia | 1.500–6.052 s | 4.502 s | 9 |
| 2 | [guitarguy1985, horn.wav](https://freesound.org/people/guitarguy1985/sounds/54086/), Honda Civic outdoors | 1.280–4.410 s | 3.080 s | 2 |
| 3 | [erkanozan, Car Alarm in Parking Structure.wav](https://freesound.org/people/erkanozan/sounds/51747/), garage reflections | 0.506–2.536 s | 1.980 s | 3 |

The [download list](../pipeline/sfx-downloads.tsv) gives each source URL and byte count. Before encoding, the builder checks the three SHA-256 digests pinned in the [edit list](../pipeline/sfx-sources.json).

| Input in `raw/sfx/x/` | SHA-256 |
| --- | --- |
| fs-150981.mp3 | `c8aff490ff6068f1fac31df7c9d52c6e7d31ece666aab3753315be5a8e263556` |
| fs-54086.mp3 | `223f0ad0d7f5eb211268f70f72201e013a5fec6ed53aea9f523b6bf66073d594` |
| fs-51747.mp3 | `a01e37982fe81015823f4c6a8a4eee00ecc1fb743e0ab8118a763046c4113d98` |

## Editing and verification

Each loop spans a whole number of horn pulses. The 50 ms crossfade sits in the pause. A low trim threshold retains the quiet interval at the end of the Civic recording, preserving its 1.54 s cadence. High and low passes at 180 and 4,300 Hz reduce rumble and hiss. The builder normalizes each clip to −20 dBFS RMS, then applies −1.5, −4.8 and −1.7 dB respectively. The long higher-pitched note needed the largest reduction.

The outgoing alarm measured −20.4 LUFS in Opus. The new Opus takes each measured −20.4 LUFS and the MP3s measured −20.4, −20.4 and −20.3 LUFS with FFmpeg's integrated EBU R128 meter. Those are measurements of the decoded files before the mixer's distance and obstruction effects.

To rebuild with the three inputs present and check both formats locally, run

```sh
node pipeline/sfx.mjs car-alarm
for clip in public/sfx/car-alarm-*.*; do
  ffmpeg -hide_banner -i "$clip" -af ebur128=peak=true -f null -
done
npm run build
npm run smoke -- tests/car-alarm.spec.ts
```

The browser check decodes the six files and measures level, pulse count and timing, including the gap from the final blast to the first one on the next repeat. Chromium decoded the MP3s at the edited durations. The tested desktop WebKit decoder retained 34–40 ms of MP3 padding at the quiet join. The check bounds this separately. The three mono buffers occupy 1,835,904 bytes at 48 kHz before decoder padding.

## Horns

A horn a driver holds (`src/horns.ts`) is one steady note taken from two of the recordings above, looped for as long as it is held.

| Take | From | Source interval | One round | Used by |
| --- | --- | ---: | ---: | --- |
| 1 | guitarguy1985, horn.wav, start of the first blast | 0.190–0.336 s | 7,031 samples | Sedan, police cruiser; bus and fire truck, slowed |
| 2 | soundingoffagain, caralarm.wav | 0.170–0.310 s | 6,742 samples | Electric cars; golf cart, raised |
| 3 | guitarguy1985, horn.wav, end of the same blast | 0.560–0.701 s | 6,751 samples | Pickup, trooper; bus, fire truck and pontoon boat, slowed |

The alarms use other blasts of both recordings. Each interval was picked where the note comes round in step with itself, so a 20 ms straight crossfade joins it without a dip. The builder writes it several times over (`note` in the edit list). The game loops a whole number of rounds from half a second into the clip. That keeps clear of the ends that an encoder blurs, the padding an MP3 adds, and two samples Chrome drops a third of a second into a WebM. A bus and a fire truck sound two notes together, lowered, as an air horn does. The filters are the alarms'.

`node pipeline/sfx.mjs horn` rebuilds them, and `npm run smoke -- tests/horns.spec.ts` checks that both formats still come round in step.
