# gardening-game-20261201

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/q190970079/gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/q190970079/gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Bloomkeeper is a complete gardening game that plays offline in a desktop browser: tend fifteen beds through the seasons, plant radishes, carrots and pumpkins, keep the soil watered so crops grow fast, harvest ripe crops for coins and points, and chase beetle pests off before they eat your harvest. A ripe crop eaten or left to wilt costs one of your three hearts, and each new day brings faster pests.

## Run it

```sh
node serve.ts
```

Then open http://127.0.0.1:8080/index.html in desktop Chrome. To produce the entry hand-in (game, screenshots and dossier) the way the grader does:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- Walk with WASD or the arrow keys, or click a bed or pest to walk there.
- Press SPACE (or click a bed) to plant, water, harvest or clear it — one press does the right job.
- Select seeds with keys 1-3 or the seed pouch; press B to buy more seeds with harvest coins.
- Watered soil darkens and grows crops faster; dry beds grow slowly.
- Walk into a pest to shoo it off for bonus points. Harvest ripe crops before they wilt.
- Survive Spring, Summer, Autumn and Winter: the season calendar, hearts, score, seed pouch and harvest basket are always on screen.

## Layout

- `game/` — the playable game as static files (Canvas 2D, procedural art, synthesized WebAudio sound, no network requests).
- `screenshots/` — four real renders of the game: title, mid-day play, a pest-heavy summer day, and game over.
- `main.ts` — the hand-in program that copies the game and screenshots and writes `dossier.json`.
- `serve.ts` — a small static server for playing locally.

---

<sub>Entered on [make.fun](https://make.fun/?ref=k2f0jehz&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
