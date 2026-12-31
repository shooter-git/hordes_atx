# Hordes ATX in All the Spaces

[All the Spaces](https://github.com/shooter-git/all-the-spaces) runs creations from an object in a
3D model of a real place. This folder makes Hordes ATX one of them. The GitHub Pages build is
unchanged: everything here is left out of it.

## How the two builds differ

All the Spaces builds a creation with its own Vite settings and ignores `vite.config.ts`. That file
defines `import.meta.env.ATX_STANDALONE`, so `src/main.ts` loads `src/ats/host.ts` only in the
All the Spaces build. The host module connects to the app through its SDK
(`vendor/allthespaces-portal`, MIT) and points a few hooks at it:

- **Storage:** preferences and the saves (three alone, three with others, `src/saves.ts`) go through `src/store.ts`. Inside the app they are kept
  in the player's saved data; a saved run is gzipped and split in parts below the app's 256 KB a
  value.
- **Sound:** the mix ends in the app's sound group (`Sound.host`), not the speakers.
- **Input:** gamepads come from the app (`Input.gamepads`), and the pointer isn't locked under
  automation (`Input.pointerLock`).
- **Loading:** the app's veil lifts over the menu, then the city downloads and is built a slice
  of about 30 ms at a time, because the app takes a creation that stops answering for a few
  seconds for a frozen one. `Downtown`'s constructor and `streaming()` are generators: on Pages
  they run straight through, as before (the city they build is identical); here the host runs their
  steps between the page's other work, at full pace in a background tab too, and shows how far it is
  on the button of a run waiting for it. A download that stalls for a minute brings up Try again;
  building the city, however long it takes, does not.
  `src/memory.ts` (phones on Pages use it too) drops the copies of city geometry the game never
  reads again once the graphics card has them.
- **Browsers drawing on the processor** (no graphics card, as in the publishing checks): the
  resolution stays as it starts, since every canvas resize there takes seconds, and held gear goes
  without its reflection map, which three.js would filter for seconds in one go. `src/ats/warm.ts`
  draws each material once, alone, into one pixel, one per task, so the first frame of a run finds
  its shaders made. With a graphics card that costs more time than it saves, so it is left out.
  What the page draws there is only queued, and the call that has to wait for a long queue stops
  the page answering: so each slice of the city, each shader and each picture of a run waits, with
  the page answering, until the one before is drawn (`src/ats/pending.ts`). The menu's embers hang
  still until the city is in, since moving them takes most of a slow processor.
- **Start:** every run begins under the canopy of the Blackwell-Thurman Criminal Justice Center
  (a start point added by the host module; the start picker is hidden).
- **Screen:** on an iPhone's home screen the picture fills the whole screen, behind the clock too
  (`underStatusBar`); words and buttons start where the app says the clock ends
  (`--portal-safe-*`, read by `--safe-t` and the others in `src/style.css`). The app's menu button
  keeps the top-left 56 px inside those edges; touch targets are at least 44 px.
- **Quality:** Low on phones and tablets, and on the app's low tier; Medium on the others. A phone
  keeps settings of its own, so High picked on a computer doesn't follow the person there.
- **A run cut short:** the note a phone keeps of how its last run ended goes with the player's
  saved data, when the stage changes and every ten seconds. What happened since is lost with the
  page. Trying a version that isn't live saves nothing, so there it never speaks up.

## Playing together

The app's session joins people who open the creation together (`src/ats/together.ts`). Whoever
starts a run owns it: their browser steps the real simulation with every player in it, and the run
is a shared value the others see. Someone who opens the creation while a run is going goes
straight into it once the city has loaded; after a death, New game brings you back beside the
others while the run goes on.

- Everyone else builds the same run from its setup (the city and the opening crowd come out the
  same) as a puppet copy that moves only their own player (`Simulation.puppet`), and the owner adds
  them beside someone (`Simulation.join`).
- They send the owner their commands, one per tick, about twenty times a second. The owner replays
  them through the same code, so driving, doors, pickups and shots happen once, in the owner's run.
  If the owner falls behind, it catches up and folds the presses of the commands it skips into the
  next.
- The owner sends each of the others, ten times a second, what is near them (`src/ats/wire.ts`):
  the infected as a table of 32-byte records (up to 220 within 220 m), vehicles, pickups, fires,
  shots, sounds, the clock and the districts, and every player. A message stays under the app's
  16 KB.
- Their own player is the owner's as of the last command it used: the difference is eased in (or
  made at once past 2 m), and the commands the owner hasn't used yet move with it. Seats, doors and
  deaths are the owner's to decide; ammunition settles on the owner's after a second.
- The infected and the other players are eased toward the owner's; any the owner didn't send within
  the radius it sent are gone. Broken street fixtures are one shared list.
- If the owner leaves the session, the first of the others still in the run carries it on from
  their copy. Anyone in the run can save it, and when the owner does the others get a copy; behind a menu the run goes on for everyone.

The sealed frame runs no inline scripts and has no service worker, web app manifest or
`eval`-style code. `pack.mjs` therefore leaves the inline recovery script and the manifest out of
the creation's `index.html`, and swaps three.js's Basis transcoder for the build in `basis/`, which
is the same Basis Universal v1_50_0 built with `-s DYNAMIC_EXECUTION=0` (from the All the Spaces
repository, `packages/viewer-core/basis`; Apache License 2.0, see `basis/LICENSE`).

## Packing and checking

```sh
npm ci
node ats/pack.mjs .cache/ats/creation
```

`pack.mjs` writes the creation project: the game's `index.html`, `src`, `public` and `vendor`, a
`package.json` with only the dependencies, `ats.json`, `qa/script.json`, and an
`assets.lock.json` naming every asset's licence and source. The city's map data and the models
and surfaces made from it are credited under the Open Database License (OpenStreetMap
contributors, with City of Austin and USGS data); sounds and textures are CC0 and the rest was made
for the game. It refuses to pack Git LFS pointers.

To run the publishing checks, use a clone of the All the Spaces repository:

```sh
node packages/qa-browser/src/cli.ts check <path to .cache/ats/creation> <report folder>
```

`ats.json` declares the high tier: the checks play the game at Low on a phone and a tablet and
Medium on a laptop and measure it against that tier's budgets.

## Following the repository

All the Spaces builds a followed repository from GitHub's archive of it, which holds Git LFS
pointers rather than the models, textures and sounds, and it doesn't run `pack.mjs`. So the
creation follows the `ats` branch instead of `main`. Each push to `main`, once the Verify workflow
has passed, packs the creation (`ats/pack.mjs`) and `ats/branch.sh` commits the project to `ats`
as plain files, with the change's own title as the first line, which the app shows with the
update. Nothing is committed when the creation comes out the same (a change to the docs, say).
Don't edit `ats` by hand: the next pack builds on it. Verify packs every pull request too, so a
new asset `pack.mjs` can't credit fails there rather than after merging.

To follow it, open the creation's page in the app and choose Follow it: GitHub, repository
`shooter-git/hordes_atx`, no folder, Newest on a branch, `ats`. With Wait for me to try them, a
new version passes the app's checks and waits for you to try it before anyone else plays it.

The packed project is about 53 MB (33 MB as GitHub's archive; the app takes archives up to
150 MB). Only files that change add to the branch.
