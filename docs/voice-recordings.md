# Zombie and player voices

Six attack snarls, four death calls and five player pain reactions play as short one-shots. Eighteen more sounds tell a player that an attack is coming, landing or missing ([below](#attacks)). The first fourteen cuts below replace the [ArcadeParty voice pack](https://opengameart.org/content/zombie-skeleton-monster-voice-effects). That pack is CC0, but its page and WAV metadata did not establish how the sounds were made. The fifth player cry is unchanged.

## Recordings

The five source pages indicated [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) when checked on 20 December 2026. The recording descriptions come from the contributors. The Freesound inputs are the public high-quality MP3 previews. The BigSoundBank inputs are the Ogg Vorbis downloads.

- Halgrimm, [not quite human grunts 1](https://freesound.org/people/Halgrimm/sounds/218893/) and [human grunts 2](https://freesound.org/people/Halgrimm/sounds/218894/), 13 February 2014. The performer identifies both as his own combat grunts. He describes the creature voice as altered without specifying the processing.
- soykevin, [Zombie Attack](https://freesound.org/people/soykevin/sounds/213509/), 9 January 2014. The contributor describes recording an imitation of a zombie attacking and feeding. The short rasps and the falling snarl come from separate intervals of that performance.
- Joseph Sardin, [Zombie #4](https://bigsoundbank.com/zombie-4-s2109.html). The studio sheet lists a Neumann KM184 and Sound Devices MixPre-3 and describes the growls as free of effects. This is a different recording from the ambient zombie growls.
- Dorian Clair, [Cry of Pain](https://bigsoundbank.com/cry-of-pain-s2361.html). The existing male cry remains in player slot five.

## Cut list

Times are seconds in the downloaded inputs. Intervals for each cue follow game variant order. The edits use separate, non-overlapping intervals within each recording.

| Cue | Slot | Input | Start to end |
| --- | --- | --- | --- |
| Zombie attack | 1 | fs-218893.mp3 | 1.850–2.195 |
| | 2 | fs-213509.mp3 | 5.607–5.994 |
| | 3 | fs-218893.mp3 | 10.971–11.290 |
| | 4 | fs-213509.mp3 | 1.154–1.529 |
| | 5 | bsb-2109.ogg | 3.537–3.935 |
| | 6 | fs-213509.mp3 | 6.241–6.652 |
| Zombie death | 1 | bsb-2109.ogg | 0.000–0.711 |
| | 2 | fs-218893.mp3 | 5.931–6.655 |
| | 3 | fs-213509.mp3 | 4.608–5.320 |
| | 4 | fs-218893.mp3 | 7.695–8.553 |
| Player hurt | 1 | fs-218894.mp3 | 0.000–0.559 |
| | 2 | fs-218894.mp3 | 9.175–9.536 |
| | 3 | fs-218894.mp3 | 4.050–4.525 |
| | 4 | fs-218894.mp3 | 6.114–6.736 |
| | 5 | bsb-2361.ogg | Whole input |

The zombie filters reduce low rumble and soften harsh upper frequencies. Attack calls use mild limiting. Death calls run at 114 percent speed to keep the falling vocal close to the body impact. Player reactions run at the recorded speed. The game applies its own positional mix and enemy-specific playback rates.

Download the five files in the [source list](../pipeline/sfx-downloads.tsv) into `raw/sfx/x/` using the filenames above. Run `node pipeline/sfx.mjs zombie-attack zombie-death player-hurt`. The builder checks SHA-256 digests in the [manifest](../pipeline/sfx-sources.json) before encoding each group.

## Playback checks

The fifteen mono 48 kHz sounds total 55,204 bytes in Opus WebM or 66,603 bytes in MP3. Decoding one set to 48 kHz floats takes about 1.32 MiB. Mean integrated loudness for each group in each format stayed within 0.4 LU of the prior mix. The FFmpeg EBU R128 check padded sounds shorter than 400 milliseconds with silence for measurement only.

Chromium decoded all thirty files. The game mixer rendered an attack, a death and a hit on the player with Opus, MP3 and an induced Opus decode failure that triggered MP3 recovery.

## Attacks

An attack has a warning, a blow and a miss, each with its own recordings. All five source pages showed [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) when checked on 24 December 2026. The inputs are the public high-quality MP3 previews. What each contributor says of the recording:

- haratman, [Zombie Pack(Clean Record)](https://freesound.org/people/haratman/sounds/393749/): a pack of zombie voices, titled as a clean recording.
- lolamadeus, [Zombie Vocals - Grunts.wav](https://freesound.org/people/lolamadeus/sounds/181068/): their own grunts, made as a layer for a zombie's attacks.
- MrPokephile, [Zombie Flesh Bites](https://freesound.org/people/MrPokephile/sounds/155973/): a bag of candy worked in front of a Blue Yeti.
- LucasDuff, [Teeth Snapping.mp3](https://freesound.org/people/LucasDuff/sounds/527489/): chomping at the microphone, for zombies that bite at people and miss.
- Wigglesworth, [Jaw or teeth bite at air](https://freesound.org/people/Wigglesworth/sounds/830093/).

| Cue | Heard | Slot | Input | Start to end |
| --- | --- | --- | --- | --- |
| `zombie-snarl` | As the wind-up begins | 1 | fs-393749.mp3 | 0.490–1.140 |
| | | 2 | fs-393749.mp3 | 2.020–2.620 |
| | | 3 | fs-393749.mp3 | 5.510–6.120 |
| | | 4 | fs-393749.mp3 | 14.520–15.090 |
| | | 5 | fs-393749.mp3 | 17.630–18.020 |
| | | 6 | fs-393749.mp3 | 20.730–21.270 |
| `zombie-heave` | As a heavy lifts its fists | 1 | fs-181068.mp3 | 14.590–15.050 |
| | | 2 | fs-181068.mp3 | 17.670–18.190 |
| | | 3 | fs-181068.mp3 | 19.890–20.370 |
| | | 4 | fs-181068.mp3 | 21.940–22.440 |
| `zombie-maul` | As a blow lands on someone | 1 | fs-155973.mp3 | 0.170–0.520 |
| | | 2 | fs-155973.mp3 | 1.950–2.220 |
| | | 3 | fs-155973.mp3 | 4.820–5.160 |
| | | 4 | fs-155973.mp3 | 10.710–11.080 |
| `zombie-snap` | As a blow meets nothing | 1 | fs-527489.mp3 | 3.200–3.330 |
| | | 2 | fs-527489.mp3 | 3.670–3.800 |
| | | 3 | fs-527489.mp3 | 5.965–6.095 |
| | | 4 | fs-830093.mp3 | 9.065–9.200 |

The edits filter low rumble and harsh highs, limit all but the snaps and fade the ends. The rush of the arm is the game's own `swing`, and bodywork under a fist is `crash-bump`. How they are placed and limited is in [sound.md](sound.md). The eighteen sounds total 128,915 bytes in both formats. Rebuild them with `node pipeline/sfx.mjs zombie-snarl zombie-heave zombie-maul zombie-snap`.

## Special infected

What the five [rare creatures](creatures.md) sound like as they draw back for a blow, beside their voices. The nine source pages showed [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) when checked on 24 December 2026.

- Karma-Ron, [Dragon Sounds Heavy Breathing Sliced.wav](https://freesound.org/people/Karma-Ron/sounds/547826/): themselves breathing hard, with no effects, equalising or change of pitch.
- ThabzMalik, [Knuckle cracking](https://freesound.org/people/ThabzMalik/sounds/767056/): knuckles cracking indoors, on a Zoom H6 and a NTG2.
- roisin.gleeson, [Foley-Neck-Crack-finger-crack.WAV](https://freesound.org/people/roisin.gleeson/sounds/653113/): a friend cracking their neck and fingers.
- khenshom, [Finger bones crack](https://freesound.org/people/khenshom/sounds/500797/): real fingers cracking, on a shotgun microphone and a Tascam DR-60D.
- Vrymaa, [Harness Armour straps - Baldric or military equipment](https://freesound.org/people/Vrymaa/sounds/805470/): a harness handled so that its straps catch on the carabiners and hooks.
- IENBA, [Whooshes](https://freesound.org/people/IENBA/sounds/875462/): a rope swung fast, on a Sennheiser MKH-50.
- Nox_Sound, [Foley_Leather_Stress_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/559079/): leather under strain, on a Rode NTG4+.
- Ben_0815, [Gargling Throat Cut](https://freesound.org/people/Ben_0815/sounds/868793/): gargling, as a throat being cut.
- Jamsponge, [Water Bubbles and Gurgles](https://freesound.org/people/Jamsponge/sounds/411761/): a little water bubbling, on a Yeti Blue Pro.

| Cue | Heard | Slot | Input | Start to end |
| --- | --- | --- | --- | --- |
| `beast-breath` | The Howler filling its lungs, and gasping before a shriek; the Gorger rearing for a slam | 1 | fs-547826.mp3 | 14.960–15.540 |
| | | 2 | fs-547826.mp3 | 13.020–13.560 |
| | | 3 | fs-547826.mp3 | 1.030–1.630 |
| `beast-crack` | The Spire's joints; the Brood's hands opening | 1 | fs-767056.mp3 | 1.710–2.020 |
| | | 2 | fs-653113.mp3 | 8.010–8.360 |
| | | 3 | fs-500797.mp3 | 1.900–2.750 |
| | | 4 | fs-767056.mp3 | 0.170–0.550 |
| `beast-gear` | The Spire's harness | 1 | fs-805470.mp3 | 3.140–3.960 |
| | | 2 | fs-805470.mp3 | 12.500–12.860 |
| | | 3 | fs-805470.mp3 | 14.740–15.300 |
| `beast-rush` | A long arm going by, and the Howler's microphone going round on its cable | 1 | fs-875462.mp3 | 0.040–0.260 |
| | | 2 | fs-875462.mp3 | 2.070–2.420 |
| | | 3 | fs-875462.mp3 | 3.030–3.280 |
| | | 4 | fs-875462.mp3 | 4.000–4.270 |
| | | 5 | fs-875462.mp3 | 4.990–5.240 |
| `beast-stretch` | Skin pulled tight as a limb draws back | 1 | fs-559079.mp3 | 0.620–1.600 |
| | | 2 | fs-559079.mp3 | 14.200–15.200 |
| | | 3 | fs-559079.mp3 | 17.000–18.000 |
| `beast-gargle` | The Gorger before a grab, the Drowned before a swipe, the Brood before a sweep | 1 | fs-868793.mp3 | 8.600–8.940 |
| | | 2 | fs-868793.mp3 | 14.080–14.620 |
| | | 3 | fs-868793.mp3 | 16.040–16.600 |
| `beast-bubbles` | The Drowned letting out its air to sink | 1 | fs-411761.mp3 | 2.800–3.650 |
| | | 2 | fs-411761.mp3 | 8.420–9.320 |
| | | 3 | fs-411761.mp3 | 10.000–10.900 |

Which of them play for which move, how loud and how slowed down is in each creature's `addCues` (`src/creatures/*Mind.ts`). The 24 sounds total 263,541 bytes in both formats. Rebuild them with `node pipeline/sfx.mjs beast-breath beast-crack beast-gear beast-rush beast-stretch beast-gargle beast-bubbles`.
