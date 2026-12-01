// hud.js — the parchment interface: top bar, hint line, market stall, basket,
// seed pouch, season calendar, forecast, day log and the title card.
// Hit testing lives here too so main.js can resolve clicks against the same geometry.

import { COLORS, LEFT, RIGHT, TOP, WIDTH, HEIGHT, TOOLS, pointIn } from './config.js';
import { CROPS, sellPrice } from './crops.js';
import { dayOfSeason, seasonOfDay, weatherAt } from './calendar.js';
import { basketSummary, basketValue } from './world.js';

const TAU = Math.PI * 2;
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

const CHIPS = {
  season: { x: 268, y: 24, w: 172, h: 46 },
  weather: { x: 448, y: 24, w: 148, h: 46 },
  coins: { x: 604, y: 24, w: 124, h: 46 },
  can: { x: 736, y: 24, w: 148, h: 46 },
  tool: { x: 892, y: 24, w: 168, h: 46 },
  well: { x: 1068, y: 24, w: 84, h: 46 },
  sleep: { x: 1160, y: 24, w: 94, h: 46 },
};

const MARKET = { x: 22, y: 170, w: 176, rowH: 24 };
export const SELL = { x: 22, y: 476, w: 176, h: 30 };
const POUCH = { x: 24, y: 548, w: 82, h: 19, colW: 86, rowH: 21 };

// Centers of the main push-buttons, for particle bursts in main.js.
export const SPOTS = {
  sell: { x: SELL.x + SELL.w / 2, y: SELL.y + SELL.h / 2 },
  well: { x: 1110, y: 47 },
  sleep: { x: 1207, y: 47 },
};

export function marketRect(k) {
  return { x: MARKET.x, y: MARKET.y + k * MARKET.rowH, w: MARKET.w, h: MARKET.rowH - 2 };
}

export function pouchRect(k) {
  return {
    x: POUCH.x + (k % 2) * POUCH.colW,
    y: POUCH.y + Math.floor(k / 2) * POUCH.rowH,
    w: POUCH.w,
    h: POUCH.h,
  };
}

export function hitTest(x, y) {
  if (pointIn(CHIPS.well, x, y)) return { type: 'well' };
  if (pointIn(CHIPS.sleep, x, y)) return { type: 'sleep' };
  if (pointIn(CHIPS.tool, x, y)) return { type: 'tool' };
  if (pointIn(SELL, x, y)) return { type: 'sell' };
  for (let k = 0; k < CROPS.length; k++) {
    if (pointIn(marketRect(k), x, y)) return { type: 'buy', index: k };
    if (pointIn(pouchRect(k), x, y)) return { type: 'select', index: k };
  }
  return null;
}

// ---------------------------------------------------------------- primitives

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function label(ctx, str, x, y, size, color, options = {}) {
  ctx.font = `${options.weight ? `${options.weight} ` : ''}${size}px ${options.serif ? SERIF : SANS}`;
  ctx.fillStyle = color;
  ctx.textAlign = options.align || 'left';
  ctx.textBaseline = options.baseline || 'alphabetic';
  ctx.fillText(str, x, y, options.maxWidth);
}

function fit(ctx, str, maxWidth) {
  if (ctx.measureText(str).width <= maxWidth) return str;
  let out = str;
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) out = out.slice(0, -1);
  return `${out}…`;
}

function wrap(ctx, str, maxWidth) {
  const words = String(str).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [''];
}

function panel(ctx, rect, options = {}) {
  const { fill = COLORS.parchment, stroke = COLORS.wood, radius = 14, shadow = true } = options;
  ctx.save();
  if (shadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 5;
  }
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, radius);
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();
  roundRect(ctx, rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, radius - 3);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 250, 234, 0.45)';
  ctx.stroke();
  ctx.restore();
}

function chip(ctx, rect, fill = 'rgba(255, 249, 235, 0.5)') {
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 11);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(74, 51, 34, 0.18)';
  ctx.stroke();
}

function coin(ctx, cx, cy, r) {
  const g = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  g.addColorStop(0, '#f7df9a');
  g.addColorStop(0.55, COLORS.gold);
  g.addColorStop(1, '#b07d22');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = COLORS.goldDeep;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 248, 219, 0.8)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.55, 0, TAU);
  ctx.stroke();
}

function drop(ctx, cx, cy, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 1.5);
  ctx.bezierCurveTo(cx + r * 0.95, cy - r * 0.2, cx + r, cy + r * 0.75, cx, cy + r);
  ctx.bezierCurveTo(cx - r, cy + r * 0.75, cx - r * 0.95, cy - r * 0.2, cx, cy - r * 1.5);
  ctx.fill();
}

function weatherIcon(ctx, id, cx, cy, r) {
  const ink = weatherAt(id).ink;
  ctx.save();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  if (id === 'sunny' || id === 'heat') {
    const rays = id === 'heat' ? 10 : 8;
    for (let k = 0; k < rays; k++) {
      const a = (k / rays) * TAU;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r * 0.78, cy + Math.sin(a) * r * 0.78);
      ctx.lineTo(cx + Math.cos(a) * r * 1.15, cy + Math.sin(a) * r * 1.15);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.58, 0, TAU);
    ctx.fill();
    if (id === 'heat') {
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy + r * 1.4);
      ctx.quadraticCurveTo(cx - r * 0.4, cy + r * 1.05, cx, cy + r * 1.4);
      ctx.quadraticCurveTo(cx + r * 0.5, cy + r * 1.75, cx + r, cy + r * 1.4);
      ctx.stroke();
    }
  } else if (id === 'cloudy' || id === 'rain') {
    ctx.beginPath();
    ctx.arc(cx - r * 0.5, cy + r * 0.1, r * 0.46, 0, TAU);
    ctx.arc(cx + r * 0.05, cy - r * 0.22, r * 0.58, 0, TAU);
    ctx.arc(cx + r * 0.55, cy + r * 0.1, r * 0.42, 0, TAU);
    ctx.rect(cx - r * 0.5, cy + r * 0.05, r * 1.05, r * 0.55);
    ctx.fill();
    if (id === 'rain') {
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#3f87ab';
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(cx + k * r * 0.5, cy + r * 0.8);
        ctx.lineTo(cx + k * r * 0.5 - r * 0.16, cy + r * 1.25);
        ctx.stroke();
      }
    }
  } else if (id === 'snow') {
    ctx.lineWidth = 1.4;
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
    ctx.fillStyle = ink;
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, 1.4, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

function toolIcon(ctx, tool, cx, cy, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  if (tool === 0) {
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy + 9);
    ctx.lineTo(cx + 5, cy - 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 2, cy - 5);
    ctx.lineTo(cx + 10, cy - 9);
    ctx.lineTo(cx + 11, cy - 2);
    ctx.closePath();
    ctx.fill();
  } else if (tool === 1) {
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath();
      ctx.ellipse(cx + k * 6, cy + (k === 0 ? -3 : 4), 2.6, 4, 0.6, 0, TAU);
      ctx.fill();
    }
  } else if (tool === 2) {
    ctx.beginPath();
    ctx.rect(cx - 7, cy - 3, 11, 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 4, cy - 2);
    ctx.lineTo(cx + 11, cy - 7);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 1, cy - 5, 3, Math.PI, TAU);
    ctx.stroke();
    drop(ctx, cx + 11, cy + 1, 2, color);
  } else {
    ctx.beginPath();
    ctx.arc(cx - 1, cy + 1, 6, 0, TAU);
    ctx.stroke();
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(cx - 1 - 4 + k * 4, cy - 2);
      ctx.lineTo(cx - 1 - 4 + k * 4, cy - 9);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- top bar

export function drawHud(ctx, game, time) {
  const world = game.world;
  panel(ctx, TOP, { radius: 16 });
  drawTop(ctx, game, time);
  drawHint(ctx, game);
  drawLeft(ctx, game);
  drawRight(ctx, game);
  drawTitle(ctx, game, time);
}

function drawTop(ctx, game, time) {
  const world = game.world;
  const season = seasonOfDay(world.day);
  const weather = weatherAt(world.weather);

  label(ctx, 'SUNHOLLOW', 34, 45, 21, COLORS.ink, { weight: 'bold', serif: true });
  label(ctx, 'G A R D E N', 34, 59, 8.5, COLORS.goldDeep, { weight: 'bold' });
  label(ctx, 'a garden at the edge of dusk', 34, 72, 7.5, COLORS.inkSoft, { serif: true });

  const seasonChip = CHIPS.season;
  chip(ctx, seasonChip);
  ctx.fillStyle = season.color;
  ctx.beginPath();
  ctx.arc(282, 47, 8, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  label(ctx, season.name, 296, 43, 14, COLORS.ink, { weight: 'bold', serif: true });
  label(ctx, `Day ${dayOfSeason(world.day)} of 16`, 296, 56, 8.5, COLORS.inkSoft);
  label(ctx, `Year ${Math.floor((world.day - 1) / 64) + 1}`, 296, 66, 7.5, COLORS.inkFaint);

  chip(ctx, CHIPS.weather);
  weatherIcon(ctx, world.weather, 465, 46, 9);
  label(ctx, weather.name, 482, 43, 12, COLORS.ink, { weight: 'bold' });
  label(ctx, fit(ctx, weather.note, 100), 482, 56, 7.5, COLORS.inkSoft);

  chip(ctx, CHIPS.coins);
  coin(ctx, 620, 47, 9);
  label(ctx, String(world.inv.coins), 636, 52, 17, COLORS.ink, { weight: 'bold' });
  label(ctx, 'coins', 636, 64, 7.5, COLORS.inkFaint);

  chip(ctx, CHIPS.can);
  for (let k = 0; k < 4; k++) {
    const full = k < world.can;
    drop(ctx, 754 + k * 15, 44, 4.2, full ? COLORS.water : 'rgba(63, 135, 171, 0.22)');
  }
  label(ctx, `${world.can} / 4 charges`, 754, 62, 7.5, COLORS.inkSoft);

  const toolChip = CHIPS.tool;
  chip(ctx, toolChip, 'rgba(255, 249, 235, 0.72)');
  const tool = TOOLS[world.tool];
  roundRect(ctx, toolChip.x + 8, 33, 22, 22, 6);
  ctx.fillStyle = COLORS.wood;
  ctx.fill();
  label(ctx, tool.key, toolChip.x + 19, 49, 12, COLORS.parchment, { weight: 'bold', align: 'center' });
  toolIcon(ctx, world.tool, toolChip.x + 48, 45, COLORS.wood);
  label(ctx, tool.name, toolChip.x + 62, 43, 12, COLORS.ink, { weight: 'bold' });
  label(ctx, 'click to switch', toolChip.x + 62, 56, 7.5, COLORS.inkFaint);

  chip(ctx, CHIPS.well, 'rgba(255, 249, 235, 0.72)');
  drawWell(ctx, 1110, 38);
  label(ctx, 'WELL', 1110, 57, 9.5, COLORS.ink, { weight: 'bold', align: 'center' });
  label(ctx, 'refill', 1110, 66, 7, COLORS.inkFaint, { align: 'center' });

  const sleep = CHIPS.sleep;
  roundRect(ctx, sleep.x, sleep.y, sleep.w, sleep.h, 11);
  const g = ctx.createLinearGradient(sleep.x, sleep.y, sleep.x, sleep.y + sleep.h);
  g.addColorStop(0, '#f7df9a');
  g.addColorStop(1, COLORS.gold);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = COLORS.goldDeep;
  ctx.lineWidth = 1.2;
  ctx.stroke();
  label(ctx, 'SLEEP', 1207, 46, 12, COLORS.ink, { weight: 'bold', align: 'center' });
  label(ctx, 'T / Enter', 1207, 59, 7.5, 'rgba(58, 42, 26, 0.75)', { align: 'center' });
}

function drawWell(ctx, cx, cy) {
  ctx.save();
  ctx.strokeStyle = COLORS.wood;
  ctx.fillStyle = COLORS.woodLight;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - 11, cy + 2);
  ctx.lineTo(cx, cy - 10);
  ctx.lineTo(cx + 11, cy + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8b8f92';
  ctx.beginPath();
  ctx.arc(cx, cy + 7, 7, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#33464c';
  ctx.beginPath();
  ctx.arc(cx, cy + 7, 3.5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = COLORS.wood;
  ctx.beginPath();
  ctx.moveTo(cx - 9, cy + 2);
  ctx.lineTo(cx - 9, cy + 9);
  ctx.moveTo(cx + 9, cy + 2);
  ctx.lineTo(cx + 9, cy + 9);
  ctx.stroke();
  ctx.restore();
}

function drawHint(ctx, game) {
  const world = game.world;
  ctx.save();
  // A tiny sprig instead of an icon font.
  ctx.strokeStyle = '#8db06a';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(32, 112);
  ctx.quadraticCurveTo(34, 102, 40, 98);
  ctx.stroke();
  ctx.fillStyle = '#8db06a';
  ctx.beginPath();
  ctx.ellipse(38, 101, 4, 2, -0.7, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(31, 106, 3.4, 1.8, 0.7, 0, TAU);
  ctx.fill();

  ctx.font = `italic 12px ${SANS}`;
  ctx.fillStyle = 'rgba(240, 228, 202, 0.92)';
  ctx.textAlign = 'left';
  const hint = fit(ctx, world.hint || '', 980);
  ctx.fillText(hint, 50, 107);

  ctx.font = `9.5px ${SANS}`;
  ctx.fillStyle = 'rgba(240, 228, 202, 0.5)';
  ctx.textAlign = 'right';
  ctx.fillText('1–4 tools · Q/E seed · S sell · T sleep · M mute', 1250, 107);
  ctx.restore();
  ctx.strokeStyle = 'rgba(240, 228, 202, 0.12)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(28, 116);
  ctx.lineTo(1252, 116);
  ctx.stroke();
}

// ---------------------------------------------------------------- left column

function drawLeft(ctx, game) {
  const world = game.world;
  panel(ctx, LEFT);

  label(ctx, 'MARKET STALL', 24, 146, 11, COLORS.wood, { weight: 'bold' });
  label(ctx, 'click a row to buy a seed', 24, 158, 7.5, COLORS.inkFaint);

  const pointer = game.pointer || { x: -1, y: -1 };
  for (let k = 0; k < CROPS.length; k++) {
    const crop = CROPS[k];
    const rect = marketRect(k);
    const cy = rect.y + rect.h / 2;
    const hover = pointIn(rect, pointer.x, pointer.y);
    const affordable = world.inv.coins >= crop.cost;
    if (hover) {
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      ctx.fill();
    }
    if (world.selected === k) {
      roundRect(ctx, rect.x + 2, rect.y + 4, 3, rect.h - 8, 2);
      ctx.fillStyle = COLORS.goldDeep;
      ctx.fill();
    }
    ctx.globalAlpha = affordable ? 1 : 0.42;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(rect.x + 13, cy, 5.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(rect.x + 10, cy - 4, 2.6, 1.6, -0.7, 0, TAU);
    ctx.fill();
    label(ctx, crop.name, rect.x + 24, cy + 3.5, 10.5, COLORS.ink);
    ctx.font = `bold 10px ${SANS}`;
    const costWidth = ctx.measureText(String(crop.cost)).width;
    label(ctx, String(crop.cost), rect.x + rect.w - 5, cy + 3.5, 10, COLORS.goldDeep, { weight: 'bold', align: 'right' });
    coin(ctx, rect.x + rect.w - 11 - costWidth, cy - 1, 4.6);
    const season = seasonOfDay(1 + crop.season * 16);
    ctx.fillStyle = season.color;
    ctx.globalAlpha = affordable ? 0.8 : 0.35;
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 2, rect.y + 4, 2.2, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // Basket.
  ctx.strokeStyle = 'rgba(74, 51, 34, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(22, 366);
  ctx.lineTo(198, 366);
  ctx.stroke();

  const entries = basketSummary(world);
  const total = basketValue(world);
  label(ctx, 'HARVEST BASKET', 24, 386, 11, COLORS.wood, { weight: 'bold' });
  label(ctx, total > 0 ? 'in-season crops sell ×1.5' : 'nothing picked yet', 24, 398, 7.5, COLORS.inkFaint);

  if (entries.length === 0) {
    label(ctx, 'Empty. Harvest a bloomed crop.', 28, 424, 9, COLORS.inkFaint);
  } else {
    const shown = entries.slice(0, 4);
    for (let k = 0; k < shown.length; k++) {
      const entry = shown[k];
      const y = 414 + k * 15;
      ctx.fillStyle = entry.crop ? entry.crop.fruit : COLORS.green;
      ctx.beginPath();
      ctx.arc(30, y - 3, 4, 0, TAU);
      ctx.fill();
      label(ctx, entry.crop ? entry.crop.name : entry.id, 40, y, 9.5, COLORS.ink);
      label(ctx, `×${entry.count}`, 118, y, 9.5, COLORS.inkSoft);
      label(ctx, `${entry.value}c`, 192, y, 9.5, COLORS.goldDeep, { weight: 'bold', align: 'right' });
    }
    if (entries.length > 4) label(ctx, `+${entries.length - 4} more`, 40, 414 + 4 * 15, 8, COLORS.inkFaint);
  }

  roundRect(ctx, SELL.x, SELL.y, SELL.w, SELL.h, 9);
  if (total > 0) {
    const g = ctx.createLinearGradient(0, SELL.y, 0, SELL.y + SELL.h);
    g.addColorStop(0, '#f7df9a');
    g.addColorStop(1, COLORS.gold);
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = COLORS.parchmentDeep;
  }
  ctx.fill();
  ctx.strokeStyle = total > 0 ? COLORS.goldDeep : 'rgba(74, 51, 34, 0.25)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  label(ctx, 'SELL BASKET', SELL.x + 12, SELL.y + 19, 10, total > 0 ? COLORS.ink : COLORS.inkFaint, { weight: 'bold' });
  label(ctx, total > 0 ? `${total}c` : '—', SELL.x + SELL.w - 12, SELL.y + 19, 11, total > 0 ? COLORS.goldDeep : COLORS.inkFaint, {
    weight: 'bold',
    align: 'right',
  });

  // Seed pouch.
  label(ctx, 'SEED POUCH', 24, 532, 11, COLORS.wood, { weight: 'bold' });
  label(ctx, 'Q / E', 192, 532, 8, COLORS.inkFaint, { align: 'right' });
  for (let k = 0; k < CROPS.length; k++) {
    const crop = CROPS[k];
    const rect = pouchRect(k);
    const count = world.inv.seeds[crop.id] || 0;
    const hover = pointIn(rect, pointer.x, pointer.y);
    if (hover) {
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 5);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fill();
    }
    if (world.selected === k) {
      ctx.strokeStyle = COLORS.goldDeep;
      ctx.lineWidth = 1.2;
      roundRect(ctx, rect.x, rect.y + 2, rect.w, rect.h - 4, 5);
      ctx.stroke();
    }
    ctx.globalAlpha = count > 0 ? 1 : 0.4;
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(rect.x + 7, rect.y + 10, 3.6, 0, TAU);
    ctx.fill();
    label(ctx, fit(ctx, crop.name, 50), rect.x + 14, rect.y + 13, 8.6, COLORS.ink);
    label(ctx, `×${count}`, rect.x + rect.w - 4, rect.y + 13, 9, count > 0 ? COLORS.ink : COLORS.inkFaint, {
      weight: 'bold',
      align: 'right',
    });
    ctx.globalAlpha = 1;
  }

  // Selected crop card.
  const chosen = CROPS[world.selected];
  roundRect(ctx, 22, 642, 176, 56, 9);
  ctx.fillStyle = COLORS.parchmentDeep;
  ctx.fill();
  ctx.strokeStyle = 'rgba(74, 51, 34, 0.2)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = chosen.fruit;
  ctx.beginPath();
  ctx.arc(34, 658, 6, 0, TAU);
  ctx.fill();
  label(ctx, chosen.name, 46, 662, 11.5, COLORS.ink, { weight: 'bold', serif: true });
  const season = seasonOfDay(1 + chosen.season * 16);
  label(ctx, season.name, 46, 674, 8, season.color, { weight: 'bold' });
  label(ctx, `${chosen.growDays}d · thirst ${chosen.thirst}/3`, 104, 674, 8, COLORS.inkSoft);
  label(ctx, `seed ${chosen.cost}c · sells ${sellPrice(chosen, true)}c in season`, 34, 688, 7.6, COLORS.inkSoft);
}

// ---------------------------------------------------------------- right column

function drawRight(ctx, game) {
  const world = game.world;
  panel(ctx, RIGHT);
  const season = seasonOfDay(world.day);
  const today = dayOfSeason(world.day);
  const cx = RIGHT.x + RIGHT.w / 2;

  label(ctx, season.name, cx, 146, 15, COLORS.ink, { weight: 'bold', serif: true, align: 'center' });
  label(ctx, `${today} / 16`, cx, 158, 8, COLORS.inkFaint, { align: 'center' });

  const cell = 21;
  const gap = 5;
  const x0 = 1158;
  const y0 = 170;
  for (let d = 1; d <= 16; d++) {
    const col = (d - 1) % 4;
    const row = Math.floor((d - 1) / 4);
    const x = x0 + col * (cell + gap);
    const y = y0 + row * (cell + gap);
    roundRect(ctx, x, y, cell, cell, 5);
    if (d === today) {
      const g = ctx.createLinearGradient(x, y, x, y + cell);
      g.addColorStop(0, '#f7df9a');
      g.addColorStop(1, COLORS.gold);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = COLORS.goldDeep;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.fillStyle = COLORS.ink;
      label(ctx, String(d), x + cell / 2, y + cell / 2 + 3.5, 9.5, COLORS.ink, { weight: 'bold', align: 'center' });
    } else {
      ctx.fillStyle = d < today ? 'rgba(74, 51, 34, 0.12)' : '#fffaee';
      ctx.fill();
      ctx.strokeStyle = d < today ? 'rgba(74, 51, 34, 0.12)' : 'rgba(74, 51, 34, 0.22)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      label(ctx, String(d), x + cell / 2, y + cell / 2 + 3.5, 8.5, d < today ? COLORS.inkFaint : COLORS.inkSoft, {
        align: 'center',
      });
    }
  }

  label(ctx, 'FORECAST', 1158, 294, 8.5, COLORS.wood, { weight: 'bold' });
  for (let k = 0; k < 4; k++) {
    const day = world.day + 1 + k;
    const id = world.forecast[k] || 'sunny';
    const y = 306 + k * 18;
    label(ctx, `d${dayOfSeason(day)}`, 1158, y + 7, 7.5, COLORS.inkFaint);
    weatherIcon(ctx, id, 1180, y + 3, 5.5);
    label(ctx, fit(ctx, weatherAt(id).name, 52), 1192, y + 7, 7.8, COLORS.inkSoft);
  }

  ctx.strokeStyle = 'rgba(74, 51, 34, 0.2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(1158, 384);
  ctx.lineTo(1258, 384);
  ctx.stroke();
  label(ctx, 'LOG', 1158, 396, 8.5, COLORS.wood, { weight: 'bold' });

  ctx.font = `8.3px ${SANS}`;
  let y = 408;
  const items = world.log.slice(0, 7);
  for (let i = 0; i < items.length; i++) {
    ctx.fillStyle = i === 0 ? COLORS.goldDeep : 'rgba(169, 115, 31, 0.6)';
    ctx.beginPath();
    ctx.arc(1160, y - 2.5, 1.4, 0, TAU);
    ctx.fill();
    ctx.font = `${i === 0 ? 'bold ' : ''}8.3px ${SANS}`;
    ctx.fillStyle = i === 0 ? COLORS.ink : COLORS.inkSoft;
    const lines = wrap(ctx, items[i], 92);
    for (const line of lines) {
      if (y > 698) break;
      ctx.fillText(line, 1166, y);
      y += 10.2;
    }
    y += 2.6;
    if (y > 698) break;
  }
}

// ---------------------------------------------------------------- title card

function drawTitle(ctx, game, time) {
  const alpha = game.titleAlpha;
  if (alpha <= 0.001) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(10, 15, 11, 0.66)';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const w = 724;
  const h = 392;
  const x = (WIDTH - w) / 2;
  const y = (HEIGHT - h) / 2 - 8;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 30;
  roundRect(ctx, x, y, w, h, 20);
  ctx.fillStyle = 'rgba(27, 25, 19, 0.94)';
  ctx.fill();
  ctx.restore();
  roundRect(ctx, x, y, w, h, 20);
  ctx.strokeStyle = 'rgba(232, 179, 74, 0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  roundRect(ctx, x + 7, y + 7, w - 14, h - 14, 15);
  ctx.strokeStyle = 'rgba(232, 179, 74, 0.18)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Corner sprigs.
  for (const [sx, sy, flip] of [
    [x + 34, y + 40, 1],
    [x + w - 34, y + 40, -1],
  ]) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.scale(flip, 1);
    ctx.strokeStyle = 'rgba(141, 176, 106, 0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.quadraticCurveTo(6, 0, 16, -8);
    ctx.stroke();
    ctx.fillStyle = 'rgba(141, 176, 106, 0.5)';
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.ellipse(4 + k * 5, 8 - k * 6, 4, 2, -0.8, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  label(ctx, 'SUNHOLLOW GARDEN', WIDTH / 2, y + 104, 46, '#f4e0ae', {
    weight: 'bold',
    serif: true,
    align: 'center',
  });
  label(ctx, 'a slow garden at the edge of the long dusk', WIDTH / 2, y + 134, 14, 'rgba(212, 232, 195, 0.8)', {
    serif: true,
    align: 'center',
  });

  const lines = [
    'Hoe the grass, sow a seed, and keep the soil wet.',
    'Every crop has a season, and every season is sixteen days.',
    'Sleep with T or Enter; the hollow grows overnight.',
  ];
  for (let k = 0; k < lines.length; k++) {
    label(ctx, lines[k], WIDTH / 2, y + 184 + k * 22, 12.5, 'rgba(243, 229, 201, 0.9)', { align: 'center' });
  }

  const controls = ['1–4  tools', 'Q / E  seed', 'Click  a bed', 'S  sell basket', 'T  sleep'];
  let cx = WIDTH / 2 - 190;
  for (const c of controls) {
    ctx.font = `9.5px ${SANS}`;
    const cw = ctx.measureText(c).width + 22;
    roundRect(ctx, cx, y + 258, cw, 24, 12);
    ctx.fillStyle = 'rgba(247, 223, 154, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232, 179, 74, 0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    label(ctx, c, cx + cw / 2, y + 274, 9.5, 'rgba(243, 229, 201, 0.85)', { align: 'center' });
    cx += cw + 8;
  }

  const pulse = 0.55 + 0.45 * Math.sin(time * 2.2);
  ctx.globalAlpha = alpha * pulse;
  label(ctx, 'Click to begin', WIDTH / 2, y + 336, 17, '#f7df9a', { weight: 'bold', serif: true, align: 'center' });
  ctx.globalAlpha = alpha;
  label(ctx, 'your garden is saved between visits', WIDTH / 2, y + 362, 8.5, 'rgba(243, 229, 201, 0.45)', {
    align: 'center',
  });
  ctx.restore();
}
