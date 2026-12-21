# Hordes ATX in All the Spaces

[All the Spaces](https://github.com/shooter-git/all-the-spaces) runs creations from an object in a
3D model of a real place. This folder makes Hordes ATX one of them. The GitHub Pages build is
unchanged: everything here is left out of it.

## How the two builds differ

All the Spaces builds a creation with its own Vite settings and ignores `vite.config.ts`. That file
defines `import.meta.env.ATX_STANDALONE`, so `src/main.ts` loads `src/ats/host.ts` only in the
All the Spaces build. The host module connects to the app through its SDK
(`vendor/allthespaces-portal`, MIT) and points a few hooks at it:

- **Storage:** preferences and the save slot go through `src/store.ts`. Inside the app they are kept
  in the player's saved data; a saved run is gzipped and split in parts below the app's 256 KB a
  value.
- **Sound:** the mix ends in the app's sound group (`Sound.host`), not the speakers.
- **Input:** gamepads come from the app (`Input.gamepads`), and the pointer isn't locked under
  automation (`Input.pointerLock`).
- **Loading:** the app's veil lifts over the menu, then the city downloads. It streams in a few
  blocks at a time, and `src/ats/memory.ts` drops the copies of city geometry the game never reads
  again once the graphics card has them.
- **Start:** every run begins under the canopy of the Blackwell-Thurman Criminal Justice Center
  (a start point added by the host module; the start picker is hidden).
- **Screen:** the app's menu button keeps the top-left 56 px; touch targets are at least 44 px.
- **Quality:** Low on the app's low tier, Medium on the others.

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

`ats.json` declares the high tier: the checks play the game at Medium on a phone, a tablet and a
laptop and measure it against that tier's budgets.
