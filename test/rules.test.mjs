// test/rules.test.mjs — the soil rules the build spec calls out, checked against the
// real modules (no mocks): one watered spring day ripens Dewgrain; out-of-season grows
// at half speed; grass refuses water and seed; selling pays out and empties the basket.

import test from 'node:test';
import assert from 'node:assert/strict';

import { createWorld, useTool, advanceDay, sellHarvest, growthFactor } from '../game/src/world.js';
import { TOOL_HOE, TOOL_SEED, TOOL_WATER, TOOL_HAND } from '../game/src/config.js';
import { cropById } from '../game/src/crops.js';
import { dayOfSeason, isInSeason, seasonIndexOfDay, yearOfDay } from '../game/src/calendar.js';

// A world with the weather pinned, so each rule is tested in isolation.
function fixedWorld(seed = 1) {
  const world = createWorld(seed);
  world.weather = 'sunny';
  world.forecast = ['sunny', 'sunny', 'sunny', 'sunny'];
  return world;
}

function till(world, index) {
  const result = useTool(world, index, TOOL_HOE);
  assert.equal(result.ok, true, `expected to till bed ${index}: ${result.msg}`);
}

function stock(world, cropId, count = 1) {
  world.inv.seeds[cropId] = (world.inv.seeds[cropId] || 0) + count;
}

function plant(world, index, cropId) {
  stock(world, cropId);
  const result = useTool(world, index, TOOL_SEED, cropId);
  assert.equal(result.ok, true, `expected to sow ${cropId}: ${result.msg}`);
}

function water(world, index) {
  const result = useTool(world, index, TOOL_WATER);
  assert.equal(result.ok, true, `expected to water bed ${index}: ${result.msg}`);
}

test('calendar: sixteen-day seasons and a four-season year', () => {
  assert.equal(seasonIndexOfDay(1), 0);
  assert.equal(seasonIndexOfDay(16), 0);
  assert.equal(seasonIndexOfDay(17), 1);
  assert.equal(dayOfSeason(16), 16);
  assert.equal(dayOfSeason(17), 1);
  assert.equal(yearOfDay(64), 1);
  assert.equal(yearOfDay(65), 2);
});

test('dewgrain (growDays 1, watered, in season) reaches progress 1 after exactly one sleep', () => {
  const world = fixedWorld(7);
  const dewgrain = cropById('dewgrain');
  assert.equal(dewgrain.growDays, 1);
  assert.equal(isInSeason(dewgrain, world.day), true, 'day 1 is spring');

  till(world, 0);
  plant(world, 0, 'dewgrain');
  water(world, 0);
  assert.equal(world.plots[0].moisture, 100);

  advanceDay(world);

  const crop = world.plots[0].crop;
  assert.ok(crop, 'the crop should still be in the bed after one day');
  assert.ok(Math.abs(crop.progress - 1) < 1e-9, `progress was ${crop.progress}`);
  assert.equal(world.day, 2);
});

test('growth is credited from the moisture held before the day dries the soil', () => {
  const world = fixedWorld(3);
  world.weather = 'heat'; // a baking day, so the drying is unmistakable
  till(world, 1);
  plant(world, 1, 'dewgrain');
  water(world, 1);
  assert.equal(world.plots[1].moisture, 100);

  advanceDay(world);

  // The crop grew from the soaked bed it had at the end of the day...
  assert.ok(Math.abs(world.plots[1].crop.progress - 1) < 1e-9);
  // ...and only afterwards did the heat wave dry that bed.
  assert.ok(world.plots[1].moisture < 100, `moisture was ${world.plots[1].moisture}`);
  assert.ok(world.plots[1].moisture > 0, 'a heat wave should not empty a soaked bed in one day');

  // A bed that was already dry credits nothing, even on a sunny day.
  const dry = fixedWorld(4);
  till(dry, 2);
  plant(dry, 2, 'dewgrain');
  dry.plots[2].moisture = 0;
  assert.equal(growthFactor(dry, dry.plots[2]), 0);
  advanceDay(dry);
  const crop = dry.plots[2].crop;
  if (crop) assert.equal(crop.progress, 0);
});

test('an out-of-season crop grows at half speed', () => {
  const world = fixedWorld(11);
  const emberbell = cropById('emberbell');
  assert.equal(emberbell.season, 1, 'emberbell is a summer crop');
  assert.notEqual(seasonIndexOfDay(world.day), emberbell.season);

  till(world, 4);
  plant(world, 4, 'emberbell');
  water(world, 4);
  advanceDay(world);

  const progress = world.plots[4].crop.progress;
  const expected = 0.5 / emberbell.growDays;
  assert.ok(Math.abs(progress - expected) < 1e-9, `progress ${progress} should be ${expected}`);
});

test('grass beds refuse water and seed, and spend no can charge', () => {
  const world = fixedWorld(5);
  const index = 6;
  assert.equal(world.plots[index].tilled, false);
  const charges = world.can;

  const watered = useTool(world, index, TOOL_WATER);
  assert.equal(watered.ok, false);
  assert.equal(world.plots[index].moisture, 0);
  assert.equal(world.can, charges, 'a refusal must not spend a watering charge');

  stock(world, 'dewgrain');
  const seeded = useTool(world, index, TOOL_SEED, 'dewgrain');
  assert.equal(seeded.ok, false);
  assert.equal(world.plots[index].crop, null);
  assert.equal(world.inv.seeds.dewgrain, 1, 'a refusal must not consume a seed');
});

test('sellHarvest adds coins and empties the basket', () => {
  const world = fixedWorld(2);
  world.inv.basket = { dewgrain: 3 };
  const before = world.inv.coins;

  const result = sellHarvest(world);

  const inSeason = isInSeason(cropById('dewgrain'), world.day);
  assert.equal(inSeason, true);
  const unit = Math.round(22 * 1.5);
  assert.equal(result.ok, true);
  assert.equal(result.count, 3);
  assert.equal(world.inv.coins, before + unit * 3);
  assert.deepEqual(world.inv.basket, {});
});

test('hoeing, sowing and harvesting move the crop through the real tool path', () => {
  const world = fixedWorld(9);
  till(world, 8);
  plant(world, 8, 'dewgrain');
  water(world, 8);
  advanceDay(world);

  const picked = useTool(world, 8, TOOL_HAND);
  assert.equal(picked.ok, true, picked.msg);
  assert.equal(world.inv.basket.dewgrain, 1);
  assert.equal(world.plots[8].crop, null);
  assert.equal(world.plots[8].tilled, true);
});
