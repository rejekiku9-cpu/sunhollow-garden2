// config.js — fixed layout, palette and tuning constants for Sunhollow Garden.
// Everything here is data: other modules read it, none of them change it.

export const WIDTH = 1280;
export const HEIGHT = 720;

// The seven-by-four bed grid, in canonical canvas pixels.
export const COLS = 7;
export const ROWS = 4;
export const PLOT_COUNT = COLS * ROWS;
export const TILE = 132;
export const GRID = { x: 218, y: 148, w: COLS * TILE, h: ROWS * TILE };
export const PLOT_INSET = 5;

// Chrome around the beds.
export const TOP = { x: 14, y: 12, w: 1252, h: 70 };
export const HINT = { x: 24, y: 88, w: 1232, h: 28 };
export const LEFT = { x: 14, y: 124, w: 192, h: 582 };
export const RIGHT = { x: 1150, y: 124, w: 116, h: 582 };

// Tool ids, in the order the number keys pick them.
export const TOOL_HOE = 0;
export const TOOL_SEED = 1;
export const TOOL_WATER = 2;
export const TOOL_HAND = 3;

export const TOOLS = [
  { id: TOOL_HOE, name: 'Hoe', key: '1', verb: 'till', blurb: 'Break grass into a bed, or clear weeds.' },
  { id: TOOL_SEED, name: 'Seeds', key: '2', verb: 'sow', blurb: 'Sow the selected seed in a tilled bed.' },
  { id: TOOL_WATER, name: 'Watering Can', key: '3', verb: 'water', blurb: 'Soak a bed; the can holds four charges.' },
  { id: TOOL_HAND, name: 'Hand', key: '4', verb: 'harvest', blurb: 'Pick a crop once it has bloomed.' },
];

// A warm, low-sun palette: parchment panels on dark green dusk.
export const COLORS = {
  ink: '#2c2117',
  inkSoft: '#66513a',
  inkFaint: '#8a7658',
  parchment: '#f3e5c9',
  parchmentWarm: '#ecd8b2',
  parchmentDeep: '#e0c99e',
  wood: '#4a3322',
  woodLight: '#6d4b30',
  board: '#3b2a1d',
  boardDark: '#2a1d14',
  soil: '#6b4a31',
  soilDark: '#543823',
  soilWet: '#4a3429',
  grass: '#597944',
  grassLight: '#719457',
  green: '#5d8a4a',
  greenDark: '#33502f',
  gold: '#e8b34a',
  goldDeep: '#a9731f',
  goldPale: '#f7df9a',
  water: '#6fb6d8',
  waterDeep: '#3f87ab',
  danger: '#c25a45',
  night: '#141c18',
};

export const DAYS_PER_SEASON = 16;
export const START_COINS = 34;
export const CAN_MAX = 4;
export const MOISTURE_MAX = 100;
export const MAX_PROGRESS = 1.35;
export const LOG_MAX = 9;

export const SAVE_KEY = 'sunhollow-garden:v1';
export const SAVE_VERSION = 1;

// Geometry helpers shared by input, render and the hud.
export function plotXY(index) {
  return {
    x: GRID.x + (index % COLS) * TILE,
    y: GRID.y + Math.floor(index / COLS) * TILE,
  };
}

export function plotRect(index) {
  const { x, y } = plotXY(index);
  return { x: x + PLOT_INSET, y: y + PLOT_INSET, w: TILE - PLOT_INSET * 2, h: TILE - PLOT_INSET * 2 };
}

export function plotCenter(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// The bed under a canvas point, or -1.
export function plotIndexAt(x, y) {
  if (x < GRID.x || y < GRID.y || x >= GRID.x + GRID.w || y >= GRID.y + GRID.h) return -1;
  const col = Math.floor((x - GRID.x) / TILE);
  const row = Math.floor((y - GRID.y) / TILE);
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return -1;
  return row * COLS + col;
}

export function pointIn(rect, x, y) {
  return x >= rect.x && y >= rect.y && x < rect.x + rect.w && y < rect.y + rect.h;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
