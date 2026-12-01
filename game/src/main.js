// main.js — boots the game, runs a fixed-step loop, resolves clicks through the tool
// in hand, and stages the ?shot= scenes for screenshots. The browser entry point.

import {
  WIDTH,
  HEIGHT,
  TOOLS,
  plotIndexAt,
  plotCenter,
} from './config.js';
import { CROPS } from './crops.js';
import {
  createWorld,
  useTool,
  advanceDay,
  buySeeds,
  sellHarvest,
  refillCan,
  cycleSeed,
  selectedCrop,
  setTool,
} from './world.js';
import { createParticles, burst, updateParticles } from './particles.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { drawScene } from './render.js';
import { drawHud, hitTest, SPOTS } from './hud.js';
import { saveGame, loadGame } from './save.js';
import { stageShot } from './shots.js';

const SHOT_SCENES = new Set(['start', 'plant', 'grow', 'evening']);

function createGame(world) {
  return {
    world,
    parts: createParticles(),
    audio: createAudio(),
    pointer: { x: -1, y: -1 },
    hover: -1,
    titleAlpha: 1,
    started: false,
    time: 0,
    sceneTime: 0.42,
    shot: null,
  };
}

function drawGame(ctx, game) {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  drawScene(ctx, game, game.time);
  drawHud(ctx, game, game.time);
}

function update(game, dt) {
  game.time += dt;
  if (game.started && game.titleAlpha > 0) {
    game.titleAlpha = Math.max(0, game.titleAlpha - dt * 1.8);
  }
  updateParticles(game.parts, dt);
}

// ---------------------------------------------------------------- actions

function bedAction(game, index) {
  const world = game.world;
  const result = useTool(world, index);
  if (result.ok) {
    game.audio.play(result.action);
    const kind =
      result.action === 'till' || result.action === 'weed'
        ? 'till'
        : result.action === 'plant'
          ? 'plant'
          : result.action === 'water'
            ? 'water'
            : result.action === 'harvest'
              ? 'harvest'
              : 'plant';
    const spot = plotCenter(index);
    burst(game.parts, spot.x, spot.y, kind);
  } else {
    game.audio.play('error');
  }
  saveGame(world);
  return result;
}

function rest(game) {
  const result = advanceDay(game.world);
  game.audio.play('sleep');
  saveGame(game.world);
  return result;
}

function perform(game, hit) {
  const world = game.world;
  let result = null;
  switch (hit.type) {
    case 'buy':
      result = buySeeds(world, CROPS[hit.index].id);
      game.audio.play(result.ok ? 'buy' : 'error');
      if (result.ok) burst(game.parts, 110, 290, 'buy');
      break;
    case 'select':
      world.selected = hit.index;
      world.hint = `${CROPS[hit.index].name} seed selected.`;
      game.audio.play('click');
      break;
    case 'sell':
      result = sellHarvest(world);
      game.audio.play(result.ok ? 'sell' : 'error');
      if (result.ok) burst(game.parts, SPOTS.sell.x, SPOTS.sell.y, 'sell');
      break;
    case 'well':
      result = refillCan(world);
      game.audio.play(result.ok ? 'water' : 'error');
      if (result.ok) burst(game.parts, SPOTS.well.x, SPOTS.well.y, 'water');
      break;
    case 'sleep':
      rest(game);
      break;
    case 'tool':
      world.tool = (world.tool + 1) % TOOLS.length;
      world.hint = TOOLS[world.tool].blurb;
      game.audio.play('click');
      break;
    default:
      return;
  }
  saveGame(world);
  return result;
}

function handleClick(game, x, y) {
  game.audio.unlock();
  if (!game.started) {
    game.started = true;
    game.audio.play('click');
    return;
  }
  const hit = hitTest(x, y);
  if (hit) {
    perform(game, hit);
    return;
  }
  const index = plotIndexAt(x, y);
  if (index >= 0) bedAction(game, index);
}

function handleKey(game, key) {
  game.audio.unlock();
  if (!game.started) {
    if (key === 'Enter' || key === ' ') {
      game.started = true;
      game.audio.play('click');
    }
    return;
  }
  const world = game.world;
  if (key >= '1' && key <= '4') {
    setTool(world, Number(key) - 1);
    world.hint = TOOLS[world.tool].blurb;
    game.audio.play('click');
    saveGame(world);
    return;
  }
  const k = key.toLowerCase();
  if (k === 'q' || k === 'e') {
    cycleSeed(world, k === 'q' ? -1 : 1);
    world.hint = `${selectedCrop(world).name} seed selected.`;
    game.audio.play('click');
    saveGame(world);
    return;
  }
  if (k === 's') {
    perform(game, { type: 'sell' });
    return;
  }
  if (k === 't' || key === 'Enter') {
    rest(game);
    return;
  }
  if (k === 'r') {
    perform(game, { type: 'well' });
    return;
  }
  if (k === 'm') {
    const muted = game.audio.toggleMute();
    world.hint = muted ? 'Sound muted.' : 'Sound on.';
    saveGame(world);
  }
}

// ---------------------------------------------------------------- boot

function bootShot(ctx, shot, seed) {
  const scene = SHOT_SCENES.has(shot) ? shot : 'grow';
  const world = createWorld(seed);
  const game = createGame(world);
  game.shot = scene;
  stageShot(game, world, scene, seed);
  game.titleAlpha = scene === 'start' ? 1 : 0;
  game.started = scene !== 'start';
  // Hidden tabs never fire requestAnimationFrame, so shot mode paints on a timer.
  drawGame(ctx, game);
  setTimeout(() => {
    drawGame(ctx, game);
    window.__shotReady = true;
  }, 60);
}

export function boot() {
  const canvas = document.getElementById('game');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed')) || 1;
  if (shot) {
    bootShot(ctx, shot, seed);
    return;
  }

  const saved = loadGame();
  const game = createGame(saved || createWorld(seed));
  if (saved) {
    game.started = true;
    game.titleAlpha = 0;
  }

  createInput(canvas, {
    onKey: (key) => handleKey(game, key),
    onClick: (x, y) => handleClick(game, x, y),
    onMove: (x, y) => {
      game.pointer.x = x;
      game.pointer.y = y;
      game.hover = plotIndexAt(x, y);
    },
  });

  let last = performance.now();
  let accumulator = 0;
  const step = 1 / 60;
  function frame(now) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    accumulator += dt;
    let guard = 0;
    while (accumulator >= step && guard < 6) {
      update(game, step);
      accumulator -= step;
      guard++;
    }
    if (guard === 6) accumulator = 0;
    drawGame(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
