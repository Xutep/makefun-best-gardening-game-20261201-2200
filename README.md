# Sunny Patch Garden — Best Gardening Game

A cozy 2D gardening game for the make.fun bounty
`best-gardening-game-20261201-2200`. Sow seeds, water them every day,
harvest ripe crops, sell the harvest, and earn 150 coins in a 28-day season
(4 seasons x 7 days) for a 3-star harvest. Watch out for weeds.

## How to play

- **Sow seeds** — pick a seed packet (keys 1-4) and click an empty bed.
  Lettuce (2c, 2 days), Carrot (3c, 3 days), Tomato (5c, 4 days),
  Pumpkin (8c, 5 days). Buy more seeds with the `+1` button on each row.
- **Water** — pick the watering can (key 5) and click a planted bed.
  A crop grows one stage per day it was watered.
- **Harvest** — pick the basket (key 6) and click a gold-glowing `READY!` bed.
- **Sell** — the basket panel shows your harvest; sell it for coins.
- **Shovel** (key 7) — clear weeds (they choke growth) or dig up a crop.
- **End Day** (Space) — crops grow overnight, weeds may sprout, water dries.
  The season ends after day 28 and your harvest is scored (0-3 stars).

## Run it

No build step, no network: plain static files under `game/`.

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are staged deterministically with `?shot=start|play|harvest|end&seed=1`
(see `shots.json`).

## Layout

- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` (stdlib only, Node 22).
- `game/index.html` + `game/src/` — the game itself:
  `config.js` (tuning), `random.js` (seeded RNG), `world.js` (rules),
  `input.js` (mouse + keyboard), `render.js` (canvas drawing),
  `shots.js` (deterministic screenshot scenes), `main.js` (boot + loop).
- `screenshots/` — 4 real renders of the game in a browser.
- `vendor/makefun-game.ts` — the make.fun dossier library from the kit.
