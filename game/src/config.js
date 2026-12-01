// Bloomkeeper tuning: crops, seasons, layout and difficulty. Every number
// the game balances on lives here so world.js and render.js agree.

export const VIEW = { width: 1280, height: 720 };
export const STEP = 1 / 60;
export const DAY_SECONDS = 50;
export const START_LIVES = 3;
export const START_COINS = 24;

// One entry per crop. growSeconds is the time from seed to ripe at a good
// watering level; ripeSeconds is how long a ripe crop waits before it wilts.
export const CROPS = [
  {
    id: 'radish', name: 'Radish', key: '1',
    growSeconds: 12, ripeSeconds: 16, drySeconds: 26,
    score: 10, coins: 5, seedCost: 2, startSeeds: 6,
    body: '#e5484d', leaf: '#3e9b4f', accent: '#ffb3b8',
  },
  {
    id: 'carrot', name: 'Carrot', key: '2',
    growSeconds: 20, ripeSeconds: 20, drySeconds: 32,
    score: 22, coins: 8, seedCost: 4, startSeeds: 4,
    body: '#f08a24', leaf: '#2f8f3e', accent: '#ffc98a',
  },
  {
    id: 'pumpkin', name: 'Pumpkin', key: '3',
    growSeconds: 32, ripeSeconds: 26, drySeconds: 40,
    score: 48, coins: 16, seedCost: 8, startSeeds: 2,
    body: '#e8710a', leaf: '#357a38', accent: '#ffb35c',
  },
];

export const SEASONS = [
  { name: 'Spring', growth: 1.0, pestSpeed: 1.0, sky: ['#bfe8ff', '#eafbe7'], grass: '#7ec850' },
  { name: 'Summer', growth: 1.12, pestSpeed: 1.15, sky: ['#8fd8ff', '#fff3c4'], grass: '#69bd45' },
  { name: 'Autumn', growth: 0.95, pestSpeed: 1.05, sky: ['#ffd9a0', '#ffeeda'], grass: '#a8b04c' },
  { name: 'Winter', growth: 0.78, pestSpeed: 0.9, sky: ['#cfe4f7', '#f4faff'], grass: '#9fc4a8' },
];
export const DAYS_PER_SEASON = 3;
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Garden beds: 5 columns by 3 rows on the right of the inventory panel.
export const GRID = { cols: 5, rows: 3, x: 296, y: 122, w: 184, h: 156, gapX: 10, gapY: 12 };
export const KEEPER_SPEED = 265;
export const INTERACT_RANGE = 118;
export const SHOO_RANGE = 84;
export const PEST_EAT_SECONDS = 2.4;

// Difficulty for a given day: pests arrive faster, walk faster and crowd in.
export function dayTuning(day) {
  return {
    spawnEvery: Math.max(3.2, 9.5 - day * 0.75),
    pestSpeed: 58 + day * 7,
    maxPests: Math.min(9, 2 + day),
    dayBonus: 25,
  };
}

export function seasonOf(day) {
  return SEASONS[Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length];
}

export function plotRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.w + GRID.gapX),
    y: GRID.y + row * (GRID.h + GRID.gapY),
    w: GRID.w, h: GRID.h, col, row,
  };
}

export function plotCentre(index) {
  const r = plotRect(index);
  return { x: r.x + r.w / 2, y: r.y + r.h / 2 };
}

// Deterministic random source so screenshot scenes and tests repeat exactly.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
