// save.js — a versioned localStorage bag. The save is small and defensive: a
// damaged or stale bag is dropped rather than half-restored.

import { CAN_MAX, LOG_MAX, PLOT_COUNT, SAVE_KEY, SAVE_VERSION } from './config.js';
import { CROPS, cropById } from './crops.js';
import { WEATHER_IDS, rollForecast } from './calendar.js';
import { clampProgress, createWorld } from './world.js';

function cleanCountMap(source) {
  const out = {};
  if (!source || typeof source !== 'object') return out;
  for (const crop of CROPS) {
    const value = Number(source[crop.id]);
    if (Number.isInteger(value) && value > 0) out[crop.id] = Math.min(value, 9999);
  }
  return out;
}

export function serializeWorld(world) {
  return {
    v: SAVE_VERSION,
    seed: world.seed,
    rngState: world.rng.state,
    day: world.day,
    weather: world.weather,
    forecast: world.forecast.slice(0, 6),
    can: world.can,
    tool: world.tool,
    selected: world.selected,
    inv: {
      coins: Math.max(0, Math.floor(world.inv.coins)),
      seeds: cleanCountMap(world.inv.seeds),
      basket: cleanCountMap(world.inv.basket),
    },
    plots: world.plots.map((plot) => ({
      tilled: !!plot.tilled,
      moisture: Math.round(plot.moisture),
      weed: !!plot.weed,
      crop: plot.crop && cropById(plot.crop.id) ? { id: plot.crop.id, progress: clampProgress(plot.crop.progress) } : null,
    })),
    log: world.log.filter((line) => typeof line === 'string').slice(0, LOG_MAX),
    hint: typeof world.hint === 'string' ? world.hint : '',
  };
}

export function restoreWorld(data) {
  if (!data || typeof data !== 'object' || data.v !== SAVE_VERSION) return null;
  const seed = Number(data.seed);
  if (!Number.isFinite(seed)) return null;
  const world = createWorld(seed >>> 0);
  const day = Number(data.day);
  world.day = Number.isInteger(day) && day >= 1 ? day : 1;
  world.weather = WEATHER_IDS.includes(data.weather) ? data.weather : world.weather;
  if (Array.isArray(data.forecast) && data.forecast.length === 4 && data.forecast.every((id) => WEATHER_IDS.includes(id))) {
    world.forecast = data.forecast.slice();
  } else {
    world.forecast = rollForecast(world.rng, world.day, 4);
  }

  if (Array.isArray(data.plots) && data.plots.length === PLOT_COUNT) {
    for (let i = 0; i < PLOT_COUNT; i++) {
      const src = data.plots[i] || {};
      const plot = world.plots[i];
      plot.tilled = !!src.tilled;
      plot.weed = !!src.weed;
      const moisture = Number(src.moisture);
      plot.moisture = Number.isFinite(moisture) ? Math.max(0, Math.min(100, moisture)) : 0;
      const crop = src.crop && cropById(src.crop.id) ? src.crop : null;
      plot.crop = crop ? { id: crop.id, progress: clampProgress(crop.progress) } : null;
      if (!plot.tilled) {
        plot.crop = null;
        plot.weed = false;
        plot.moisture = 0;
      }
    }
  }

  const inv = data.inv && typeof data.inv === 'object' ? data.inv : {};
  world.inv.coins = Math.max(0, Math.floor(Number(inv.coins) || 0));
  world.inv.seeds = cleanCountMap(inv.seeds);
  world.inv.basket = cleanCountMap(inv.basket);

  const can = Number(data.can);
  world.can = Number.isInteger(can) ? Math.max(0, Math.min(CAN_MAX, can)) : CAN_MAX;
  const tool = Number(data.tool);
  world.tool = Number.isInteger(tool) && tool >= 0 && tool <= 3 ? tool : 0;
  const selected = Number(data.selected);
  world.selected = Number.isInteger(selected) && selected >= 0 && selected < CROPS.length ? selected : 0;
  if (Array.isArray(data.log)) world.log = data.log.filter((line) => typeof line === 'string').slice(0, LOG_MAX);
  if (typeof data.hint === 'string') world.hint = data.hint;
  const rngState = Number(data.rngState);
  if (Number.isFinite(rngState)) world.rng.state = rngState >>> 0;
  return world;
}

function storageOf(storage) {
  if (storage) return storage;
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function saveGame(world, storage = null) {
  const bag = storageOf(storage);
  if (!bag) return false;
  try {
    bag.setItem(SAVE_KEY, JSON.stringify(serializeWorld(world)));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(storage = null) {
  const bag = storageOf(storage);
  if (!bag) return null;
  try {
    const raw = bag.getItem(SAVE_KEY);
    if (!raw) return null;
    return restoreWorld(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearGame(storage = null) {
  const bag = storageOf(storage);
  if (!bag) return;
  try {
    bag.removeItem(SAVE_KEY);
  } catch {
    /* storage unavailable: nothing to clear */
  }
}
