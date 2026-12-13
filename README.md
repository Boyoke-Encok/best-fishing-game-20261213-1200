# Emberwater — a dusk fishing tale

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Boyoke-Encok/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Boyoke-Encok/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete, original fishing game that runs offline in desktop Chrome from
static files — no build step, no network, no image or audio assets. Every
pixel is canvas paths and every sound is synthesised WebAudio.

You fish a lantern-lit lake from an old dock. Cast soft, read the nibble,
strike on the plunge, then mind the line: hold to reel, let go when the fish
surges, or the line parts. Sell the haul, upgrade your gear, fill the field
journal, finish the daily quest — and after dark, something crowned cruises
the deep channel.

## How to play

| Action | Control |
| --- | --- |
| Aim the cast mark | Mouse, or A / D (arrow keys work too) |
| Charge & cast | Hold SPACE (or mouse), release in the gold window |
| Strike | SPACE the instant the bobber plunges — nibbles are a tease |
| Reel | Hold SPACE; release during a surge or the line snaps |
| Fishing spots | 1 Lantern Dock · 2 Reed Shallows · 3 Deep Channel (or click the tabs) |
| Journal & tackle shop | J or B — click a row to buy gear or tie on bait |
| Help / pause / mute / restart day | H / P / M / R |

## What's in the lake

- **11 original species** drawn true to kind — Glassfin Minnow, Ember Perch,
  Honey Bream, Prism Trout, Copper Koi, Storm Pike, Moonwhisker Catfish,
  Lantern Eel, Velvet Sturgeon, Sunscale Arowana and the Old King of
  Emberwater — each with rarity, size, weight, coin value and its own fight.
- **Spots and hours matter**: dawn trout in the reeds, dusk arowana,
  night catfish and eels in the deep channel. The clock runs a full day,
  with palette, stars, fireflies, birdsong and frogs following it.
- **A catch you must read**: nibbles dip the bobber, the interested fish
  circles visibly underwater, and the strike window shrinks as it commits.
- **Tension, not mashing**: surges are telegraphed by a singing red line;
  reeling through one parts the line, slack lets it shake free.
- **Gear that changes the game**: three rod tiers (cast range, sweet spot,
  line strength), three reels (retrieve speed), three lanterns (night luck),
  and baits from garden worm to glow lure that pull rarer mouths.
- **A day worth counting**: coins, haul weight, catch count, a field journal
  with best weights, a rotating daily quest, and a haul summary at dawn.
- **Weather**: calm, breeze and rain — rain rings the surface and wakes
  feeding fish.
- **Synthesised sound**: lake bed, cast whoosh, plop, nibble blips, reel
  clicks, surge strain, catch jingle, coins, birds and frogs. M mutes.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static file server. Node 22.18+.

Hand-in (copies `game/` + `screenshots/` to `/output` and writes
`dossier.json` with the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/style.css` — page shell
- `game/src/species.js` — field guide: species, spots, bait, gear, quests
- `game/src/scene.js` — painter: sky, water, dock, angler, fish
- `game/src/hud.js` — HUD, title, catch card, journal, shop, help
- `game/src/audio.js` — WebAudio synthesis, no audio files
- `game/src/main.js` — state machine: cast, bite, fight, economy, input
- `main.ts` / `serve.ts` / `vendor/makefun-game.ts` — hand-in and local server
- `screenshots/` — real renders of the game (cover first)

MIT licensed. Built for the make.fun bounty
`best-fishing-game-20261213-1200`.
