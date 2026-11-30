[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/kontoru29/best-survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/kontoru29/best-survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# Emberfall Vale

A lone forager survives three nights in a small hand-drawn vale. Gather wood,
stone and emberberries while the sun is up, build a campfire before dark,
roast berries at the fire and raise a shelter to heal — and keep the wolves,
who hunt only at night, outside the firelight. Wolves telegraph each lunge
with a crouch and a growl; hunger below 25 sets the screen edge pulsing red.

## How to play

- **WASD / arrow keys** — move
- **Hold E or click** — gather the nearest tree, rock or berry bush
- **Click a wolf** — swing the hand axe
- **1** campfire (5 wood, 3 stone) · **2** torch (2 wood) · **3** roast a berry at a campfire · **4** shelter (8 wood, 4 stone)
- **Q** — eat (roasted berries first) · **M** — mute

Day is safe to gather; night is dangerous. A campfire's light holds wolves
back, a torch carries a smaller light with you, and a shelter slowly mends
your wounds. The first night is gentler — one wolf instead of a pack, if you
have no firelight yet. Survive to dawn.

## Run it

```sh
node serve.ts
# open http://localhost:8080 in desktop Chrome
```

No build step, no network requests: every script, style and sound is a file
under `game/` (sounds are synthesized with WebAudio).

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — the page; `game/style.css` — page chrome
- `game/src/config.js` — every tunable number
- `game/src/random.js` — the seeded generator behind the vale
- `game/src/world.js` — the world, its clock, weather and the game step
- `game/src/player.js` — the forager: movement, hunger, health, eating
- `game/src/gather.js` — chopping, mining and picking
- `game/src/craft.js` — campfire, torch, roasting, shelter
- `game/src/threats.js` — the wolves of the night
- `game/src/render.js` — everything drawn on the canvas, HUD included
- `game/src/audio.js` — synthesized sound effects and ambience
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the deterministic screenshot scenes (`?shot=day|gather|night|dawn`)
- `game/src/main.js` — the loop and the title screen

MIT licensed. Built for the make.fun best-survival-game bounty.
