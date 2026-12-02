[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/rejekiku9-cpu/sunhollow-garden2/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/rejekiku9-cpu/sunhollow-garden2/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Sunhollow Garden

A small, complete gardening game for the browser. Seven by four beds, eight original crops,
sixteen-day seasons, weather that actually dries the soil, and a hollow that grows while you
sleep. Everything is drawn with the canvas and every sound is synthesised — no images, no
audio files, no network, no build step.

## Play

The game is static files under `game/`. ES modules need an HTTP origin, so serve the folder
rather than opening the file directly:

```sh
node serve.ts --dir game --port 8080
# open http://127.0.0.1:8080/
```

Any static server works (`python3 -m http.server -d game 8080` is fine too). The game runs
offline and saves your garden in `localStorage` between visits.

## Controls

| Input | Action |
| --- | --- |
| `1` `2` `3` `4` | Hoe, Seeds, Watering Can, Hand |
| `Q` / `E` | Cycle the selected seed |
| Click a bed | Use the tool in hand on that bed |
| Click a market row | Buy that seed |
| Click the pouch row | Select that seed |
| `SELL BASKET` / `S` | Sell everything in the basket |
| `WELL` / `R` | Refill the watering can (four charges) |
| `T` or `Enter` | Sleep; the day advances |
| `M` | Mute or unmute |

## How the hollow works

- **Beds.** A new bed is grass. Hoe it into soil, sow a seed, and keep the soil wet. Weeds
  creep in overnight and halve growth until the hoe clears them.
- **Water.** The can holds four charges. Rain soaks every tilled bed for free; sun and heat
  dry the soil, clouds dry it slowly, and snow keeps it moist while slowing growth.
- **Growth.** A crop needs `growDays` watered, in-season days. Growth is measured from the
  moisture the bed held when the day ended, *before* that day's drying — so a bed watered in
  the evening always credits that water. Out-of-season crops grow at half speed.
- **A dry day bites.** A growing crop left in bone-dry soil overnight can wither.
- **Seasons.** Spring, Summer, Autumn, Winter; sixteen days each. In-season crops grow at full
  speed and sell for ×1.5. Out-of-season crops grow at half speed and sell for ×0.7.
- **Weather.** Sunny, Cloudy, Rain, Heat Wave and Snow. The calendar panel shows the next four
  days, and the forecast is the weather you will actually get.

## The eight crops

| Crop | Season | Seed | Sells | Days | Thirst |
| --- | --- | ---: | ---: | ---: | ---: |
| Dewgrain | Spring | 8 | 22 | 1 | 1 |
| Emberbell | Summer | 18 | 48 | 3 | 2 |
| Cloudberry | Spring | 24 | 62 | 4 | 2 |
| Goldroot | Autumn | 30 | 84 | 4 | 2 |
| Frostleaf | Winter | 22 | 58 | 3 | 1 |
| Moongourd | Autumn | 36 | 104 | 5 | 3 |
| Sunspice | Summer | 28 | 78 | 4 | 3 |
| Rainpetal | Winter | 26 | 70 | 3 | 2 |

Prices shown are the base price; the season multiplier is applied when you sell.

## The screen

- **Top bar** — season and day, today's weather, coins, watering-can charges, the tool in
  hand, the well and the sleep button.
- **Market stall** (left) — click any row to buy a seed; the colour bar marks the selected
  seed. Below it: the harvest basket with a live sale value and the `SELL BASKET` button, the
  seed pouch, and a card describing the selected crop.
- **The beds** (centre) — hover a bed to outline it; ripe crops glow.
- **Calendar** (right) — sixteen day squares with today ringed, the four-day forecast, and
  the day log.

## Project layout

`game/index.html` plus fourteen ES modules, one job each:

| File | Job |
| --- | --- |
| `game/src/config.js` | Canvas geometry, palette, tool and tuning constants |
| `game/src/random.js` | Deterministic PRNG and weighted picks |
| `game/src/crops.js` | The eight crops and growth-stage helpers |
| `game/src/calendar.js` | Seasons, day arithmetic, weather and forecast |
| `game/src/world.js` | Beds, moisture, growth, weeds, day turn, tool rules |
| `game/src/inventory.js` | Coins, seed pouch and basket |
| `game/src/input.js` | Keyboard and pointer plumbing |
| `game/src/particles.js` | Bursts for water, soil, harvest and coins |
| `game/src/audio.js` | WebAudio synth sounds (no samples) |
| `game/src/render.js` | Backdrop, beds, crop silhouettes and particles |
| `game/src/hud.js` | Panels, calendar, log, title card and hit testing |
| `game/src/save.js` | Versioned `localStorage` save and restore |
| `game/src/shots.js` | The `?shot=` scenes, staged with real actions |
| `game/src/main.js` | Boot, fixed-step loop, click dispatch |

## Screenshots

`screenshots/` holds four renders of the real game, taken through the `?shot=` scenes:

- `?shot=start` — the title card over a fresh hollow
- `?shot=plant` — first sowings, one night on
- `?shot=grow` — a mixed spring garden with blooms ready
- `?shot=evening` — a sold basket and a garden at dusk

## Verification

```sh
for f in game/src/*.js; do node --check "$f"; done
node --test test/rules.test.mjs
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory, prints every dossier
refusal (not only the first) if the entry is refused, and otherwise writes `dossier.json`.
The dossier caps live in `caps.ts` and the refusal collector in `report.ts`.

## License

MIT — see `LICENSE`.
