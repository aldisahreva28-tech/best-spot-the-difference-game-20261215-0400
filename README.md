# Twin Lanterns — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/aldisahreva28-tech/best-spot-the-difference-game-20261215-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/aldisahreva28-tech/best-spot-the-difference-game-20261215-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

Two near-identical pictures hang side by side, lit by twin lanterns. A
handful of details differ between them — a sail changed colour, a cat
wandered off, the moon waned — and the clock does not wait while you hunt.

## The campaign

Six hand-painted canvas scenes in rising difficulty, 52 differences in all:

1. **Harbor Dawn** — 8 differences among boats, gulls and the lighthouse.
2. **Market Morning** — 8 among stalls, bunting and one sleepy cat.
3. **Garden Cottage** — 8 among sunflowers, smoke and apple trees.
4. **Library Corner** — 9 among lamplight, ladders and a quiet cat.
5. **Night Festival** — 9 among the Ferris wheel, lanterns and fireworks.
6. **Mountain Village** — 10 under the aurora, by the frozen lake.

Every scene is drawn procedurally from a fixed seed, so the two panels are
pixel-identical except where a difference deliberately changes one detail:
a colour, a missing object, a lit window, a clock telling another hour.

## How to play

- **Click** a difference in either picture to ring it on both. The big
  counter in the HUD always says how many remain, with a pip per difference.
- A **wrong mark** costs 5 seconds and 25 points, and breaks your streak.
  Consecutive finds build a streak worth bonus points and a rising chime.
- The **hint lantern** (H) glows near one hiding difference, costs 50
  points, and takes 20 seconds to recharge.
- Finish a scene for a time bonus and up to three stars; clear all six to
  light every lantern.
- **Keyboard:** arrow keys or WASD move the magnifier (mirrored on both
  pictures), Enter marks, H hint, P pause, R restart, M menu, 1–6 pick a
  scene from the menu. Shift makes the magnifier step finer.

Sound is synthesised with WebAudio — no audio files — and the whole game is
static files under `game/` with no network requests and no build step.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve the `game/` folder with any static HTTP server and open
`game/index.html` in a desktop browser.

Screenshot states used for `screenshots/` are reproducible:
`/?shot=cover`, `/?shot=play`, `/?shot=hint`, `/?shot=complete`
(see `shots.json`).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

- `game/src/scenes.js` — the six scene painters and shared brushes.
- `game/src/differences.js` — the campaign and every hiding difference.
- `game/src/state.js` — rules, scoring, hint, particles, layout.
- `game/src/render.js` — HUD, panels, rings, menu and overlays.
- `game/src/input.js` — mouse and keyboard, including the magnifier.
- `game/src/audio.js` — synthesised chimes, buzzes and fanfares.
- `game/src/shots.js` — the frozen screenshot states.
- `game/src/rng.js` — seeded randomness and small numeric helpers.
- `game/src/main.js` — wiring, the frame loop, display fitting.

MIT licensed; see `LICENSE`.
