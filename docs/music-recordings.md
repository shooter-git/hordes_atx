# Ice cream jingle and mariachi recordings

The police cruiser's ice cream truck jingle and the thrown mariachi speaker play recorded loops. Each new loop picks the next of three takes after a random first choice. A playing loop keeps its take while the game refreshes it.

## Recording sources

Both contributors marked their uploads [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The local inputs are the public high quality MP3 previews on Freesound. No original recording ships in full. The game requests only the edited clips from its own installation.

| Use | Recording and license page | Setting | Music |
| --- | --- | --- | --- |
| jingle | [sndadv, Ice Cream Truck - "The Entertainer"](https://freesound.org/people/sndadv/sounds/128573/) | An ice cream truck outside a film set in downtown Los Angeles, described by the recordist as very clean | Scott Joplin's "The Entertainer" (1902), in the public domain |
| mariachi | [Lenguaverde, Jarabe Tapatio / Mariachi](https://freesound.org/people/Lenguaverde/sounds/177304/) | A mariachi group playing on a street in Oakland, California, August 2011, Zoom H2 | "Jarabe Tapatío", a traditional son from Jalisco, in the public domain |

| Take | Source interval | Output duration |
| --- | ---: | ---: |
| jingle-1 | 22.756–29.258 s | 6.38 s |
| jingle-2 | 12.260–18.808 s | 6.43 s |
| jingle-3 | 2.601–9.103 s | 6.38 s |
| mariachi-1 | 20.248–41.192 s | 20.69 s |
| mariachi-2 | 61.208–80.713 s | 19.26 s |
| mariachi-3 | 87.864–111.781 s | 23.67 s |

The [download list](../pipeline/sfx-downloads.tsv) gives each source URL and byte count. Before encoding, the builder checks the SHA-256 digests pinned in the [edit list](../pipeline/sfx-sources.json).

| Input in `raw/sfx/x/` | SHA-256 |
| --- | --- |
| fs-128573.mp3 | `5c9ddebb2cff2160a7137b72066ba99471d22d7744dee8c05e794218372222e7` |
| fs-177304.mp3 | `42452cc953661fbbd27f61549b4778cb64b6fe2318a336867e9d37db0042223a` |

## Editing and verification

Each interval was chosen so that the pitch content of the 1.5 s after its end matches that after its start, compared as 12-tone chroma of the decoded audio. The truck loops span one 6.5 s phrase of the tune; the mariachi loops span about 20 s. The builder crossfades each tail into its head, 120 ms for the truck and 250 ms for the band. High and low passes at 220 and 7,000 Hz suit the truck's horn speaker; 90 and 10,000 Hz remove street rumble and hiss from the band. Each clip is normalized to −19 (truck) or −18 (band) dBFS RMS.

The Opus takes measured −17.8, −17.2 and −17.2 LUFS for the jingle and −17.3, −17.0 and −17.2 LUFS for the mariachi with FFmpeg's integrated EBU R128 meter.

To rebuild with both inputs present, run

```sh
node pipeline/sfx.mjs jingle mariachi
```
