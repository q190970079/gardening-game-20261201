# gardening-game-20261201

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/q190970079/gardening-game-20261201/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/q190970079/gardening-game-20261201/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

Bloomkeeper is a gardening arcade game for the desktop browser. Tend fifteen beds through the seasons: plant radishes, carrots and pumpkins, water them as they grow, harvest ripe crops for score and coins, buy more seeds, and chase pests away before they eat a ripe bed or a neglected crop wilts — each costs one of your three hearts. The HUD keeps the score top centre, hearts in the corner, and the season calendar, seed pouch and harvest basket always on screen. All art is drawn in code and all sound is synthesised with WebAudio; the game makes no network requests.

Controls: WASD or arrow keys walk, SPACE plants, waters or harvests the nearest bed, walking into a pest shoos it, 1-3 picks a seed, B buys a seed, P pauses, R restarts. Clicking a bed or pest walks the keeper there; clicking the seed pouch selects or buys.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser

# hand-in program (copies game/ and screenshots/ to out/ and writes dossier.json):
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=k2f0jehz&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
