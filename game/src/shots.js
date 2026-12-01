// shots.js — the four screenshot scenes behind ?shot=start|plant|grow|evening.
// Each scene is staged by playing the real rules forward with real action calls:
// the same useTool/advanceDay/sellHarvest the player uses, never a painted fake.

import { CAN_MAX, TOOL_HOE, TOOL_SEED, TOOL_WATER, TOOL_HAND, plotCenter } from './config.js';
import { advanceDay, buySeeds, sellHarvest, setTool, useTool } from './world.js';
import { SPOTS } from './hud.js';
import { burst, updateParticles } from './particles.js';

function topUp(world) {
  if (world.can <= 0) world.can = CAN_MAX;
}

function sow(world, index, cropId) {
  useTool(world, index, TOOL_HOE);
  if (!world.inv.seeds[cropId]) buySeeds(world, cropId);
  return useTool(world, index, TOOL_SEED, cropId);
}

function soak(world, index) {
  topUp(world);
  return useTool(world, index, TOOL_WATER);
}

function tend(world) {
  for (const plot of world.plots) {
    if (plot.weed) useTool(world, plot.i, TOOL_HOE);
  }
}

function soakAll(world) {
  for (const plot of world.plots) {
    if (plot.tilled) soak(world, plot.i);
  }
}

function settle(game) {
  // Give the burst a little time so the screenshot catches drops in flight.
  for (let k = 0; k < 9; k++) updateParticles(game.parts, 0.028);
}

function sparkle(game, index, kind) {
  const p = plotCenter(index);
  burst(game.parts, p.x, p.y, kind);
}

export function stageShot(game, world, name, seed = 1) {
  const scene = String(name || 'start');
  game.sceneTime = 0.42;
  game.pointer.x = -1;
  game.pointer.y = -1;
  game.hover = -1;
  world.seed = (Number(seed) >>> 0) || world.seed;

  if (scene === 'start') {
    game.sceneTime = 0.4;
    world.hint = 'Till a grassy bed with the hoe (1), then sow a seed (2).';
    return scene;
  }

  if (scene === 'plant') {
    world.inv.coins = 240;
    const plan = ['dewgrain', 'dewgrain', 'cloudberry', 'emberbell', 'sunspice', 'rainpetal', 'frostleaf', 'goldroot'];
    for (let i = 0; i < plan.length; i++) {
      sow(world, i, plan[i]);
      soak(world, i);
    }
    advanceDay(world);
    soakAll(world);
    world.log = [
      'Dewgrain has bloomed — take the hand (4) to it.',
      'Eight beds sown on a spring morning.',
      'Soaked the beds; the can holds four charges.',
    ];
    world.hint = 'Dewgrain came up in a night. Keep the beds wet and the rest will follow.';
    setTool(world, TOOL_SEED);
    game.sceneTime = 0.4;
    game.hover = 2;
    sparkle(game, 2, 'water');
    sparkle(game, 5, 'plant');
    settle(game);
    return scene;
  }

  if (scene === 'evening') {
    world.inv.coins = 420;
    const plan = [
      'dewgrain',
      'cloudberry',
      'emberbell',
      'sunspice',
      'dewgrain',
      'cloudberry',
      'goldroot',
      'moongourd',
      'frostleaf',
      'rainpetal',
      'sunspice',
      'emberbell',
    ];
    for (let i = 0; i < plan.length; i++) {
      sow(world, i, plan[i]);
      soak(world, i);
    }
    for (let day = 0; day < 10; day++) {
      tend(world);
      soakAll(world);
      advanceDay(world);
    }
    for (const plot of world.plots) {
      if (plot.crop && plot.crop.progress >= 1) useTool(world, plot.i, TOOL_HAND);
    }
    sellHarvest(world);
    for (let i = 0; i < 4; i++) {
      sow(world, i, i % 2 === 0 ? 'dewgrain' : 'cloudberry');
      soak(world, i);
    }
    soakAll(world);
    advanceDay(world);
    world.can = 2;
    setTool(world, TOOL_WATER);
    game.sceneTime = 0.92;
    game.hover = 6;
    world.hint = 'Dusk settles. The basket is sold and four new seeds are in the ground.';
    burst(game.parts, SPOTS.sell.x, SPOTS.sell.y, 'sell');
    settle(game);
    return scene;
  }

  // 'grow' (and any unknown scene): a thriving mid-season garden.
  world.inv.coins = 320;
  const plan = [
    'dewgrain',
    'cloudberry',
    'dewgrain',
    'cloudberry',
    'emberbell',
    'sunspice',
    'goldroot',
    'moongourd',
    'frostleaf',
    'rainpetal',
    'dewgrain',
    'cloudberry',
    'emberbell',
    'goldroot',
  ];
  for (let i = 0; i < plan.length; i++) {
    sow(world, i, plan[i]);
    soak(world, i);
  }
  for (let day = 0; day < 6; day++) {
    tend(world);
    soakAll(world);
    advanceDay(world);
  }
  setTool(world, TOOL_HAND);
  game.sceneTime = 0.48;
  game.hover = 0;
  world.hint = 'Six days on: the first blooms are ready. The hand (4) fills the basket.';
  sparkle(game, 0, 'harvest');
  sparkle(game, 3, 'harvest');
  settle(game);
  return scene;
}
