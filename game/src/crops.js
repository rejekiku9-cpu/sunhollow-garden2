// crops.js — the eight crops of the hollow, their numbers and growth-stage helpers.
// Each crop carries a `shape` the renderer turns into its own silhouette.

export const GROW_STAGES = ['seed', 'sprout', 'young', 'mature', 'bloom'];

export const CROPS = [
  {
    id: 'dewgrain',
    name: 'Dewgrain',
    season: 0,
    cost: 8,
    sell: 22,
    growDays: 1,
    thirst: 1,
    shape: 'grain',
    leaf: '#8fae5b',
    stem: '#78974c',
    fruit: '#e3bd58',
    accent: '#f6e6a8',
    blurb: 'Quick spring grain that drinks the dawn and is ready by dusk.',
  },
  {
    id: 'emberbell',
    name: 'Emberbell',
    season: 1,
    cost: 18,
    sell: 48,
    growDays: 3,
    thirst: 2,
    shape: 'bell',
    leaf: '#6f8f46',
    stem: '#5f7d3c',
    fruit: '#e06a3e',
    accent: '#f7b45c',
    blurb: 'A summer bell that rings with warm color when it opens.',
  },
  {
    id: 'cloudberry',
    name: 'Cloudberry',
    season: 0,
    cost: 24,
    sell: 62,
    growDays: 4,
    thirst: 2,
    shape: 'berry',
    leaf: '#7b975c',
    stem: '#637f47',
    fruit: '#f0d2c0',
    accent: '#fff2e4',
    blurb: 'Pale fruit grown fat on spring rain and cool mornings.',
  },
  {
    id: 'goldroot',
    name: 'Goldroot',
    season: 2,
    cost: 30,
    sell: 84,
    growDays: 4,
    thirst: 2,
    shape: 'root',
    leaf: '#8da24d',
    stem: '#74874a',
    fruit: '#d99a3a',
    accent: '#f2c66d',
    blurb: 'Autumn root that hoards the season\'s amber light underground.',
  },
  {
    id: 'frostleaf',
    name: 'Frostleaf',
    season: 3,
    cost: 22,
    sell: 58,
    growDays: 3,
    thirst: 1,
    shape: 'leaf',
    leaf: '#9fc6c9',
    stem: '#7ba7ae',
    fruit: '#d8eef0',
    accent: '#ffffff',
    blurb: 'Winter greens edged in rime; hardly needs watering at all.',
  },
  {
    id: 'moongourd',
    name: 'Moongourd',
    season: 2,
    cost: 36,
    sell: 104,
    growDays: 5,
    thirst: 3,
    shape: 'gourd',
    leaf: '#6d8f4e',
    stem: '#5a7741',
    fruit: '#c9d98a',
    accent: '#eef5c0',
    blurb: 'A slow autumn gourd, pale as a lantern and twice as thirsty.',
  },
  {
    id: 'sunspice',
    name: 'Sunspice',
    season: 1,
    cost: 28,
    sell: 78,
    growDays: 4,
    thirst: 3,
    shape: 'pod',
    leaf: '#6e8f45',
    stem: '#587a39',
    fruit: '#d94a30',
    accent: '#f7a23b',
    blurb: 'Summer pods that need heat and a long drink to turn red.',
  },
  {
    id: 'rainpetal',
    name: 'Rainpetal',
    season: 3,
    cost: 26,
    sell: 70,
    growDays: 3,
    thirst: 2,
    shape: 'petal',
    leaf: '#7f9b86',
    stem: '#688475',
    fruit: '#7aa6d8',
    accent: '#cfe6ff',
    blurb: 'A blue winter flower that keeps a bead of meltwater at its heart.',
  },
];

const BY_ID = new Map(CROPS.map((crop) => [crop.id, crop]));

export function cropById(id) {
  return BY_ID.get(id) || null;
}

export function cropIndex(id) {
  return CROPS.findIndex((crop) => crop.id === id);
}

// 0 seed, 1 sprout, 2 young, 3 mature, 4 bloom. Bloom is the harvestable stage.
export function stageOf(progress) {
  if (!(progress > 0.04)) return 0;
  if (progress < 0.3) return 1;
  if (progress < 0.65) return 2;
  if (progress < 1) return 3;
  return 4;
}

export function isRipe(crop) {
  return !!crop && crop.progress >= 1;
}

// Season-modified sell price, rounded to a whole coin.
export function sellPrice(crop, inSeason) {
  return Math.round((crop ? crop.sell : 0) * (inSeason ? 1.5 : 0.7));
}
