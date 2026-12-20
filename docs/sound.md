# Sound

Sound effects are short recorded clips, and the music has its own bus. Players set **Effects volume** and **Music volume** separately in **Settings**, and the **Sound** switch mutes both. The settings are saved with the other preferences.

## Runtime

`src/audio.ts` builds this graph:

```
effects bus ─┐
music bus  ──┼─ master (mute and pause) ─ safety limiter ─ speakers
```

- After the first click or key press, the clips listed in `src/data/sfx.json` load from `public/sfx/` and are decoded once. Browsers that play Opus get the `.webm` files. Any other browser, or one that fails to decode Opus, gets `.mp3`.
- Each event plays one clip through a 3D panner and a distance and occlusion low-pass filter. Each key has several versions, used in rotation, with ±3% pitch variation.
- More than 28 clips at once drops the quietest new events. Gunshots, blasts and the player's own sounds always play.
- Vehicle engines, the bicycle, a held chainsaw, the Grackle's siren and the lures are looping clips. The lures are a fire alarm bell (BigSoundBank 1925), a four-bell church peal (BigSoundBank 0829) and a car alarm (SoundBible 888, public domain, from PDSounds.org). The Grackle's siren is one 12-second cycle of a mechanical warning siren (BigSoundBank 3259). The Howler's scream is a sika deer's rut call (BigSoundBank 3618 and 3617), and the Gorger's idle voice is cut from processed creature grunts (BigSoundBank 0486). Its roar, when it strikes and while it hunts, is a bison's rut bellow slowed to sound bigger, over a grizzly bear's growl (US National Park Service recordings from Yellowstone, public domain: NPS/Jennifer Jerrett and NPS/Dan Bergum). Feeding is wet gore foley made with a grapefruit (BigSoundBank 2587, 2588, 2597), with bone crunches made with celery (BigSoundBank 2593–2596); a crunch also lands with its blow. It dies on the deepest of the bison bellows, slowed, with the grizzly's growl fading under it, then the weight of it hits the street. Its footfalls are a dropped body slowed down. Their pitch follows speed, and they fade out when their events stop.
- The ambience bed streams through a media element, so it is never fully decoded in memory. It drops when you are indoors. The city is abandoned, so day and night share one low, steady wind bed (the calmest 40 s of BigSoundBank 0625, "Strong Wind in a Village", low-passed at 900 Hz and gently compressed), checked for traffic rumble, voices and insect tones. Any replacement must carry none of those. Crickets and other insects belong only in Zilker Park, which lies west of the map's edge; add an insect bed only for that park, if the map reaches it.
- Every zombie growls on a timer wherever it is. Only growls within 30 m are heard, or 13.5 m when a wall or building is in between, and at most one starts every 0.8 s.
- Explosions layer a close bang, a slowed shotgun blast for the body, a far explosion for the tail, then debris and glass, so most of the energy sits above 100 Hz where small speakers can play it.
- Menus tick when focus moves by mouse, keyboard or gamepad. A choice clicks a magazine home, Back drops it, and New game or Load racks the shotgun. Menu sounds bypass the pause mute but follow the Sound switch and Effects volume. Their clips are downloaded when the page opens and decoded first, so the first click is heard.
- The generated horde pulse and the win chord play on the music bus until the soundtrack replaces them.

The service worker precaches the Opus clips (1.79 MB) and the [nine paramotor MP3s](paramotor-audio.md) for offline flight. Each flight layer cycles through three takes on successive starts. Only one take per layer plays at once. The nine decoded buffers occupy 6.57 MiB at 48 kHz mono.

## Rebuilding the clips

The source recordings are CC0. They are not kept in Git. [pipeline/sfx-downloads.tsv](../pipeline/sfx-downloads.tsv) lists every file and its URL. The firearm recordings come from one more archive:

- **The Free Firearm Sound Library**, OpenGameArt, CC0: <https://opengameart.org/content/the-free-firearm-sound-library>, file `Prepared SFX Library.7z` (194 MB).

To rebuild:

1. Download each file into `raw/sfx/dl/`. Unzip each archive into `raw/sfx/x/<name without .zip>/`, copy the loose `.ogg` and `.wav` files to `raw/sfx/x/`, and extract the firearm archive into `raw/sfx/x/firearms/`.
2. Run `node pipeline/sfx.mjs`, or name keys to rebuild only those, for example `node pipeline/sfx.mjs step pump`.

[pipeline/sfx-sources.json](../pipeline/sfx-sources.json) maps each game sound to the excerpts it uses. Each entry gives a file, a start and a length in seconds, and an optional gain in dB. Per-key settings:

- `loop` makes a seamless loop with an equal-power crossfade.
- `drive` and `recover` push gunshots and blasts into a look-ahead limiter, so their body is as loud as the crack.
- `filter` runs an FFmpeg audio filter chain on decode. The day wind uses it to cut everything above 900 Hz and even out the gusts.
- `streamed` marks a bed that plays through a media element. Its loop join is moved to the quietest 50 ms and faded over 4 ms, because lossy encoders smear a file's edges and a streamed loop replays them on every pass.
- `threshold` sets how far below the peak silence is trimmed.
- `peak` and `rms` set the normalization targets.

The script rewrites `public/sfx/` and `src/data/sfx.json`.

## Checking the mix

- `npm run test:soundwalk` renders two 36-second runs of the real simulation, at 10 am and 10 pm, and checks that both land between −16 and −14 LUFS. Set `CHROMIUM_PATH` if Playwright's bundled browser is missing.
- `npm run test:mix` measures a 24-second scripted firefight.

Neither offline check includes the streamed ambience.

## Adding the soundtrack

Route music into the music bus (`this.music`) so that the Music volume slider controls it. Stream long tracks through a media element, the way `stream()` plays the ambience, instead of decoding them. A 38 MB WAV would also break the 40 MB build budget, so encode tracks to Opus or MP3 first.
