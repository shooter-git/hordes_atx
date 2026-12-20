# Gorger vocal recordings

The Gorger pairs a short tiger snarl with a lower lion bellow. The death cue draws on three longer, falling snarls. All eleven excerpts are separate calls from two animal recordings. None reuse the former Yellowstone recordings. The existing idle, feeding and impact sounds are unchanged.

## Sources

Both Freesound pages linked the [CC0 1.0 dedication](https://creativecommons.org/publicdomain/zero/1.0/) when checked on 20 December 2026. The cuts use the public high-quality MP3 previews. The [download list](../pipeline/sfx-downloads.tsv) pins their URLs and sizes. The [source manifest](../pipeline/sfx-sources.json) records the SHA-256 of each input and the processing parameters.

- [Angry tiger.wav by schots](https://freesound.org/people/schots/sounds/439280/), uploaded 31 August 2018. The recordist describes a tiger snarling in a reverberant enclosure. The 48 kHz mono preview supplies the roar and death calls.
- [Lion loud.mp3 by Bidone](https://freesound.org/people/Bidone/sounds/69570/), uploaded 23 March 2009. The 44.1 kHz stereo preview supplies the growl layer. The three quieter early bellows avoid the overloaded later calls. Slowing the recording to 80 percent lowers the pitch. Low-pass filters reduce background birds.

## Cut list

Times in seconds on the source previews, before fades, trimming and speed changes. Each row lists the cuts in game variant order.

| Cue | Source | Start to end |
| --- | --- | --- |
| gorger-roar | 439280 | 1.358–2.540, 2.946–3.880, 5.343–6.330, 7.205–8.153, 59.476–60.596 |
| gorger-growl | 69570 | 9.120–10.550, 6.109–7.570, 3.433–4.880 |
| gorger-death | 439280 | 42.426–44.624, 44.722–46.404, 46.953–48.399 |

Save the two previews as `raw/sfx/x/fs-439280.mp3` and `raw/sfx/x/fs-69570.mp3`. Run `node pipeline/sfx.mjs gorger-roar gorger-growl gorger-death`. The builder checks each digest before encoding the corresponding cue. If a preview changes, review its license, audio and timing before updating the digest. Only the processed excerpts ship with the game.

## Playback checks

The eleven mono 48 kHz clips total 103,044 bytes as Opus in WebM or 101,871 bytes as MP3. Decoding one set takes about 2.90 MiB of single-channel float samples at 48 kHz. The two additional death variations add about 0.42 MiB to the previous decoded set.

FFmpeg 5.1.9 measured a maximum true peak of −1.1 dBTP across both formats. The mean integrated loudness of each cue group stayed within 1 LU of its previous version in the same format. These measurements cover individual files before positional mixing. Chromium decoded all 22 files and played the roar and death events with Opus, MP3 and a forced Opus decode failure followed by MP3 recovery.
