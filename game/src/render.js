// render.js — paints the garden: backdrop, wooden bed board, soil, weeds, all eight
// crop silhouettes across five stages, ripe glow, weather sheen and particle bursts.

import { COLORS, GRID, PLOT_INSET, TILE, COLS, ROWS, TOOL_SEED, TOOL_WATER, clamp } from './config.js';
import { CROPS, cropById, stageOf } from './crops.js';
import { seasonOfDay } from './calendar.js';
import { drawParticles } from './particles.js';

const TAU = Math.PI * 2;
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

function roundPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function hash(n) {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
}

export function drawScene(ctx, game, time) {
  const world = game.world;
  drawBackdrop(ctx, world, game, time);
  drawBoard(ctx);
  for (const plot of world.plots) drawBed(ctx, game, plot, time);
  drawParticles(ctx, game.parts);
  drawWeatherSheen(ctx, game, time);
  drawBoardLabel(ctx, world);
}

// ---------------------------------------------------------------- backdrop

function drawBackdrop(ctx, world, game, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, '#1d2a23');
  sky.addColorStop(0.52, '#243329');
  sky.addColorStop(1, '#121a15');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 720);

  const glow = ctx.createRadialGradient(640, 360, 80, 640, 380, 760);
  glow.addColorStop(0, 'rgba(240, 214, 154, 0.10)');
  glow.addColorStop(0.55, 'rgba(240, 214, 154, 0.03)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1280, 720);

  // Drifting motes, cheap and deterministic.
  for (let i = 0; i < 34; i++) {
    const h1 = hash(i + 1);
    const h2 = hash(i + 41);
    const x = 40 + h1 * 1200;
    const y = 30 + h2 * 660 + Math.sin(time * 0.25 + i) * 8;
    const alpha = 0.04 + h1 * 0.07;
    ctx.fillStyle = `rgba(247, 223, 154, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, 1 + h2 * 1.6, 0, TAU);
    ctx.fill();
  }

  // A soft treeline silhouette along the bottom edge.
  ctx.fillStyle = 'rgba(10, 16, 12, 0.55)';
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 690);
  for (let i = 0; i <= 12; i++) {
    const x = (i / 12) * 1280;
    const y = 668 + Math.sin(i * 2.3) * 16;
    ctx.quadraticCurveTo(x + 40, y - 26, x + 80, y + 2);
  }
  ctx.lineTo(1280, 720);
  ctx.closePath();
  ctx.fill();

  const winter = seasonOfDay(world.day).id === 3;
  if (winter) {
    ctx.fillStyle = 'rgba(178, 208, 216, 0.05)';
    ctx.fillRect(0, 0, 1280, 720);
  }
}

function drawBoard(ctx) {
  const bx = GRID.x - 18;
  const by = GRID.y - 18;
  const bw = GRID.w + 36;
  const bh = GRID.h + 36;

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  roundPath(ctx, bx, by, bw, bh, 22);
  ctx.fillStyle = COLORS.boardDark;
  ctx.fill();
  ctx.restore();

  const wood = ctx.createLinearGradient(0, by, 0, by + bh);
  wood.addColorStop(0, COLORS.woodLight);
  wood.addColorStop(0.45, COLORS.wood);
  wood.addColorStop(1, '#3a2718');
  roundPath(ctx, bx, by, bw, bh, 22);
  ctx.fillStyle = wood;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(24, 15, 9, 0.75)';
  ctx.stroke();

  // Grain lines.
  ctx.save();
  roundPath(ctx, bx, by, bw, bh, 22);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 224, 174, 0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 9; i++) {
    const y = by + 10 + i * (bh / 9);
    ctx.beginPath();
    ctx.moveTo(bx + 8, y);
    ctx.bezierCurveTo(bx + bw * 0.3, y + 5, bx + bw * 0.65, y - 5, bx + bw - 8, y);
    ctx.stroke();
  }
  ctx.restore();

  // Inner soil pan.
  const px = GRID.x - 6;
  const py = GRID.y - 6;
  roundPath(ctx, px, py, GRID.w + 12, GRID.h + 12, 14);
  ctx.fillStyle = '#241812';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 222, 170, 0.12)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawBoardLabel(ctx, world) {
  const season = seasonOfDay(world.day);
  ctx.save();
  ctx.font = `italic 11px ${SERIF}`;
  ctx.fillStyle = 'rgba(240, 220, 184, 0.55)';
  ctx.textAlign = 'center';
  ctx.fillText(
    `${season.name.toLowerCase()} in the hollow · ${COLS * ROWS} beds · day ${world.day}`,
    GRID.x + GRID.w / 2,
    GRID.y + GRID.h + 14
  );
  ctx.restore();
}

// ---------------------------------------------------------------- beds

function drawBed(ctx, game, plot, time) {
  const world = game.world;
  const x = GRID.x + (plot.i % COLS) * TILE + PLOT_INSET;
  const y = GRID.y + Math.floor(plot.i / COLS) * TILE + PLOT_INSET;
  const w = TILE - PLOT_INSET * 2;
  const h = TILE - PLOT_INSET * 2;

  const hovered = game.hover === plot.i;
  const crop = plot.crop ? cropById(plot.crop.id) : null;

  ctx.save();
  roundPath(ctx, x, y, w, h, 13);
  if (!plot.tilled) {
    const grass = ctx.createLinearGradient(0, y, 0, y + h);
    grass.addColorStop(0, COLORS.grassLight);
    grass.addColorStop(1, COLORS.grass);
    ctx.fillStyle = grass;
    ctx.fill();
  } else {
    const soil = ctx.createLinearGradient(0, y, 0, y + h);
    soil.addColorStop(0, COLORS.soil);
    soil.addColorStop(0.55, COLORS.soilDark);
    soil.addColorStop(1, '#4b3322');
    ctx.fillStyle = soil;
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  roundPath(ctx, x, y, w, h, 13);
  ctx.clip();

  if (!plot.tilled) {
    drawGrassTufts(ctx, plot, x, y, w, h, time);
  } else {
    drawFurrows(ctx, plot, x, y, w, h);
    const wet = clamp(plot.moisture / 100, 0, 1);
    if (wet > 0.01) {
      ctx.fillStyle = `rgba(18, 38, 46, ${(0.26 * wet).toFixed(3)})`;
      ctx.fillRect(x, y, w, h);
      if (wet > 0.65) {
        for (let k = 0; k < 4; k++) {
          const sx = x + 18 + hash(plot.i * 7 + k) * (w - 36);
          const sy = y + 16 + hash(plot.i * 13 + k) * (h - 32);
          ctx.fillStyle = 'rgba(204, 238, 250, 0.14)';
          ctx.beginPath();
          ctx.ellipse(sx, sy, 5 + wet * 3, 2, 0.3, 0, TAU);
          ctx.fill();
        }
      }
    }
    if (plot.weed) drawWeeds(ctx, plot, x, y, w, h, time);

    if (crop && plot.crop) {
      if (plot.crop.progress >= 1) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 2.6 + plot.i * 0.7);
        const g = ctx.createRadialGradient(x + w / 2, y + h * 0.62, 4, x + w / 2, y + h * 0.62, 52);
        g.addColorStop(0, `rgba(247, 223, 154, ${(0.20 + 0.10 * pulse).toFixed(3)})`);
        g.addColorStop(1, 'rgba(247, 223, 154, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + w / 2, y + h * 0.62, 52, 0, TAU);
        ctx.fill();
      }
      drawCrop(ctx, crop, plot.crop.progress, x + w / 2, y + h * 0.82, 1, time);
    } else if (hovered && world.tool === TOOL_SEED && !plot.weed) {
      const preview = CROPS[world.selected];
      if (preview) drawCrop(ctx, preview, 0.34, x + w / 2, y + h * 0.82, 0.95, time);
    } else if (hovered && world.tool === TOOL_WATER) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = COLORS.water;
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h * 0.55, 20, 8, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();

  // Border and hover ring.
  ctx.save();
  roundPath(ctx, x, y, w, h, 13);
  ctx.lineWidth = hovered ? 2.5 : 1.5;
  ctx.strokeStyle = hovered ? 'rgba(247, 223, 154, 0.95)' : 'rgba(20, 13, 8, 0.55)';
  if (hovered) {
    ctx.shadowColor = 'rgba(247, 223, 154, 0.5)';
    ctx.shadowBlur = 12;
  }
  ctx.stroke();
  ctx.restore();
}

function drawGrassTufts(ctx, plot, x, y, w, h, time) {
  ctx.strokeStyle = 'rgba(42, 66, 32, 0.55)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let k = 0; k < 9; k++) {
    const gx = x + 12 + hash(plot.i * 11 + k) * (w - 24);
    const gy = y + 20 + hash(plot.i * 17 + k) * (h - 32);
    const sway = Math.sin(time * 1.2 + k + plot.i) * 1.6;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 2 + sway, gy - 9, gx + 5 + sway, gy - 15);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx - 3 + sway, gy - 8, gx - 6 + sway, gy - 12);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255, 246, 214, 0.05)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.35, y + h * 0.3, 26, 10, -0.2, 0, TAU);
  ctx.fill();
}

function drawFurrows(ctx, plot, x, y, w, h) {
  ctx.strokeStyle = 'rgba(32, 20, 12, 0.4)';
  ctx.lineWidth = 2;
  for (let k = 0; k < 4; k++) {
    const fy = y + h * (0.28 + k * 0.16);
    ctx.beginPath();
    ctx.moveTo(x + 10, fy);
    ctx.quadraticCurveTo(x + w / 2, fy + 2.5, x + w - 10, fy);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 220, 170, 0.05)';
  ctx.lineWidth = 1;
  for (let k = 0; k < 3; k++) {
    const fy = y + h * (0.34 + k * 0.16);
    ctx.beginPath();
    ctx.moveTo(x + 10, fy);
    ctx.quadraticCurveTo(x + w / 2, fy + 2.5, x + w - 10, fy);
    ctx.stroke();
  }
}

function drawWeeds(ctx, plot, x, y, w, h, time) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    const gx = x + w * (0.18 + hash(plot.i * 5 + k) * 0.64);
    const gy = y + h * (0.52 + hash(plot.i * 9 + k) * 0.34);
    const sway = Math.sin(time * 1.7 + k * 1.3 + plot.i) * 2.4;
    ctx.strokeStyle = k % 2 === 0 ? '#7f9e5c' : '#96b06c';
    ctx.lineWidth = 2;
    for (let b = 0; b < 3; b++) {
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + (b - 1) * 5 + sway, gy - 10, gx + (b - 1) * 8 + sway, gy - 18 - b * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---------------------------------------------------------------- crops

function drawCrop(ctx, crop, progress, cx, baseY, scale, time) {
  const stage = stageOf(progress);
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.fillStyle = 'rgba(16, 10, 6, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 1, 24 * Math.max(0.4, scale), 6 * Math.max(0.4, scale), 0, 0, TAU);
  ctx.fill();

  if (stage === 0) {
    ctx.fillStyle = '#4a3429';
    ctx.beginPath();
    ctx.ellipse(0, -2, 9, 4.5, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = crop.accent;
    ctx.beginPath();
    ctx.ellipse(0, -3.5, 2.2, 1.7, 0.4, 0, TAU);
    ctx.fill();
  } else {
    const grow = [0, 0.42, 0.68, 0.88, 1][stage];
    ctx.scale(scale * grow, scale * grow);
    drawPlant(ctx, crop, stage);
    if (stage === 4) drawBloom(ctx, crop, time);
  }
  ctx.restore();
}

function drawPlant(ctx, crop, stage) {
  const h = 46;
  if (crop.shape === 'grain') {
    drawBlades(ctx, crop, stage, h);
    return;
  }
  ctx.strokeStyle = crop.stem;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-3, -h * 0.5, 0, -h);
  ctx.stroke();

  const leaves = stage === 1 ? 2 : stage === 2 ? 4 : 6;
  for (let k = 0; k < leaves; k++) {
    const side = k % 2 === 0 ? 1 : -1;
    const y = -h * (0.24 + 0.56 * (k / Math.max(1, leaves - 1)));
    const rot = side > 0 ? -0.5 - 0.16 * (k % 3) : Math.PI + 0.5 + 0.16 * (k % 3);
    ctx.save();
    ctx.translate(0, y);
    ctx.rotate(rot);
    ctx.fillStyle = crop.leaf;
    if (crop.shape === 'leaf') {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(9, -6, 23, 0);
      ctx.quadraticCurveTo(9, 6, 0, 0);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(12, 0, 13, 5.2, 0, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(3, 0);
    ctx.lineTo(20, 0);
    ctx.stroke();
    ctx.restore();
  }
}

function drawBlades(ctx, crop, stage, h) {
  const blades = stage === 1 ? 2 : stage === 2 ? 3 : 5;
  ctx.lineCap = 'round';
  for (let k = 0; k < blades; k++) {
    const side = k - (blades - 1) / 2;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(side * 11, -h * 0.62, side * 16, -h + Math.abs(side) * 3.5);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(side * 10, -h * 0.6, side * 14, -h + 4);
    ctx.stroke();
  }
}

function drawBloom(ctx, crop, time) {
  const h = 46;
  const sway = Math.sin(time * 1.1 + crop.cost) * 0.8;
  ctx.save();
  ctx.translate(sway, 0);
  switch (crop.shape) {
    case 'grain': {
      for (let k = 0; k < 3; k++) {
        const x = -14 + k * 14;
        const lean = (k - 1) * 0.35;
        ctx.save();
        ctx.translate(x, -h + 4);
        ctx.rotate(lean);
        ctx.strokeStyle = crop.stem;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.lineTo(0, -8);
        ctx.stroke();
        ctx.fillStyle = crop.fruit;
        for (let j = 0; j < 5; j++) {
          const yy = -10 - j * 4;
          ctx.beginPath();
          ctx.ellipse(-3.2, yy, 2.6, 4.2, 0.35, 0, TAU);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(3.2, yy, 2.6, 4.2, -0.35, 0, TAU);
          ctx.fill();
        }
        ctx.strokeStyle = crop.accent;
        ctx.lineWidth = 1.1;
        for (let j = 0; j < 3; j++) {
          ctx.beginPath();
          ctx.moveTo(0, -28);
          ctx.lineTo(-4 + j * 4, -38);
          ctx.stroke();
        }
        ctx.restore();
      }
      break;
    }
    case 'bell': {
      const top = -h;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.moveTo(-9, top);
      ctx.bezierCurveTo(-14, top + 12, -10, top + 20, 0, top + 21);
      ctx.bezierCurveTo(10, top + 20, 14, top + 12, 9, top);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = crop.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-9, top);
      ctx.lineTo(9, top);
      ctx.stroke();
      ctx.fillStyle = crop.accent;
      ctx.beginPath();
      ctx.arc(0, top + 22, 3.2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-5, top + 4);
      ctx.quadraticCurveTo(-3, top + 12, -4, top + 17);
      ctx.stroke();
      break;
    }
    case 'berry': {
      const spots = [
        [-9, -h + 2],
        [9, -h + 4],
        [0, -h - 5],
        [-5, -h + 11],
        [6, -h + 12],
      ];
      for (const [bx, by] of spots) {
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.arc(bx, by, 6.2, 0, TAU);
        ctx.fill();
        ctx.fillStyle = crop.accent;
        ctx.beginPath();
        ctx.arc(bx - 1.8, by - 2, 1.9, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case 'root': {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, -3, 18, 10, 0, Math.PI, TAU);
      ctx.fill();
      ctx.strokeStyle = crop.accent;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, -3, 18, 10, 0, Math.PI, TAU);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(120, 70, 20, 0.5)';
      ctx.lineWidth = 1;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 8, -3);
        ctx.lineTo(k * 6, -10);
        ctx.stroke();
      }
      break;
    }
    case 'leaf': {
      ctx.strokeStyle = crop.accent;
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 5; k++) {
        const angle = -Math.PI / 2 + (k - 2) * 0.55;
        const px = Math.cos(angle) * (h * 0.78);
        const py = -h + Math.sin(angle) * (h * 0.6);
        for (let s = 0; s < 3; s++) {
          const a = (s / 3) * Math.PI;
          ctx.beginPath();
          ctx.moveTo(px - Math.cos(a) * 4, py - Math.sin(a) * 4);
          ctx.lineTo(px + Math.cos(a) * 4, py + Math.sin(a) * 4);
          ctx.stroke();
        }
      }
      break;
    }
    case 'gourd': {
      ctx.save();
      ctx.translate(9, -h + 18);
      ctx.rotate(-0.18);
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 17, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = crop.accent;
      ctx.lineWidth = 1.5;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 5, -13);
        ctx.quadraticCurveTo(k * 9, 0, k * 5, 13);
        ctx.stroke();
      }
      ctx.strokeStyle = crop.stem;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -17);
      ctx.quadraticCurveTo(-9, -23, -2, -27);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'pod': {
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.translate(-9 + k * 9, -h + 9);
        ctx.rotate((k - 1) * 0.35);
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(6, 4, 7, 14, 0, 20);
        ctx.bezierCurveTo(-6, 14, -5, 4, 0, 0);
        ctx.fill();
        ctx.strokeStyle = crop.accent;
        ctx.lineWidth = 1.3;
        ctx.stroke();
        ctx.fillStyle = crop.accent;
        ctx.beginPath();
        ctx.arc(0, 1, 2, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'petal': {
      const cy = -h;
      for (let k = 0; k < 5; k++) {
        ctx.save();
        ctx.translate(0, cy);
        ctx.rotate((k / 5) * TAU);
        ctx.fillStyle = crop.fruit;
        ctx.beginPath();
        ctx.ellipse(0, -9, 4.8, 9, 0, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = crop.accent;
      ctx.beginPath();
      ctx.arc(0, cy, 3.4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#dff4ff';
      ctx.beginPath();
      ctx.arc(-0.8, cy - 0.8, 1.3, 0, TAU);
      ctx.fill();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

// ---------------------------------------------------------------- overlays

function drawWeatherSheen(ctx, game, time) {
  const dusk = clamp((game.sceneTime - 0.4) / 0.55, 0, 1);
  if (dusk > 0.01) {
    ctx.save();
    roundPath(ctx, GRID.x - 6, GRID.y - 6, GRID.w + 12, GRID.h + 12, 14);
    ctx.clip();
    ctx.fillStyle = `rgba(42, 32, 86, ${(0.30 * dusk).toFixed(3)})`;
    ctx.fillRect(GRID.x - 6, GRID.y - 6, GRID.w + 12, GRID.h + 12);
    const warm = ctx.createLinearGradient(0, GRID.y - 6, 0, GRID.y + 200);
    warm.addColorStop(0, `rgba(255, 168, 92, ${(0.10 * dusk).toFixed(3)})`);
    warm.addColorStop(1, 'rgba(255, 168, 92, 0)');
    ctx.fillStyle = warm;
    ctx.fillRect(GRID.x - 6, GRID.y - 6, GRID.w + 12, 220);
    ctx.restore();
  }
}
