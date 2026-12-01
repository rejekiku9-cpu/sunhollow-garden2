// world.js — the garden itself: beds, soil moisture, growth, weather, weeds and the
// per-click tool rules. This is the file the tests lean on; it has no browser dependencies.

import {
  CAN_MAX,
  MAX_PROGRESS,
  MOISTURE_MAX,
  PLOT_COUNT,
  START_COINS,
  LOG_MAX,
  TOOL_HOE,
  TOOL_SEED,
  TOOL_WATER,
  TOOL_HAND,
  clamp,
} from './config.js';
import { CROPS, cropById, isRipe, sellPrice } from './crops.js';
import {
  isInSeason,
  rollForecast,
  rollWeather,
  seasonIndexOfDay,
  seasonOfDay,
  weatherAt,
} from './calendar.js';
import {
  addHarvest,
  addSeed,
  buySeed,
  createInventory,
  seedCount,
  sellBasket,
} from './inventory.js';
import { createRng } from './random.js';

function makePlot(index) {
  return { i: index, tilled: false, moisture: 0, weed: false, crop: null };
}

export function createWorld(seed = 1) {
  const safeSeed = (Number(seed) >>> 0) || 1;
  const rng = createRng(safeSeed);
  return {
    seed: safeSeed,
    rng,
    day: 1,
    weather: rollWeather(rng, 1),
    forecast: rollForecast(rng, 1, 4),
    plots: Array.from({ length: PLOT_COUNT }, (_, i) => makePlot(i)),
    inv: createInventory(START_COINS),
    can: CAN_MAX,
    tool: TOOL_HOE,
    selected: 0,
    log: ['The gate creaks open on a young spring morning.'],
    hint: 'Till a grassy bed with the hoe (1), then sow a seed (2).',
  };
}

export function plotAt(world, index) {
  return world.plots[index] || null;
}

export function pushLog(world, message) {
  if (!message) return;
  world.log.unshift(message);
  if (world.log.length > LOG_MAX) world.log.length = LOG_MAX;
}

export function setHint(world, message) {
  world.hint = message;
}

// ---------------------------------------------------------------- growth

// How fast a crop advances in one day, from the soil it held when the day ended.
// In-season is full speed, out-of-season half; drier soil, weeds and snow slow it.
export function growthFactor(world, plot) {
  if (!plot || !plot.crop) return 0;
  const crop = cropById(plot.crop.id);
  if (!crop) return 0;
  const season = isInSeason(crop, world.day) ? 1 : 0.5;
  const moisture = plot.moisture <= 0 ? 0 : plot.moisture < 40 ? 0.5 : plot.moisture < 75 ? 0.8 : 1;
  const weeds = plot.weed ? 0.5 : 1;
  const snow = world.weather === 'snow' ? 0.6 : 1;
  return season * moisture * weeds * snow;
}

// One day's progress for a crop, in normalized units (1 = ripe).
export function dailyProgress(world, plot) {
  if (!plot || !plot.crop) return 0;
  const crop = cropById(plot.crop.id);
  if (!crop) return 0;
  return growthFactor(world, plot) / crop.growDays;
}

// ---------------------------------------------------------------- weather on the soil

function dryPlot(world, plot, thirst) {
  if (!plot.tilled) return;
  const weather = weatherAt(world.weather);
  if (weather.waters) {
    plot.moisture = MOISTURE_MAX;
    return;
  }
  if (weather.keepsMoist) return;
  const loss = (weather.dry || 0) * (0.7 + thirst * 0.15);
  plot.moisture = Math.max(0, plot.moisture - loss);
}

// ---------------------------------------------------------------- the day

// Advance one day. Growth is taken from the moisture the bed held when the day ended,
// BEFORE that day's drying — the order the soil rules require.
export function advanceDay(world) {
  const events = [];
  const oldSeason = seasonIndexOfDay(world.day);
  const weather = weatherAt(world.weather);

  // 1. Growth, from the moisture carried into the night.
  let ripened = 0;
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    const crop = cropById(plot.crop.id);
    if (!crop) {
      plot.crop = null;
      continue;
    }
    const before = plot.crop.progress;
    const gain = dailyProgress(world, plot);
    if (gain > 0) plot.crop.progress = Math.min(MAX_PROGRESS, before + gain);
    if (before < 1 && plot.crop.progress >= 1) {
      ripened++;
      events.push(`The ${crop.name} has bloomed — take the hand (4) to it.`);
    }
  }

  // 2. The day's weather works the soil.
  for (const plot of world.plots) {
    const thirst = plot.crop ? (cropById(plot.crop.id)?.thirst ?? 1) : 1;
    dryPlot(world, plot, thirst);
  }

  // 3. A bed left bone-dry overnight can lose a growing crop.
  for (const plot of world.plots) {
    if (!plot.crop || plot.crop.progress >= 1) continue;
    if (plot.moisture <= 0 && world.rng.chance(0.4)) {
      const crop = cropById(plot.crop.id);
      events.push(`${crop ? crop.name : 'A crop'} withered in the dry soil.`);
      plot.crop = null;
    }
  }

  // 4. Weeds creep into tilled ground.
  let weedy = 0;
  for (const plot of world.plots) {
    if (!plot.tilled || plot.weed) continue;
    const odds = plot.crop ? 0.07 : 0.035;
    if (world.rng.chance(odds)) {
      plot.weed = true;
      weedy++;
    }
  }
  if (weedy > 0) events.push(`Weeds crept into ${weedy} bed${weedy === 1 ? '' : 's'} — hoe them out.`);

  // 5. Turn the page: forecast becomes today, a fresh day rolls in behind it.
  world.day += 1;
  world.weather = world.forecast.shift() || rollWeather(world.rng, world.day);
  world.forecast.push(rollWeather(world.rng, world.day + 4));
  const newWeather = weatherAt(world.weather);
  const newSeason = seasonOfDay(world.day);
  if (seasonIndexOfDay(world.day) !== oldSeason) {
    events.push(`The season turns to ${newSeason.name}.`);
  }
  if (ripened === 0 && events.length === 0) {
    events.push(`A ${newWeather.name.toLowerCase()} day breaks over the hollow.`);
  }
  if (events.length === 0) events.push(weather.note);

  for (const event of events) pushLog(world, event);
  world.hint = events[0];
  return { ok: true, events, day: world.day, ripened, weedy };
}

// ---------------------------------------------------------------- tools

export function setTool(world, tool) {
  const id = Number(tool);
  if (id >= 0 && id <= 3) world.tool = id;
  return world.tool;
}

export function cycleTool(world, delta = 1) {
  world.tool = (world.tool + delta + 4) % 4;
  return world.tool;
}

export function cycleSeed(world, delta = 1) {
  world.selected = (world.selected + delta + CROPS.length) % CROPS.length;
  return world.selected;
}

export function selectedCrop(world) {
  return CROPS[world.selected] || CROPS[0];
}

function refuse(world, message, action = 'error') {
  world.hint = message;
  return { ok: false, action, msg: message };
}

function accept(world, message, action) {
  world.hint = message;
  return { ok: true, action, msg: message };
}

export function useTool(world, index, tool = world.tool, seed = null) {
  const plot = plotAt(world, index);
  if (!plot) return refuse(world, 'There is no bed there.');

  if (tool === TOOL_HOE) {
    if (plot.crop) {
      if (plot.weed) {
        plot.weed = false;
        return accept(world, 'Weeds cleared from around the crop.', 'weed');
      }
      return refuse(world, 'Something is growing here — the hoe would cut it.', 'weed');
    }
    if (!plot.tilled) {
      plot.tilled = true;
      plot.weed = false;
      return accept(world, 'You turn the grass into a fresh bed.', 'till');
    }
    if (plot.weed) {
      plot.weed = false;
      return accept(world, 'Weeds pulled and left to dry on the path.', 'weed');
    }
    return refuse(world, 'This bed is already tilled.', 'till');
  }

  if (tool === TOOL_SEED) {
    const crop = seed === null ? selectedCrop(world) : cropById(seed) || selectedCrop(world);
    if (!plot.tilled) return refuse(world, 'Grass first. Break the ground with the hoe (1).', 'plant');
    if (plot.weed) return refuse(world, 'Weeds are in the way — clear them with the hoe.', 'plant');
    if (plot.crop) return refuse(world, 'This bed already holds a crop.', 'plant');
    if (seedCount(world.inv, crop.id) <= 0) {
      return refuse(world, `No ${crop.name} seeds left. Buy more at the market stall.`, 'plant');
    }
    addSeed(world.inv, crop.id, -1);
    plot.crop = { id: crop.id, progress: 0 };
    world.selected = Math.max(0, CROPS.findIndex((c) => c.id === crop.id));
    return accept(world, `Sowed ${crop.name}. ${seedCount(world.inv, crop.id)} seeds left.`, 'plant');
  }

  if (tool === TOOL_WATER) {
    if (!plot.tilled) return refuse(world, 'Open the soil with the hoe before watering.', 'water');
    if (world.can <= 0) return refuse(world, 'The can is empty. Refill it at the well.', 'water');
    if (plot.moisture >= MOISTURE_MAX - 2) return refuse(world, 'This bed is already soaked.', 'water');
    plot.moisture = MOISTURE_MAX;
    world.can = Math.max(0, world.can - 1);
    return accept(world, `Watered the bed. ${world.can} charge${world.can === 1 ? '' : 's'} left.`, 'water');
  }

  if (tool === TOOL_HAND) {
    if (!plot.crop) return refuse(world, 'Nothing to pick in this bed.', 'harvest');
    const crop = cropById(plot.crop.id);
    if (!isRipe(plot.crop)) {
      const left = Math.max(0, 1 - plot.crop.progress);
      return refuse(world, `${crop ? crop.name : 'The crop'} is still growing (${Math.round(left * 100)}% to go).`, 'harvest');
    }
    const amount = plot.crop.progress >= 1.3 ? 2 : 1;
    addHarvest(world.inv, plot.crop.id, amount);
    plot.crop = null;
    plot.weed = false;
    return accept(world, `Harvested ${amount} ${crop ? crop.name : 'crop'}${amount === 1 ? '' : 's'} into the basket.`, 'harvest');
  }

  return refuse(world, 'Nothing happens.');
}

// ---------------------------------------------------------------- market & well

export function buySeeds(world, cropId) {
  const crop = cropById(cropId);
  if (!crop) return refuse(world, 'The stall does not stock that.');
  const result = buySeed(world.inv, crop);
  if (!result.ok) return refuse(world, result.msg, 'buy');
  world.hint = result.msg;
  return { ok: true, action: 'buy', msg: result.msg, crop };
}

export function sellHarvest(world) {
  const result = sellBasket(world.inv, (id) => {
    const crop = cropById(id);
    return sellPrice(crop, isInSeason(crop, world.day));
  });
  if (!result.ok) return refuse(world, result.msg, 'sell');
  pushLog(world, result.msg);
  world.hint = result.msg;
  return { ok: true, action: 'sell', msg: result.msg, coins: result.coins, count: result.count };
}

export function refillCan(world) {
  if (world.can >= CAN_MAX) return refuse(world, 'The can is already full.', 'water');
  world.can = CAN_MAX;
  return accept(world, 'You fill the can at the well. Four charges.', 'water');
}

export function canUseWater(world) {
  return world.can > 0;
}

export function basketSummary(world) {
  return Object.keys(world.inv.basket)
    .filter((id) => world.inv.basket[id] > 0)
    .map((id) => {
      const crop = cropById(id);
      return {
        id,
        crop,
        count: world.inv.basket[id],
        value: sellPrice(crop, isInSeason(crop, world.day)) * world.inv.basket[id],
      };
    });
}

export function basketValue(world) {
  return basketSummary(world).reduce((n, entry) => n + entry.value, 0);
}

// Small convenience for the save format and for tests.
export function clampProgress(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return clamp(n, 0, MAX_PROGRESS);
}
