# The relay

Lets friends on the public page share a run ([how that works](../docs/coop.md)). It introduces up to four players by a room code and passes the game's own messages between them, and [what they say](../docs/coop.md#voice-chat) to those in the room who turned voice chat on. It runs none of the game and stores nothing: rooms live in memory and end with their last player, and it logs nobody and records nothing. A browser tells it a number of its own, so that friends find their things again another day; the others are shown only a mark made from it.

Games from before voice chat work with this relay, and this game with a relay from before it, without voices. A relay goes live first all the same.

The other way round works for what a friend says of the snapshots that came (`k`, see [thin lines](../docs/coop.md)). A relay from before it throws away any commands that have it with them, so the friend could not move. This one names it in its answer to whoever comes in (`takes`), and a page sends it only then. So the game may go live before the relay or after it, and older games go on as they were with either. Until the relay is updated, friends on a slow line are sent ten snapshots a second as before.

To update it, replace `server.mjs` and start it again. That closes the rooms that are open at that moment, since they live in memory.

## Run it

```sh
ORIGINS=http://127.0.0.1:4173 npm run relay
VITE_RELAY=ws://127.0.0.1:8787/ npm run build && npm run preview
```

`npm run relay:build` writes `.cache/relay/server.mjs`, one file that needs only Node 22 or later.

| Setting | Default | |
| --- | --- | --- |
| `ORIGINS` | none; required | Pages that may connect, separated by commas |
| `PORT`, `HOST` | `8787`, `127.0.0.1` | Where it listens |
| `IP_HEADER` | none | The header a proxy in front puts each person's address in. Set it only behind a proxy that always overwrites that header. |
| `ROOMS` | `25` | Rooms open at once |

`GET /health` answers `ok`. A page served over HTTPS needs a `wss://` address, so put a proxy with a certificate in front.

## What it refuses

- Pages not in `ORIGINS`, and more than 16 connections from one address.
- Any message that isn't one the game sends, sent the way the game sends it, including anything that could be markup.
- More than ten wrong codes or twelve new rooms from one address in ten minutes.
- Floods: a connection has a budget of messages and characters a second. What goes over is dropped, and a connection that keeps at it is closed. Speech has a smaller budget of its own, a little more than one voice needs, and is dropped first on a slow line.

Addresses are kept in memory for these limits only. `ORIGINS` stops other websites, not a determined person with their own program: the limits are what hold against those.

## What it needs

With 25 full rooms (100 players) sending near the largest usual snapshots, it used 30% of one 2014 server core, 86 MB of memory and 68 Mbit/s out. Voices come on top: with two in every room talking at once, 15% of a desktop core and 14 Mbit/s.
