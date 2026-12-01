// inventory.js — coins, the seed pouch and the harvest basket as plain data.
// World.js calls these; the hud only reads them.

import { START_COINS } from './config.js';

export function createInventory(coins = START_COINS) {
  return {
    coins: Math.max(0, Math.floor(coins)),
    seeds: {},
    basket: {},
  };
}

export function countOf(map, id) {
  return (map && Object.prototype.hasOwnProperty.call(map, id) && map[id]) || 0;
}

export function addTo(map, id, amount) {
  const next = countOf(map, id) + amount;
  if (next > 0) map[id] = next;
  else delete map[id];
  return Math.max(0, next);
}

export function seedCount(inv, id) {
  return countOf(inv.seeds, id);
}

export function addSeed(inv, id, amount = 1) {
  return addTo(inv.seeds, id, amount);
}

export function addHarvest(inv, id, amount = 1) {
  return addTo(inv.basket, id, amount);
}

export function basketEntries(inv) {
  return Object.keys(inv.basket)
    .filter((id) => inv.basket[id] > 0)
    .map((id) => ({ id, count: inv.basket[id] }));
}

export function basketTotal(inv) {
  return basketEntries(inv).reduce((n, entry) => n + entry.count, 0);
}

export function buySeed(inv, crop) {
  if (!crop) return { ok: false, coins: 0, msg: 'No such seed.' };
  if (inv.coins < crop.cost) return { ok: false, coins: 0, msg: `Not enough coins for a ${crop.name} seed.` };
  inv.coins -= crop.cost;
  addSeed(inv, crop.id, 1);
  return { ok: true, coins: crop.cost, msg: `Bought a ${crop.name} seed for ${crop.cost} coins.` };
}

// priceOf(id) returns the current per-unit price. Empties the basket and pays out.
export function sellBasket(inv, priceOf = () => 0) {
  const entries = basketEntries(inv);
  let coins = 0;
  let count = 0;
  for (const entry of entries) {
    coins += priceOf(entry.id) * entry.count;
    count += entry.count;
  }
  if (count === 0) return { ok: false, coins: 0, count: 0, msg: 'The basket is empty.' };
  inv.basket = {};
  inv.coins += coins;
  return { ok: true, coins, count, msg: `Sold ${count} harvest${count === 1 ? '' : 's'} for ${coins} coins.` };
}
