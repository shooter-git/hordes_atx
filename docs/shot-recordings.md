# Recorded shots and explosions

The mixer rotates through 17 clips across five groups. Each group starts at a random take. All sources below carry [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The contributors identify what they recorded. Some of those sounds stand in for other actions in the game.

## Revolver

The two original Smith & Wesson 642 reports and two more from a Ruger Single Six come from [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library), recorded by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney. The WAV metadata identifies the models and the near stereo microphone perspective. There are two different reports per source file. No second microphone angle counts as an additional shot.

| File in the prepared archive | Excerpts in seconds |
| --- | --- |
| Smith & Wesson 642/V_27P.wav | 0.770–1.670 and 6.180–7.080 |
| Ruger Single Six/S_14P.wav | 0.630–1.210 and 5.420–6.000 |

## Bow and nail gun

- Crossbow and compound bow share four releases. Joseph Sardin's [Archery](https://bigsoundbank.com/archery-s0549.html) provides the two original takes. [Longbow Release 1](https://freesound.org/people/saturdaysoundguy/sounds/394178/) by saturdaysoundguy was recorded with a Rode NTG-3 and Zoom F4. [Arrow Shoot Single 03](https://freesound.org/people/JoeDinesSound/sounds/534940/) by JoeDinesSound was recorded outdoors with a Rode shotgun microphone and Zoom H4N. The latter excerpt ends before the separate impact.
- The nail gun uses the first 92 ms of [Nail Gun Shoot and Wind Down](https://freesound.org/people/NinjaSharkStudios/sounds/712890/) by NinjaSharkStudios, leaving out the long motor tail. Two mechanical substitutes complete the rotation. They are Joseph Sardin's original [Stapler on wood](https://bigsoundbank.com/stapler-on-wood-s1580.html) and a shot from [Staple Gun Into Wood](https://freesound.org/people/shelbyshark/sounds/501177/) by shelbyshark. The cut at 4.320–4.463 seconds avoids the spoken introduction. The group is band-limited to tame sharp peaks after encoding.

## Blast and echo

The sharp attacks come from Joseph Sardin's outdoor recordings of an agricultural bird scarer at roughly [10 m](https://bigsoundbank.com/explosion-2-s1808.html), [150 m](https://bigsoundbank.com/explosion-1-s1807.html) and [250 m](https://bigsoundbank.com/explosion-far-away-2-s1806.html). The latter adds a third attack from the same recording setup, a Sennheiser ME66 and Sound Devices MixPre-3.

The rolling tail uses separate recordings. They are Sardin's [distant bird scarer](https://bigsoundbank.com/explosion-far-away-s1023.html), [a New Year's Eve report](https://freesound.org/people/Garuda1982/sounds/613560/) recorded with a Sony PCM-D100 in Leipzig by Garuda1982, and [distant fireworks](https://freesound.org/people/unfa/sounds/613669/) recorded with a Zoom H2 in Warsaw by unfa. These are environmental recordings used to suggest a blast in the game.

## Rebuild

The [download list](../pipeline/sfx-downloads.tsv) identifies the BigSoundBank files and public high quality Freesound previews. Use the [sound build instructions](sound.md) for the separate firearm archive. The [edit list](../pipeline/sfx-sources.json) pins each input by SHA-256, including the extracted WAVs. The builder checks the original files locally. Only the short mono edits ship.

```sh
node pipeline/sfx.mjs shot-revolver shot-crossbow shot-nail explosion boom
node --import tsx --test tests/flight-recordings.test.ts tests/audio-clock.test.ts
npm run test:soundwalk
```

The five groups total 59,591 bytes in WebM/Opus and 68,445 bytes in MP3. At 48 kHz the decoded buffers occupy 1,685,984 bytes before codec padding, about 0.95 MiB more than the earlier set. The three boom tails have similar peak 75 ms RMS levels, within 0.3 dB across both formats.
