# Simulation and co-op

Alone, the game runs locally. Inside All the Spaces, and on the public page when its build knows a relay, up to four people share a run.

## Playing together

One player's browser owns the run and steps the real simulation. The others predict their own player, send their commands and take the rest from the owner's snapshots (`src/ats/together.ts`). All the Spaces carries those messages itself. For the public page, `src/friends` opens a room on a small relay ([relay/README.md](../relay/README.md)).

- **Invitations.** A room has an eight-character code. The link is the page's own address with `#join=` and the code, also shown as a QR code. The part after `#` never reaches the web server.
- **What players can write.** Nothing: names are picked from two lists, there is no text chat, and both the relay and the page drop any message that isn't one of the game's.
- **Voice chat.** Off until a player turns it on in the room's panel; see [below](#voice-chat).
- **Versions.** Friends need the same build. The relay says whose copy is older.
- **Stepping away.** A page keeps its place for five minutes after it is hidden or loses its connection, and whoever comes back returns with their health, gear and kills. If the player running the game hides the page or quits to the menu, it hands the run to a friend who is looking at theirs at once. If their connection dies, the relay waits eight seconds first.
- **The whole run travels.** Snapshots hold what is near each friend, the living first: after a fight the dead lie nearest, and would leave no room for whoever comes next. A body there was no room for stays where it fell on the friend's page, and doesn't get up again if they carry the run on. A piece of everything else goes with each one, so every friend has a copy of the whole city and can carry it on. A copy takes about 18 seconds, and up to three times as long on a thin line, where the pieces are larger. It has who is left, where the cars are and what is fitted to them. A page that hands over sends a fresh copy first.
- **Shooting.** A friend sees the infected where they will be when a shot reaches the player running the game, carried on along the way they are running. That goes for every kind, and one that grabs a friend holds them on their own screen too.
- **Stalls.** When a friend's commands stop for a moment they wait, up to half a second, and are then worked through quickly rather than skipped. When the snapshots stop, whoever of the infected was running at somebody in plain sight runs on for up to two seconds, not nearer than arm's reach nor into a wall: left standing, they would be upon them all at once with the next word. Someone the owner put elsewhere is not taken for running: on foot nothing over 16 m/s counts as a way (`plot`), but a vehicle, the Spire and the Drowned may go at 60.
- **Thin lines.** Ten snapshots a second to one friend take about 1.1 Mbit/s. On less they would wait in a row that only grows, and the friend would see a world many seconds old. So friends say with their commands which snapshot is the newest they have (`k`), and the owner takes the time there and back from that (`src/ats/line.ts`). When it is 0.18 s longer than at its best in the last half minute, the snapshots leave farther apart, up to half a second; when it is not, closer together again. Everything is decided before a snapshot is made, so what happened meanwhile and the next piece of the run go with the one after it. At half the speed needed that is about four a second and a world 0.3 s old, where it was 20 s old and growing. When the oldest snapshot without an answer has been away 0.7 s longer than the best, nothing more leaves until the answer comes, or until three seconds after the last, in case it was lost: on a fifth of a megabit a second, or when three friends share a host's thin way out, the world is one or two seconds old and gets no older. The first seconds are worse, up to 20 of them on a very thin line, until the answers have told how much it carries and what piled up is through. On a good line it is ten a second, always. Each friend's line counts for itself. Whoever never says `k` gets ten a second as well: an older page, or any page through a relay that doesn't let the word through ([relay/README.md](../relay/README.md)).
- **How the line is.** The menu a run is paused in says so in one line: that the connection is good, that it is slow and how far the picture is behind, or whose device struggles (under 12 pictures a second, which whoever runs the game tells in `hd.fp`). On a phone the note of the last run (`src/trace.ts`) has the figures, and the start screen says them if that run was cut short.
- **Winning.** Everyone gets the victory before the run closes, whoever has died included.
- **The host** (whoever opened the room) can lock it or remove someone. Removing changes the code.
- **Finding each other.** A friend's name is over their head, and at the edge of the view with an arrow and a distance when they are out of it. The district map marks them, wherever they are; someone in another building is shown at its door. On the relay the names are the listed ones, in All the Spaces the app's own (`src/mates.ts`).
- **Down, and helped up.** Whoever falls in a shared run goes down for 40 seconds instead of dying. A friend within two metres who holds **Use** for four seconds gets them up with 40 health and everything they carried. Beside a car or a pickup as well, it is whichever they look at. The time stands still while someone is at it, and letting go loses ground. Nothing attacks a player who is down. They are out of any vehicle, on the ground beside it. When the time is up they are dead, as before, and can start again beside a friend with new gear. When nobody is left standing, the run ends for all of them at once. Alone, nothing of this happens.
- **More of them, a little harder.** For every player past the first, breaches bring 30% more infected and those already there notice people from 12% farther. It builds up over two minutes a player and fades as slowly, so nobody joining, leaving or hiding their page makes a jump. The extra ones only come where fewer than 220 are about, so no phone has more to draw than it could before. Alone it is exactly the usual game.
- **What friends keep.** Whoever leaves gets their health, gear and kills back when they return. The run itself remembers them (`guests`, for up to 12), so it holds whoever is running it by then. The relay's places go to whoever comes next, so there they are remembered by their browser: it draws a number once and tells it to the relay alone, which shows the others a mark made from it (`who`). The same mark brings the same things, under any name. A relay from before this gives no marks, and then it goes by the name, as saves from that time still do. Leaving while down counts as dying. A kit or a boombox, of which there is only one, goes back to where it is found and is theirs again only if nobody has taken it.
- **Saves.** Anyone in the run can save it. What a friend is shown holds just what is near them, so theirs is joined with the last whole copy sent for handing the run over (`Together.entire`), a few seconds old far away. When the player running it saves, the others put a copy away too as soon as the whole of it has come (`hd.kp`, `Together.due`), unless theirs is further along or they have no free place. The save keeps the friends' health, gear and kills for when they join it again. Saves from before this load as they did. Runs with friends have three places of their own (`src/saves.ts`), beside three for runs alone, and the room lists them with those played with someone who is here first. A run opened to friends part-way goes by a new name from then on (`state.saved`), so what was kept of it alone stays. The name goes with the run to whoever has it next, and back. A run with friends in it keeps no [checkpoint](checkpoints.md): whoever dies comes back beside them.

### Voice chat

On the public page only (`src/friends/voice.ts`), and only with a relay that knows it: the room says so for each friend (`voice`), and without that the panel has no **Voice chat**.

- **Who hears whom.** The relay passes what someone says to those in the same room who have voice chat on and are looking at the game. Someone who hasn't turned it on neither hears nor is heard. A page loaded again starts with it off. A friend can be muted; they are not told.
- **Hold to talk.** B, D-pad down (when it isn't the zoom) or **Talk**, in the game; the key and a button in the room's panel while waiting. Between times the microphone stays open, and what it hears is thrown away where it comes in, in a worker beside the sound (`src/friends/mic.ts`): the rest of the page never gets it. A hold ends when the page loses focus, and after two minutes at the latest.
- **How it travels.** The browsers have no speech format in common, so the game has its own (`src/friends/speech.ts`): 16,000 samples a second in four bits each, in pieces of 60 ms and always 648 characters. That is about 90 kbit/s for whoever speaks. Each piece can be read without the one before.
- **How it is heard.** A piece waits a tenth of a second before it is played, longer on a line that stumbles, and what falls more than half a second behind is dropped. The game gives way by 6 dB, and by 9 dB to the player's own voice. Voices go in after the game's own switches, so they are heard while it is paused or its sound is off. The panel has their volume.
- **How long it takes.** 0.22 s from the key on one page to the sound on another, on one computer; the way over the internet and through the loudspeaker comes on top.
- **Nothing is kept,** by the relay or the game.

### Classes

The kits are `roles` in `src/data/gear.json`, the numbers `trades` in `src/sim.ts`. All of it is decided where the run is kept, and nothing needs a new control: what a class does with its hands is **Use**, held, or happens by standing there.

- **Runner, Marksman, Clearer** are as they were: the fastest sprint, a scope, a shotgun.
- **Medic** (Pistol, Flare gun, Shovel). Helps the fallen up in two seconds instead of four, with 70 health instead of 40. Holding **Use** beside a hurt friend heals them by 12 a second. Alone, their own wounds start to close two seconds after a blow instead of four, and twice as fast. The cost is a light kit.
- **Mechanic** (Nail gun, Sledgehammer, Cinder block). Standing beside a damaged vehicle with idle hands mends it by 5 a second, and raises a wreck in 15 seconds. Whatever they ride in takes 35% less damage, and they patch the balloon twice as fast. The work stops while they are hurt, shooting or reloading. The cost is a kit with no range.
- **Demolitionist** (Revolver, Pipe bomb, Fire axe). What they set off reaches 25% farther, they start with six pipe bombs and get another every 20 seconds up to that many. The cost is the slowest sprint: 6.6 m/s, against 7.2 for most and 9.1 for a runner.

The relay lets through only the classes listed in `src/friends/protocol.ts`, so a new one needs the relay updated before the game. A class this copy has never heard of counts as a runner.

Set `VITE_RELAY` to the relay's `wss://` address when building to turn this on. Without it the menu has no **Play with friends** and the build leaves the code out. The Pages workflow reads it from the repository variable `ATX_RELAY`.

`npm test` covers the relay (`tests/relay-line.test.ts` with real pages on it, and on one from before `k`), thin and silent lines (`tests/together.test.ts`), voice chat (`tests/voice.test.ts`), the handover of a run and fighting each kind of infected as a friend (`tests/coop.test.ts`), and helping up, difficulty and what friends keep (`tests/coop-features.test.ts`), and the classes (`tests/classes.test.ts`). `npm run smoke:friends` plays it in real pages with a relay between them. Those pages do everything but paint (`tests/unseen.ts`): GitHub's machines have no graphics card, and drawing several cities in software made pages stand still for up to half a minute. `ATX_SHOTS=<folder>` draws them and keeps pictures.

## Local protocol

`createSim(world, ids, role)` constructs a simulation from immutable map data, unique player IDs and a starting role. The first role applies to everyone at creation. Each player owns an independent inventory, pose, cooldowns, movement, damage, vehicle link, room and roof link. `runner` has the fastest sprint. `marksman` starts with long-range equipment. `clearer` starts with close-range equipment. `medic`, `mechanic` and `demolitionist` are described under [Classes](#classes).

Run one `sim.step(commands)` per 1/60 second. Each record key identifies a player. Missing keys produce neutral input. Commands contain only JSON primitives. View angles are absolute radians on foot, with yaw relative to the chassis while driving. Positive forward heads down world −Z at yaw zero. Positive right turns or strafes east. Movement axes range from −1 to +1. Aiming, firing, sprinting and braking are held states. Jump, use, shove, cycling and direct slot selection are edges. A slot is zero-based.

```ts
const sim = await createSim(world, ['p1', 'p2'], 'runner')
const events = sim.step({
  p1: { forward: .7, right: .1, yaw: .32, sprint: true },
  p2: { cycle: 1 }
})
const snapshot = sim.save()
sim.load(snapshot)
```

The returned events describe transient effects. Presentation reads the simulation after the tick. It must re-resolve player IDs after a load. The simulation imports no DOM, Three.js, Web Audio or input state. Rapier shape queries are stateless. Gameplay randomization uses a snapshotted linear congruential generator. The map index, entry layout, bridge index and terrain are reconstructed from the same map and configuration.

The JSON save envelope has version 1. Its state includes, after a run with friends, what each of them had (`guests`) and which player saved it (`saver`), then the tick, elapsed game hours, seconds per hour, streak, victory flag, wave schedule, how it is paced and what it was dealt (`pace`, `deal`; see [pace.md](pace.md)), random seed, entity serial, roster, infected, vehicles, pickups, gas lines and district totals. The player and vehicle records store each other's ID during occupancy. Districts use the nearest configured road anchor. Counts are recomputed after movement and combat. An arrival immediately breaks the shared streak. The breaches are finite, 27 of them, so a finished sweep can stay clear. Local pause suspends ticks.

## Exercising the boundary

- Open `/?debug&players=2` and start a run. Inspect `window.atx.sim.state.players` and call `window.atx.bind('p2')`. Camera, HUD and input follow that ID. Bind back to `p1` to inspect independent inventory and pose. Up to four IDs are available in this harness.
- `npm test` includes replay, transport, gear, shape casts, roster and clock checks. `node --import=tsx tests/sweep.mjs` runs a longer command-only route with a two-second game hour. It reads the map and live entities for navigation. It requires a living player, no remaining infected and a full day clear.
- Snapshots from a different map revision may reference missing entries. Keep a matching map and catalog alongside saves until the next format revision adds a compatibility digest.

## Server plan

1. Move map loading and `Simulation` construction into a headless authority process. Assign IDs and distinct roles at join. Require a protocol version, map digest and equipment configuration digest on every join. Keep an ordered roster so simultaneous pickups and driver-seat requests resolve identically. Validate ID ownership, finite values, input rates and monotonically increasing command sequences.
2. Accept command batches keyed by sequence and intended tick. The server runs the same fixed step, owns hits, damage, movement bounds, inventories, spawns and the campaign clock, and broadcasts snapshots at 15–20 Hz. Keep full keyframes for joins, reconnects and recovery. Delta snapshots carry changed records, removals, authoritative tick and last processed sequence per ID.
3. Predict local locomotion, aim and presentation. On a correction, restore the authoritative baseline and replay unacknowledged commands in order. Smooth visual errors over several frames. Interpolate other bodies from buffered authoritative snapshots. Deduplicate effects with tick and event ordinal. Do not require lockstep floating-point behavior between engines.
4. Replace local pause and save with a server vote and server-side checkpoint. Define disconnect grace periods and expiry, release seats on expiry, and support spectators. Global victory remains authoritative. Keep debug hooks out of competitive or hosted sessions.
5. Exercise 2–4 clients with input loss, delayed snapshots, stale sequences, malformed commands, simultaneous interactions and reconnects. Compare server counters and saved state after reconciliation. This remains future work.

## Parking and flight

Characters inside open garages stay in world coordinates. The existing roof field holds a parking key and the vertical coordinate selects a deck. The same gate and ramp functions handle movement and pursuit after restoring a snapshot. Spawn allocation runs only for new campaigns. Assigning a single driver to the paramotor uses the existing two-way player and vehicle IDs. The wing state stores fuel, inflation, bank, vertical speed, braking and control response. The renderer reads the local pilot ID to choose cockpit geometry. Older saves add a single parked craft on migration.
