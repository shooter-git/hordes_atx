# Sound

The effects bus plays [CC0 recordings](effect-sources.md). Music has its own bus. Players set **Effects volume** and **Music volume** separately in **Settings**, and the **Sound** switch mutes both. The settings are saved with the other preferences.

## Runtime

`src/audio.ts` builds this graph:

```
effects bus ─┐
music bus  ──┼─ master (mute and pause) ─ safety limiter ─ output trim ─ soft ceiling ─ speakers
```

- After the first click or key press, the short clips listed in `src/data/sfx.json` load from `public/sfx/` and are decoded once. Engines are the exception: each loads when a vehicle that needs it is near. Browsers that play Opus get the `.webm` files. Any other browser, or one that fails to decode Opus, gets `.mp3`.
- Each event plays one clip through a 3D panner and a distance and occlusion low-pass filter. Each of the 83 groups holds at least three takes. All but the engines rotate through them from a random start. One-shots vary their playback rate by up to ±5%. Continuous loops keep their take until they stop, with speed controlled by the game.
- At 28 occupied voices, priority clips such as shots and explosions can still play. The mix uses the audio clock to count active clips. Each event holds its panner until its last scheduled layer ends. After the compressor a 1.16 dB trim feeds a stereo soft ceiling. It leaves amplitudes through 0.68 unchanged and rounds off the highest transients with 2× oversampling.
- [Every vehicle has its own recordings](vehicle-recordings.md): an idle and a running loop, joined by a gearbox. A held chainsaw, the Grackle siren and the lures use recorded loops too. The lures play [building alarms and church peals](lure-recordings.md) or one of [three recorded car alarms](car-alarm-recordings.md). [Horns](car-alarm-recordings.md#horns) are held notes from two of the same recordings.
- A sika deer supplies the Howler's scream. The [Gorger](gorger-recordings.md) layers tiger and lion calls. Its idle uses performed grunts. Grapefruit and pepper foley supply feeding and crunch sounds, and a slowed body drop adds weight to its steps.
- [What is underfoot](#underfoot) decides what a step, a landing, a falling body or a spent case sounds like.
- [District ambience](district-audio.md) follows local time, exposure, indoor shelter and the water that is near enough to see. Three wind beds alternate across the city. Three takes of a brook play by the creeks. The lake is still and has no sound of its own. So is Waller Creek where Waterloo Park holds it back: there the weir, the riffle by the bridge and the tunnel inlet are heard. There is no traffic or insect loop.
- Every zombie growls on a timer wherever it is. Only growls within 30 m are heard, or 13.5 m when a wall or building is in between, and at most one starts every 0.8 s.
- One of the infected that attacks within 22 m snarls as it winds up, and its arm is heard as it strikes. Both follow how far its attack has got, so they match what is on screen. At most three snarl at once, the nearest first, and one the player is not facing is 1.35 times as loud. Landing on someone, landing on a vehicle and missing sound different.
- Ignition uses the first burst of three outdoor fire recordings. Sustained flames and burning ground loop separate 3.8 to 4.3 second sections of the steady burn with a 550 ms crossfade. A held flame keeps its take until extinguished.
- Explosions layer a close bang, a slowed shotgun blast for the body, a far explosion for the tail, then debris and glass, so most of the energy sits above 100 Hz where small speakers can play it.
- Menus tick when focus moves by mouse, keyboard or gamepad. A choice clicks a magazine home, Back drops it, and New game or Load racks the shotgun. Menu sounds bypass the pause mute but follow the Sound switch and Effects volume. Their clips are downloaded when the page opens and decoded first, so the first click is heard.
- The generated horde pulse and the win chord play on the music bus until the soundtrack replaces them.

The service worker caches every variant as WebM/Opus and MP3. A failed Opus decode can switch to the installed MP3, including when only the media element playing the wind rejects the preferred codec. Muting and pausing also freeze transitions. On mobile browsers that block a replacement media element, the game decodes the active take at 16 kHz and routes it through the existing mixer. The [nine paramotor takes](paramotor-audio.md) occupy 6.57 MiB decoded at 48 kHz mono.

Phones and tablets hold decoded sound in mono, effects at 24 kHz and songs at 32 kHz, about a third of the memory. The files are the same.

## Underfoot

A step is heard as the ground it falls on is drawn. `src/footing.ts` looks at the place the sound comes from, so the player, friends and the infected whose steps are heard all go the same way, and nothing about it is saved or shared.

| Ground | Recording | Against pavement |
| --- | --- | ---: |
| Streets, walks, floors, roofs, bridges, anything not known | `step` | 0 dB |
| Lawns and verges | `step-grass` | −3 dB |
| Under the trees by the lake, the creeks and in Zilker Park, and the bark of the playground in Waterloo Park | `step-brush` | −2.5 dB |
| The granite trail, gravel lots and the creeks' dry stones | `step-gravel` | −1 dB |
| Landings on the lake, two timber bridges | `step-wood` | 0 dB |
| Water to the shin | `step-wet` | −1 dB |
| Water to the waist | `step-water` | as before |
| Out of one's depth | `paddle`, one stroke in 0.85 s | |

The levels compare the loudest eighth of a second of each take, K-weighted, with the pavement's. Every take is within half a decibel of its row. No take is a repeat of the one before it.

Water counts only where it can be seen (`src/waterside.ts`): the City's outline of the lake climbs its banks in places, and the ground there is drawn dry. The kinds of ground come from `public/data/ground.bin`, a metre to a square, 0.4 MB to download and 0.6 MB in memory. `pipeline/footing.ts` writes it from what the game draws. Until it arrives, or if it doesn't, every step is on pavement. A room, a garage and anything a metre clear of the ground or under it have hard floors, whatever is drawn there.

Along the edge of a path a walker's feet would sound of both sides by turns. A new kind of ground is therefore believed at the second step, or at once where nothing of the old is within 0.8 m. Water is believed at once.

A landing uses the same recordings with a body's weight over them, less of it on soft ground. A jump or a drop of a foot or more is a landing (`src/fall.ts`); walking down a bank is not. Down a very steep one the body leaves the ground at every stride, and only the first drop is heard, over the brow. No step sounds within 0.12 s of a landing. Stepping aboard a boat knocks on its boards. Bodies fall softer on grass and splash in water. Spent cases are nearly silent in grass and silent in water. A blast over water throws up water, a round into a creek or a pond splashes as it does in the lake, and tyres that lock on soft ground plough instead of howling.

## Rebuilding the clips

The source recordings are CC0. They are not kept in Git. [pipeline/sfx-downloads.tsv](../pipeline/sfx-downloads.tsv) lists individual downloads and their URLs. The firearm recordings come from one more archive:

- **The Free Firearm Sound Library**, OpenGameArt, CC0: <https://opengameart.org/content/the-free-firearm-sound-library>, file `Prepared SFX Library.7z` (194 MB).
- **100 CC0 SFX #2** by rubberduck, OpenGameArt, CC0: <https://opengameart.org/content/100-cc0-sfx-2>. Copy the footsteps and the water loops to `raw/sfx/x/` under their own names.

To rebuild:

1. Download each file into `raw/sfx/dl/`. Copy the loose `.ogg`, `.wav` and `.mp3` files to `raw/sfx/x/`, and extract the firearm archive into `raw/sfx/x/firearms/`.
2. Run `node pipeline/sfx.mjs`, or name keys to rebuild only those, for example `node pipeline/sfx.mjs step pump`.

[pipeline/sfx-sources.json](../pipeline/sfx-sources.json) maps each game sound to the excerpts it uses. Each entry gives a file, a start and a length in seconds, and an optional gain in dB or filter of its own. Per-key settings:

- `loop` makes a seamless loop with an equal-power crossfade.
- `drive` and `recover` push gunshots and blasts into a look-ahead limiter, so their body is as loud as the crack.
- `filter` runs an FFmpeg audio filter chain on decode. The wind bed rolls off above 3.5 kHz. A second filter responds to location and time of day.
- `streamed` marks a bed that plays through a media element. Its loop join is moved to the quietest 50 ms and faded over 4 ms, because lossy encoders smear a file's edges and a streamed loop replays them on every pass.
- `drive` can be set on one take as well as on its group.
- `attack` overrides the default 64-sample fade-in for short effects and decoded loops. Set it in seconds.
- `threshold` sets how far below the peak silence is trimmed.
- `peak` and `rms` set the normalization targets.
- `bits` lowers the encoding rates of sounds with little treble. The vehicles use it: 28 kbit/s Opus and 32 kbit/s MP3, or more for the bicycles, rotors and air brakes.

The script replaces the requested clips in `public/sfx/` and writes the full `src/data/sfx.json` manifest. Rebuilding `fire` preserves `fire-loop` files. Each source with a pinned hash must match before that group is encoded.

## Checking the mix

- `npm run test:soundwalk` starts with a two-second out-and-back walk in each 36-second simulation at 10 am and 10 pm, and checks that both land between −16 and −14 LUFS. Set `CHROMIUM_PATH` if Playwright's bundled browser is missing.
- `npm run test:mix` measures a 24-second scripted firefight.

Neither offline check includes the streamed ambience. With package 0.2.26 in Chromium, both 36-second walks covered 9.2 m and fired 208 shots. The levels below use FFmpeg's EBU R128 meter on the stereo output.

| Run | Integrated loudness | True peak |
| --- | ---: | ---: |
| 10 am walk | −14.1 LUFS | −1.5 dBTP |
| 10 pm walk | −14.1 LUFS | −1.6 dBTP |
| Scripted firefight | −15.9 LUFS | −1.9 dBTP |

The [close blast test](../tests/peaks.spec.ts) recreates a rifle shot, body hit, fireworks burst and vehicle explosion on one frame. The full-volume Opus reproduction fell from +0.69 to −1.4 dBTP. An additional local sweep rendered 360 two-second stereo scenes in Chromium at 48 kHz using both formats at 80% and 100% effects volume. Fourfold resampling in FFmpeg found three overloads before the change and zero after. The highest measured true peak after the change was −1.05 dBTP.

The browser checks rotate every short effect, force a failed Opus stream and a mobile playback rejection, and monitor both ambient layers through a paused crossfade. A physical phone and headphones check after backgrounding the installed app remains open.

## Soundtrack

The recorded soundtrack is live: `live` in `src/soundtrack.ts` is `true`, and `?music=0` in the address turns it off (`?music=1` turns it on whatever `live` says). While it is off, or when its files are missing, the generated horde pulse and win chord keep the music bus.

The songs are composed and mixed in HO[LO]. Their sources live in the private `.holo/` repository, and `holo build` writes each one to `assets/music/` as a WAV with a `.cues.json` beside it. `npm run music` encodes them for the browser: `public/music/<piece>.webm` (Opus, 96 kb/s), `.mp3` (the fallback) and `music.json` with each song's length, bar and loop. Those encoded files are committed; the WAVs and the `.holo/` sources never are.

| Moment | Song | Plays |
| --- | --- | --- |
| Home menus | Hold the City | loop |
| Day 1 | Congress Avenue | loop |
| Day 2 after the grid fails at 10:00 | Grid Down | loop |
| Night, 19:00 to 06:00 | Curfew | loop |
| By Lady Bird Lake: 8 s within 25 m of the water, held out to 60 m | Lady Bird | loop |
| Six or more infected within 53 m, held while three remain | Breach | loop |
| A Gorger within 70 m, held until it is beyond 110 m | Gorger | loop |
| The Grackle in flight | Grackle | loop |
| The last stretch of the clear streak: ten minutes of play at most, and no more than six game hours | Hold Your Breath | loop |
| A district nearby is cleared | Block by Block | once, over the song |
| Austin is clear | Austin Is Clear | once |
| Overrun | Overrun | once |

The last stretch comes first, then the Grackle, a Gorger, a horde, the lake and the time of day. No infected are left while the streak runs, so the last stretch never cuts into a fight. The fight music holds 6 s after a fight ends. A new song waits for the next bar line of the one playing, then crossfades: 0.6 s into a fight, 3 s otherwise. The endings cut in at once.

Block by Block starts on the next bar line of the song that is playing, which sinks 20 dB under it and comes back as it rings out. A district counts as cleared when it empties after holding five infected or more, from its last few, with its middle within 400 m. A stray crossing an empty district doesn't set it off, and neither does loading a saved game or joining someone else's city.

A moment whose song isn't in `music.json` is passed over, and the music carries on as if the moment weren't there.

- The songs play on their own bus straight into the limiter. They follow the Sound switch and Music volume, but not the pause mute: the home menus and the result screen have their music, and the pause menu ducks it by 10 dB.
- Songs are decoded rather than streamed, so their loops join to the sample. A song decodes when its moment comes. Only the songs still sounding stay decoded: one, two while they crossfade (three for a few seconds if the moment changes again mid-fade), about 37 MB each at 48 kHz. The compressed files stay cached, and Breach and both endings download as soon as the soundtrack starts.
- A built song's file is its loop with the loop's first 4 s repeated after it. The player jumps back 2 s into that repeat, so neither end of the file, where an MP3's lead-in or padding sits, is ever in the join.
- A browser that can't decode the Opus files switches every song to MP3.

To change a song:

1. Send it from the studio, then `holo build` (it rebuilds every song) and `npm run music` (or `node pipeline/music.mjs <folder of WAVs>`).
2. Commit `public/music/` and run `npm run size`. The build budget is All the Spaces' whole-download limit for a creation: 150 MB of built files at full size, counted in 1024 × 1024-byte megabytes. In December 2026 the game is 86.7 MB and the twelve songs add 29.5 MB in both formats, 116.3 MB together; with only the Opus files they'd add 14.4 MB. None of the songs load with the page: Breach and the two endings download after the first click, and the rest when their moment comes.
3. The songs are mastered to sit together: −18 LUFS, with Hold the City at −16 and Curfew at −20, and true peaks no higher than about −1.5 dBTP. The levels are set in the studio, not here.
4. The ATS pack credits each file in `public/music/` as the game's own (`ats/pack.mjs`).

The offline cache doesn't keep the music (`runtimeFiles` in `vite.config.ts`), so a first visit stays light. Offline, it plays only songs the browser still holds, and when it can't fetch `music.json` the generated pulse keeps the music bus.
