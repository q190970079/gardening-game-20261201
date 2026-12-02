// Bloomkeeper v2 — shared layout, crop balance and palette.
// One clear job: every number the world, input and renderer agree on.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const BED_COLS = 5;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;
export const BED_W = 186;
export const BED_H = 156;

// Bed centres on the 1280x720 stage: five columns, three rows.
export function bedCentre(index) {
  return {
    x: 388 + (index % BED_COLS) * 194,
    y: 200 + Math.floor(index / BED_COLS) * 168,
  };
}

// Where the keeper stands to tend a bed: at its front edge, can in reach.
export function bedStandPoint(index) {
  const c = bedCentre(index);
  return { x: c.x, y: c.y + 48 };
}

export const CROP_TYPES = [
  { id: 'radish', name: 'Radish', growSeconds: 16, points: 10, coins: 5, seedCost: 2, ripeSeconds: 14 },
  { id: 'carrot', name: 'Carrot', growSeconds: 26, points: 22, coins: 9, seedCost: 4, ripeSeconds: 16 },
  { id: 'pumpkin', name: 'Pumpkin', growSeconds: 42, points: 48, coins: 18, seedCost: 8, ripeSeconds: 20 },
];

export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// Three days make a season; the week strip shows the current seven days.
export function seasonOfDay(day) {
  return SEASONS[Math.floor((day - 1) / 3) % 4];
}
export function weekStartOfDay(day) {
  return day - ((day - 1) % 7);
}

export const START_COINS = 24;
export const START_SEEDS = [6, 4, 2];
export const START_LIVES = 3;
export const DAY_SECONDS = 45;
export const DAY_BONUS = 20;
export const SHOO_POINTS = 5;
export const SHOO_COINS = 3;
export const KEEPER_SPEED = 235;
export const INTERACT_RADIUS = 124;

export const PALETTE = {
  hudGreen: '#1d4a2c',
  hudGreenDark: '#14361f',
  panelCream: '#fdf6e3',
  panelEdge: '#8a6b3f',
  soilDry: '#bb8a52',
  soilWet: '#5a3719',
  soilFurrow: '#7d5230',
  woodLight: '#b07f45',
  woodDark: '#7c5527',
  grass: '#5da244',
  grassDark: '#4c8a38',
  leaf: '#3e9e4f',
  leafDark: '#2c7a3c',
  radish: '#ef5d7a',
  carrot: '#f08a24',
  pumpkin: '#e8761e',
  gold: '#f5b921',
  heart: '#ef4b5b',
  ink: '#2e2418',
};

// Deterministic speckle positions inside a bed, so soil texture never drifts.
export function soilSpeckles(seed) {
  const out = [];
  let s = (seed * 2654435761) >>> 0;
  for (let i = 0; i < 26; i += 1) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const rx = (s >>> 8) / 16777216;
    s = (s * 1664525 + 1013904223) >>> 0;
    const ry = (s >>> 8) / 16777216;
    out.push({ x: rx, y: ry, r: 1.4 + (i % 3) * 0.7 });
  }
  return out;
}

// Clickable regions shared by the renderer and the input handler.
export const START_BUTTON = { x: 440, y: 508, w: 400, h: 62 };
export const RESTART_BUTTON = { x: 440, y: 508, w: 400, h: 62 };

export function seedCardRect(index) {
  return { x: 18, y: 148 + index * 84, w: 252, h: 76 };
}
export function seedBuyRect(index) {
  const card = seedCardRect(index);
  return { x: card.x + 176, y: card.y + 40, w: 66, h: 26 };
}
export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
