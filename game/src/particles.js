// particles.js — small pooled bursts of drops, dust and sparks for actions.
// Purely visual: update() steps physics, draw() paints additive glints.

const KINDS = {
  water: {
    colors: ['#7fc6e8', '#a9dcf2', '#4f9fc6', '#d7f1fb'],
    count: 18,
    speed: [60, 190],
    size: [1.6, 3.6],
    life: [0.35, 0.8],
    gravity: 420,
    rise: 120,
  },
  till: {
    colors: ['#6b4a31', '#8a6240', '#4a3429', '#a07a4e'],
    count: 16,
    speed: [30, 120],
    size: [1.5, 3.2],
    life: [0.35, 0.7],
    gravity: 300,
    rise: 90,
  },
  plant: {
    colors: ['#8fae5b', '#b9d07c', '#e3bd58', '#6f8f46'],
    count: 12,
    speed: [20, 90],
    size: [1.4, 3],
    life: [0.35, 0.75],
    gravity: 120,
    rise: 70,
  },
  harvest: {
    colors: ['#e8b34a', '#f7df9a', '#f2c66d', '#fff6d8'],
    count: 22,
    speed: [50, 210],
    size: [1.8, 4],
    life: [0.45, 0.95],
    gravity: 260,
    rise: 150,
  },
  weed: {
    colors: ['#719457', '#89a566', '#597944', '#c9d6a4'],
    count: 12,
    speed: [30, 110],
    size: [1.4, 3],
    life: [0.3, 0.6],
    gravity: 240,
    rise: 80,
  },
  sell: {
    colors: ['#f4c95d', '#ffe9a8', '#c98a35', '#fff4cc'],
    count: 26,
    speed: [70, 240],
    size: [1.8, 4.2],
    life: [0.45, 1],
    gravity: 380,
    rise: 210,
  },
  buy: {
    colors: ['#e8b34a', '#a9731f', '#f7df9a'],
    count: 8,
    speed: [30, 90],
    size: [1.4, 2.8],
    life: [0.25, 0.5],
    gravity: 260,
    rise: 70,
  },
};

export function createParticles() {
  return { items: [], seed: 0 };
}

function rand(ps) {
  // A local LCG keeps bursts deterministic without touching the world's stream.
  ps.seed = (ps.seed * 1664525 + 1013904223) >>> 0;
  return ps.seed / 4294967296;
}

export function burst(ps, x, y, kind = 'plant', amount = 0) {
  const spec = KINDS[kind] || KINDS.plant;
  const n = amount > 0 ? amount : spec.count;
  for (let k = 0; k < n; k++) {
    const angle = -Math.PI / 2 + (rand(ps) - 0.5) * 2.4;
    const speed = spec.speed[0] + rand(ps) * (spec.speed[1] - spec.speed[0]);
    const life = spec.life[0] + rand(ps) * (spec.life[1] - spec.life[0]);
    ps.items.push({
      x,
      y,
      vx: Math.cos(angle) * speed * 0.8 + (rand(ps) - 0.5) * 40,
      vy: Math.sin(angle) * speed - spec.rise * rand(ps),
      g: spec.gravity,
      size: spec.size[0] + rand(ps) * (spec.size[1] - spec.size[0]),
      life,
      maxLife: life,
      color: spec.colors[Math.floor(rand(ps) * spec.colors.length) % spec.colors.length],
      spin: rand(ps) * Math.PI * 2,
    });
  }
  if (ps.items.length > 420) ps.items.splice(0, ps.items.length - 420);
}

export function updateParticles(ps, dt) {
  const step = Math.min(dt, 0.05);
  for (let i = ps.items.length - 1; i >= 0; i--) {
    const p = ps.items[i];
    p.life -= step;
    if (p.life <= 0) {
      ps.items.splice(i, 1);
      continue;
    }
    p.vy += p.g * step;
    p.vx *= 1 - 1.6 * step;
    p.x += p.vx * step;
    p.y += p.vy * step;
  }
}

export function drawParticles(ctx, ps) {
  for (const p of ps.items) {
    const t = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = Math.min(1, t * 1.4);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.55 + t * 0.45), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
