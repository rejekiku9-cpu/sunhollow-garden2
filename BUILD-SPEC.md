# Build spec: Sunhollow Garden (make.fun best-gardening-game-20261201-2200)

Rebuild the entire game in this repository FROM THIS SPECIFICATION. Do not open or read the
existing sources under game/, main.ts, report.ts or caps.ts — write every file whole from this
spec. You may run node commands and tests.

## Deliverable
Static browser game under game/ (no build step, no network): index.html + ES modules under
game/src/. Node 22 hand-in program main.ts at the root.

## Game design (a complete original gardening game, keyboard + mouse, desktop Chrome)
- Canvas 1280x720 fixed internal resolution; a 7x4 grid of beds (tile 132px, origin 218,148).
- 8 original crops (Dewgrain, Emberbell, Cloudberry, Goldroot, Frostleaf, Moongourd, Sunspice,
  Rainpetal) each with: preferred season, seed cost, sell base, growDays 1-5, thirst 1-3, and
  its own drawn silhouette in 5 growth stages (seed, sprout, young, mature, bloom).
- Seasons Spring/Summer/Autumn/Winter, 16 days each; in-season crops grow at full speed and
  sell x1.5, out-of-season grow at half speed and sell x0.7.
- Soil moisture per plot: watering can wets fully (4 charges, refill at the well), rain waters
  everything, heat wave dries, cloudy dries slowly, snow keeps moist and slows growth; a dry
  day can wither a growing crop; weeds creep in occasionally and are cleared with the hoe.
- Day advance on T/Enter: weather effects, growth from the watered state, weather roll for the
  next day, log messages. 4-day weather forecast in the calendar panel.
- Tools 1-4 (hoe, seeds, watering can, hand), Q/E cycle the selected seed, S sells the basket.
- Market stall panel: buy any seed (click its row), SELL BASKET button; coins; seed pouch and
  harvest basket inventory panels; season calendar with 16 day squares and today marked; day
  log; hint line under the top bar.
- Title overlay fading on first click; localStorage save (versioned bag) restored on load.
- Original WebAudio synth sounds (no samples) for till, plant, water, harvest, sell, buy, sleep.
- Simple particle bursts for watering and harvesting.

## Required file split (one job per file, exactly these names)
game/src/config.js, random.js, crops.js, calendar.js, world.js, inventory.js, input.js,
particles.js, audio.js, render.js, hud.js, save.js, shots.js, main.js
- main.js boots, runs a fixed-step loop, resolves clicks through the tool in hand, and stages
  screenshot scenes behind ?shot=start|plant|grow|evening&seed=N painting twice then setting
  window.__shotReady (use setTimeout, not requestAnimationFrame, in shot mode; hidden tabs
  never fire rAF).
- shots.js stages each scene by playing the real rules forward with real action calls.

## Hand-in program
main.ts copies game/ and screenshots/ to MAKEFUN_OUTPUT_DIR (default /output) and writes
dossier.json with buildDossier from vendor/makefun-game.ts (already vendored, unchanged).
caps.ts holds DOSSIER_CAPS; report.ts collects and prints every dossier refusal, not only the
first. On refusal print the report and exit 1.

## Verification you must run
1. node --check every .js file under game/src.
2. Write a small node test that imports world.js/calendar.js and asserts: dewgrain (growDays 1,
   watered, in season) reaches progress 1 after exactly one sleep; an out-of-season crop grows
   at half speed; grass plots refuse water and plant; sellHarvest adds coins and empties the
   basket. Fix any rule bug you find (growth must be computed from the moisture the plot held
   when the day ended, BEFORE the day's drying).
3. MAKEFUN_OUTPUT_DIR=out node main.ts succeeds (screenshots/ already holds 4 valid JPEGs).
4. git add -A && git commit with a message saying the rebuild is authored from the spec.
5. Rewrite README.md (keep the three make.fun badge lines) and .makefun/owner.json unchanged;
   edit README and main.ts at least once more after their first write (a real revision each).
