# Sound

The effects bus plays [CC0 recordings](effect-sources.md). Music has its own bus. Players set **Effects volume** and **Music volume** separately in **Settings**, and the **Sound** switch mutes both. The settings are saved with the other preferences.

## Runtime

`src/audio.ts` builds this graph:

```
effects bus ─┐
music bus  ──┼─ master (mute and pause) ─ safety limiter ─ output trim ─ speakers
```

- After the first click or key press, the clips listed in `src/data/sfx.json` load from `public/sfx/` and are decoded once. Browsers that play Opus get the `.webm` files. Any other browser, or one that fails to decode Opus, gets `.mp3`.
- Each event plays one clip through a 3D panner and a distance and occlusion low-pass filter. Where several versions are available, playback rotates through them from a random start. One-shots vary their playback rate by up to ±5%. Continuous loops keep their take until they stop, with speed controlled by the game.
- At 28 occupied voices, priority clips such as shots and explosions can still play. The mix uses the audio clock to count active clips. Each event holds its panner until its last scheduled layer ends. The output has 1.16 dB of additional headroom after the limiter.
- Vehicle engines, the bicycle, a held chainsaw, the Grackle siren and the lures use recorded loops. A gasoline engine, a truck, a bicycle wheel and a chainsaw each have three takes. The lures play a mechanical bell, a church peal or one of [three recorded car alarms](car-alarm-recordings.md).
- A sika deer supplies the Howler's scream. The [Gorger](gorger-recordings.md) layers tiger and lion calls. Its idle uses performed grunts. Grapefruit and celery foley supply feeding and crunch sounds, and a slowed body drop adds weight to its steps.
- The ambience bed streams through a media element, so it is never fully decoded in memory. It drops when you are indoors. The city is abandoned, so day and night share one low, steady wind bed (the calmest 40 s of BigSoundBank 0625, "Strong Wind in a Village", low-passed at 900 Hz and gently compressed), checked for traffic rumble, voices and insect tones. Any replacement must carry none of those. Crickets and other insects belong only in Zilker Park, which lies west of the map's edge; add an insect bed only for that park, if the map reaches it.
- Every zombie growls on a timer wherever it is. Only growls within 30 m are heard, or 13.5 m when a wall or building is in between, and at most one starts every 0.8 s.
- Ignition uses the first burst of three outdoor fire recordings. Sustained flames and burning ground loop separate 3.8 to 4.3 second sections of the steady burn with a 550 ms crossfade. A held flame keeps its take until extinguished.
- Explosions layer a close bang, a slowed shotgun blast for the body, a far explosion for the tail, then debris and glass, so most of the energy sits above 100 Hz where small speakers can play it.
- Menus tick when focus moves by mouse, keyboard or gamepad. A choice clicks a magazine home, Back drops it, and New game or Load racks the shotgun. Menu sounds bypass the pause mute but follow the Sound switch and Effects volume. Their clips are downloaded when the page opens and decoded first, so the first click is heard.
- The generated horde pulse and the win chord play on the music bus until the soundtrack replaces them.

The service worker caches every variant as WebM/Opus and MP3. A failed Opus decode can switch to the installed MP3, including when only the media element playing the wind rejects the preferred codec. The streamed wind stays paused if the player has muted or paused the game. The [nine paramotor takes](paramotor-audio.md) occupy 6.57 MiB decoded at 48 kHz mono.

## Rebuilding the clips

The source recordings are CC0. They are not kept in Git. [pipeline/sfx-downloads.tsv](../pipeline/sfx-downloads.tsv) lists individual downloads and their URLs. The firearm recordings come from one more archive:

- **The Free Firearm Sound Library**, OpenGameArt, CC0: <https://opengameart.org/content/the-free-firearm-sound-library>, file `Prepared SFX Library.7z` (194 MB).

To rebuild:

1. Download each file into `raw/sfx/dl/`. Copy the loose `.ogg`, `.wav` and `.mp3` files to `raw/sfx/x/`, and extract the firearm archive into `raw/sfx/x/firearms/`.
2. Run `node pipeline/sfx.mjs`, or name keys to rebuild only those, for example `node pipeline/sfx.mjs step pump`.

[pipeline/sfx-sources.json](../pipeline/sfx-sources.json) maps each game sound to the excerpts it uses. Each entry gives a file, a start and a length in seconds, and an optional gain in dB. Per-key settings:

- `loop` makes a seamless loop with an equal-power crossfade.
- `drive` and `recover` push gunshots and blasts into a look-ahead limiter, so their body is as loud as the crack.
- `filter` runs an FFmpeg audio filter chain on decode. The day wind uses it to cut everything above 900 Hz and even out the gusts.
- `streamed` marks a bed that plays through a media element. Its loop join is moved to the quietest 50 ms and faded over 4 ms, because lossy encoders smear a file's edges and a streamed loop replays them on every pass.
- `threshold` sets how far below the peak silence is trimmed.
- `peak` and `rms` set the normalization targets.

The script replaces the requested clips in `public/sfx/` and writes the full `src/data/sfx.json` manifest. Rebuilding `engine` preserves `engine-heavy` files. Each source with a pinned hash must match before that group is encoded.

## Checking the mix

- `npm run test:soundwalk` starts with a two-second out-and-back walk in each 36-second simulation at 10 am and 10 pm, and checks that both land between −16 and −14 LUFS. Set `CHROMIUM_PATH` if Playwright's bundled browser is missing.
- `npm run test:mix` measures a 24-second scripted firefight.

Neither offline check includes the streamed ambience. With package 0.2.25 in Chromium, both 36-second walks covered 9.2 m and fired 208 shots. The levels below use FFmpeg's EBU R128 meter on the stereo output.

| Run | Integrated loudness | True peak |
| --- | ---: | ---: |
| 10 am walk | −14.1 LUFS | −1.1 dBTP |
| 10 pm walk | −14.1 LUFS | −1.1 dBTP |
| Scripted firefight | −15.9 LUFS | −1.6 dBTP |

Of 59 groups, 46 now have at least three variants. The 13 still needing additional takes are `shot-revolver`, `shot-crossbow`, `shot-nail`, `hit-blade`, `explosion`, `boom`, `car-door`, `ui-click`, `ambience-wind`, `alarm`, `bells`, `siren`, `howl`. The mix needs a physical phone and headphones check after backgrounding and resuming the installed app.

## Adding the soundtrack

Route music into the music bus (`this.music`) so that the Music volume slider controls it. Stream long tracks through a media element, the way `stream()` plays the ambience, instead of decoding them. A 38 MB WAV would also break the 40 MB build budget, so encode tracks to Opus or MP3 first.
