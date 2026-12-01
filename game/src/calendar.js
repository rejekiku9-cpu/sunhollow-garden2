// calendar.js — seasons, day arithmetic, weather kinds and the deterministic forecast.
// Pure functions only: world.js holds the mutable day counter and calls in here.

import { DAYS_PER_SEASON } from './config.js';
import { weightedPick } from './random.js';

export const SEASON_COUNT = 4;

export const SEASONS = [
  {
    id: 0,
    name: 'Spring',
    days: 16,
    color: '#7fae63',
    sky: '#8fbf7a',
    note: 'Dewgrain and Cloudberry thrive.',
  },
  {
    id: 1,
    name: 'Summer',
    days: 16,
    color: '#d9a13f',
    sky: '#e6b65d',
    note: 'Emberbell and Sunspice love the heat.',
  },
  {
    id: 2,
    name: 'Autumn',
    days: 16,
    color: '#c07a45',
    sky: '#c98a5a',
    note: 'Goldroot and Moongourd ripen.',
  },
  {
    id: 3,
    name: 'Winter',
    days: 16,
    color: '#7d939e',
    sky: '#aebfc8',
    note: 'Frostleaf and Rainpetal endure the cold.',
  },
];

export const WEATHERS = {
  sunny: {
    id: 'sunny',
    name: 'Sunny',
    dry: 30,
    ink: '#b07d22',
    note: 'Bright and drying.',
  },
  cloudy: {
    id: 'cloudy',
    name: 'Cloudy',
    dry: 14,
    ink: '#6f7d84',
    note: 'Soft light, slow drying.',
  },
  rain: {
    id: 'rain',
    name: 'Rain',
    dry: 0,
    waters: true,
    ink: '#3f87ab',
    note: 'Every tilled bed is soaked.',
  },
  heat: {
    id: 'heat',
    name: 'Heat Wave',
    dry: 55,
    ink: '#c25a45',
    note: 'The soil bakes by evening.',
  },
  snow: {
    id: 'snow',
    name: 'Snow',
    dry: 0,
    keepsMoist: true,
    growth: 0.6,
    ink: '#6b8fa3',
    note: 'Moisture stays, but growth slows.',
  },
};

export const WEATHER_IDS = ['sunny', 'cloudy', 'rain', 'heat', 'snow'];

// Seasonal weather odds. Snow only falls in winter; heat waves mostly in summer.
const ODDS = [
  { sunny: 40, cloudy: 25, rain: 25, heat: 10, snow: 0 },
  { sunny: 45, cloudy: 15, rain: 15, heat: 25, snow: 0 },
  { sunny: 35, cloudy: 30, rain: 25, heat: 10, snow: 0 },
  { sunny: 20, cloudy: 30, rain: 5, heat: 0, snow: 45 },
];

export function seasonIndexOfDay(day) {
  const n = Math.max(1, Math.floor(day));
  return Math.floor((n - 1) / DAYS_PER_SEASON) % SEASON_COUNT;
}

export function dayOfSeason(day) {
  const n = Math.max(1, Math.floor(day));
  return ((n - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonOfDay(day) {
  return SEASONS[seasonIndexOfDay(day)];
}

export function yearOfDay(day) {
  return Math.floor((Math.max(1, Math.floor(day)) - 1) / (DAYS_PER_SEASON * SEASON_COUNT)) + 1;
}

export function isInSeason(crop, day) {
  return !!crop && crop.season === seasonIndexOfDay(day);
}

export function seasonMultiplier(crop, day) {
  return isInSeason(crop, day) ? 1.5 : 0.7;
}

// The four-day window a forecast covers, starting with tomorrow.
export function forecastDay(day, offset) {
  return Math.max(1, Math.floor(day)) + offset;
}

export function rollWeather(rng, day) {
  const odds = ODDS[seasonIndexOfDay(day)];
  const entries = WEATHER_IDS.filter((id) => (odds[id] || 0) > 0).map((id) => ({ id, weight: odds[id] }));
  return weightedPick(rng, entries).id;
}

// Next `count` days' weather ids, in order (tomorrow first).
export function rollForecast(rng, day, count = 4) {
  const out = [];
  for (let k = 1; k <= count; k++) out.push(rollWeather(rng, day + k));
  return out;
}

export function weatherAt(id) {
  return WEATHERS[id] || WEATHERS.sunny;
}
