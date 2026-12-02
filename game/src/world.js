// Bloomkeeper v2 — the garden simulation: beds, crops, pests, days, lives.
// One clear job: own every rule of the game; rendering and input only read it.

import {
  BED_COUNT, CROP_TYPES, START_COINS, START_SEEDS, START_LIVES,
  DAY_SECONDS, DAY_BONUS, SHOO_POINTS, SHOO_COINS, KEEPER_SPEED,
  INTERACT_RADIUS, bedCentre, bedStandPoint, seasonOfDay,
} from './config.js';

// Small seeded generator so staged scenes and test runs repeat exactly.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld(seed = 7) {
  return {
    rng: mulberry32(seed),
    time: 0,
    plots: Array.from({ length: BED_COUNT }, () => ({
      state: 'empty', crop: -1, growth: 0, water: 0, ripeAge: 0, eat: 0,
    })),
    keeper: {
      x: 776, y: 486, tx: null, ty: null, face: 1, walkPhase: 0,
      watering: 0, pendingBed: -1, pendingPest: null, moving: false,
    },
    pests: [],
    popups: [],
    droplets: [],
    events: [],
    seeds: [...START_SEEDS],
    coins: START_COINS,
    score: 0,
    lives: START_LIVES,
    day: 1,
    dayTime: 0,
    selected: 0,
    harvested: [0, 0, 0],
    pestTimer: 6,
    over: false,
    message: 'Plant a seed: walk to a bed and press SPACE.',
  };
}

// The visible stage of a plot, from its state and growth.
export function stageOf(plot) {
  if (plot.state === 'empty') return 'empty';
  if (plot.state === 'wilted') return 'wilted';
  if (plot.state === 'ripe') return 'ripe';
  if (plot.growth < 0.22) return 'seed';
  if (plot.growth < 0.62) return 'sprout';
  return 'bud';
}

export function setMessage(world, text) {
  world.message = text;
}

export function addPopup(world, x, y, text, color = '#f5b921') {
  world.popups.push({ x, y, text, color, life: 1.6, maxLife: 1.6 });
}

export function plantSeed(world, index) {
  const plot = world.plots[index];
  if (!plot || plot.state !== 'empty') return false;
  if (world.seeds[world.selected] <= 0) {
    setMessage(world, `No ${CROP_TYPES[world.selected].name} seeds left — press B to buy more.`);
    return false;
  }
  world.seeds[world.selected] -= 1;
  plot.state = 'growing';
  plot.crop = world.selected;
  plot.growth = 0.03;
  plot.water = 0.5;
  plot.ripeAge = 0;
  plot.eat = 0;
  world.events.push('plant');
  setMessage(world, `${CROP_TYPES[plot.crop].name} planted. Water it to help it grow.`);
  return true;
}

// A burst of droplets from the can's spout toward the bed's three plants.
export function spawnWaterDroplets(world, index) {
  const c = bedCentre(index);
  const k = world.keeper;
  const spoutX = k.x + k.face * 30;
  const spoutY = k.y - 20;
  for (let i = 0; i < 24; i += 1) {
    const plantX = c.x - 52 + (i % 3) * 52;
    const spread = (world.rng() - 0.5) * 26;
    world.droplets.push({
      x: spoutX, y: spoutY,
      vx: (plantX + spread - spoutX) * 2.4,
      vy: -46 - world.rng() * 30,
      life: 0.55 + world.rng() * 0.25,
    });
  }
}

export function waterBed(world, index) {
  const plot = world.plots[index];
  if (!plot || plot.state !== 'growing') return false;
  plot.water = 1;
  world.keeper.watering = 0.9;
  spawnWaterDroplets(world, index);
  world.events.push('water');
  setMessage(world, `${CROP_TYPES[plot.crop].name} watered. Wet soil grows crops faster.`);
  return true;
}

export function harvestBed(world, index) {
  const plot = world.plots[index];
  if (!plot || plot.state !== 'ripe') return false;
  const crop = CROP_TYPES[plot.crop];
  world.score += crop.points;
  world.coins += crop.coins;
  world.harvested[plot.crop] += 1;
  const c = bedCentre(index);
  addPopup(world, c.x, c.y - 34, `+${crop.coins} coins`, '#f5b921');
  addPopup(world, c.x, c.y - 12, `+${crop.points} pts`, '#bff0c2');
  plot.state = 'empty';
  plot.crop = -1;
  plot.growth = 0;
  plot.water = 0;
  plot.ripeAge = 0;
  plot.eat = 0;
  world.events.push('harvest');
  setMessage(world, `${crop.name} harvested: +${crop.points} points, +${crop.coins} coins.`);
  return true;
}

export function clearBed(world, index) {
  const plot = world.plots[index];
  if (!plot || plot.state !== 'wilted') return false;
  plot.state = 'empty';
  plot.crop = -1;
  plot.growth = 0;
  plot.water = 0;
  world.events.push('clear');
  setMessage(world, 'Wilted bed cleared. Plant something fresh.');
  return true;
}

// One press does the right job for the bed: plant, water, harvest or clear.
export function interactBed(world, index) {
  const plot = world.plots[index];
  if (!plot) return false;
  if (plot.state === 'empty') return plantSeed(world, index);
  if (plot.state === 'growing') return waterBed(world, index);
  if (plot.state === 'ripe') return harvestBed(world, index);
  return clearBed(world, index);
}

export function buySeed(world) {
  const crop = CROP_TYPES[world.selected];
  if (world.coins < crop.seedCost) {
    setMessage(world, `A ${crop.name} seed costs ${crop.seedCost} coins — harvest crops to earn more.`);
    return false;
  }
  world.coins -= crop.seedCost;
  world.seeds[world.selected] += 1;
  world.events.push('buy');
  setMessage(world, `Bought a ${crop.name} seed for ${crop.seedCost} coins.`);
  return true;
}

// Send the keeper walking to a bed, tending it on arrival.
export function walkToBed(world, index) {
  const p = bedStandPoint(index);
  world.keeper.tx = p.x;
  world.keeper.ty = p.y;
  world.keeper.pendingBed = index;
  world.keeper.pendingPest = null;
}

export function walkToPoint(world, x, y) {
  world.keeper.tx = Math.max(300, Math.min(1264, x));
  world.keeper.ty = Math.max(118, Math.min(646, y));
  world.keeper.pendingBed = -1;
  world.keeper.pendingPest = null;
}

export function walkToPest(world, pest) {
  world.keeper.tx = pest.x;
  world.keeper.ty = pest.y;
  world.keeper.pendingPest = pest;
  world.keeper.pendingBed = -1;
}

// The bed SPACE should tend: the nearest one the keeper can reach.
export function nearestBedInReach(world) {
  let best = -1;
  let bestDist = INTERACT_RADIUS;
  for (let i = 0; i < BED_COUNT; i += 1) {
    const c = bedCentre(i);
    const d = Math.hypot(world.keeper.x - c.x, world.keeper.y - c.y);
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return best;
}

export function loseLife(world, why) {
  if (world.over) return;
  world.lives = Math.max(0, world.lives - 1);
  world.events.push('life');
  if (world.lives <= 0) {
    world.over = true;
    world.events.push('over');
    setMessage(world, 'The pests and the wilting won this season.');
  } else if (why === 'wilt') {
    setMessage(world, `A ripe crop wilted — a heart lost. ${world.lives} left.`);
  } else {
    setMessage(world, `A pest ate a ripe crop — a heart lost. ${world.lives} left.`);
  }
}

export function shooPest(world, pest) {
  if (!pest || pest.fleeing) return false;
  pest.fleeing = true;
  world.score += SHOO_POINTS;
  world.coins += SHOO_COINS;
  addPopup(world, pest.x, pest.y - 26, `+${SHOO_POINTS} Shooed!`, '#ffd7e8');
  world.events.push('shoo');
  setMessage(world, 'Pest shooed off! Walk into pests to chase them away.');
  return true;
}

function cropBeds(world) {
  const out = [];
  for (let i = 0; i < BED_COUNT; i += 1) {
    const s = world.plots[i].state;
    if (s === 'growing' || s === 'ripe') out.push(i);
  }
  return out;
}

function pickPestTarget(world) {
  const beds = cropBeds(world);
  if (beds.length === 0) return -1;
  const ripe = beds.filter((i) => world.plots[i].state === 'ripe');
  const pool = ripe.length > 0 ? ripe : beds;
  return pool[Math.floor(world.rng() * pool.length)];
}

export function spawnPest(world) {
  const target = pickPestTarget(world);
  if (target < 0) return null;
  const fromLeft = world.rng() < 0.5;
  const pest = {
    x: fromLeft ? 296 : 1266,
    y: 150 + world.rng() * 430,
    target,
    fleeing: false,
    eating: false,
    speed: 52 + world.day * 4 + world.rng() * 12,
    kind: Math.floor(world.rng() * 3),
    phase: world.rng() * Math.PI * 2,
  };
  world.pests.push(pest);
  world.events.push('pest');
  return pest;
}

function updatePests(world, dt) {
  const k = world.keeper;
  for (const pest of world.pests) {
    pest.phase += dt * 14;
    if (pest.fleeing) {
      const edgeX = pest.x < 640 ? 280 : 1284;
      const dx = edgeX - pest.x;
      pest.x += Math.sign(dx) * 190 * dt;
      pest.y += Math.sin(pest.phase * 0.4) * 22 * dt;
      continue;
    }
    // Walking into a pest shoos it, mouse chase or keyboard alike.
    if (Math.hypot(k.x - pest.x, k.y - pest.y) < 46) {
      shooPest(world, pest);
      continue;
    }
    const plot = world.plots[pest.target];
    if (!plot || (plot.state !== 'growing' && plot.state !== 'ripe')) {
      pest.target = pickPestTarget(world);
      pest.eating = false;
      if (pest.target < 0) { pest.fleeing = true; continue; }
    }
    const c = bedCentre(pest.target);
    const dx = c.x - pest.x;
    const dy = (c.y + 6) - pest.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 26) {
      pest.eating = false;
      pest.x += (dx / dist) * pest.speed * dt;
      pest.y += (dy / dist) * pest.speed * dt;
    } else {
      pest.eating = true;
      const target = world.plots[pest.target];
      if (target.state === 'growing') {
        target.growth -= 0.085 * dt;
        if (target.growth <= 0.02) {
          target.state = 'empty';
          target.crop = -1;
          target.growth = 0;
          setMessage(world, 'A pest ate a young crop. Chase pests off sooner!');
          pest.target = pickPestTarget(world);
        }
      } else if (target.state === 'ripe') {
        target.eat += dt;
        if (target.eat >= 5) {
          target.state = 'empty';
          target.crop = -1;
          target.growth = 0;
          target.eat = 0;
          loseLife(world, 'pest');
          pest.target = pickPestTarget(world);
        }
      }
    }
  }
  world.pests = world.pests.filter((p) => !(p.fleeing && (p.x < 284 || p.x > 1280)));
  if (k.pendingPest) {
    if (!world.pests.includes(k.pendingPest) || k.pendingPest.fleeing) {
      k.pendingPest = null;
      k.tx = null;
    } else {
      k.tx = k.pendingPest.x;
      k.ty = k.pendingPest.y;
    }
  }
}

function updateKeeper(world, dt, moveX, moveY) {
  const k = world.keeper;
  k.watering = Math.max(0, k.watering - dt);
  if (moveX !== 0 || moveY !== 0) {
    const len = Math.hypot(moveX, moveY) || 1;
    k.x += (moveX / len) * KEEPER_SPEED * dt;
    k.y += (moveY / len) * KEEPER_SPEED * dt;
    k.tx = null;
    k.ty = null;
    k.pendingBed = -1;
    k.pendingPest = null;
    k.moving = true;
    if (moveX !== 0) k.face = Math.sign(moveX);
    k.walkPhase += dt * 11;
  } else if (k.tx !== null) {
    const dx = k.tx - k.x;
    const dy = k.ty - k.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 7) {
      k.x = k.tx;
      k.y = k.ty;
      k.moving = false;
      const bed = k.pendingBed;
      k.tx = null;
      k.ty = null;
      k.pendingBed = -1;
      if (bed >= 0) interactBed(world, bed);
    } else {
      k.x += (dx / dist) * KEEPER_SPEED * dt;
      k.y += (dy / dist) * KEEPER_SPEED * dt;
      k.moving = true;
      if (Math.abs(dx) > 4) k.face = Math.sign(dx);
      k.walkPhase += dt * 11;
    }
  } else {
    k.moving = false;
  }
  k.x = Math.max(302, Math.min(1262, k.x));
  k.y = Math.max(126, Math.min(644, k.y));
}

function seasonDrying(day) {
  const season = seasonOfDay(day);
  if (season === 'Summer') return 1.35;
  if (season === 'Winter') return 0.75;
  return 1;
}

function updatePlots(world, dt) {
  const drying = seasonDrying(world.day);
  for (let i = 0; i < BED_COUNT; i += 1) {
    const plot = world.plots[i];
    if (plot.state === 'growing') {
      plot.water = Math.max(0, plot.water - 0.025 * drying * dt);
      const crop = CROP_TYPES[plot.crop];
      plot.growth += (dt / crop.growSeconds) * (0.25 + 1.55 * plot.water);
      if (plot.growth >= 1) {
        plot.growth = 1;
        plot.state = 'ripe';
        plot.ripeAge = 0;
        const c = bedCentre(i);
        addPopup(world, c.x, c.y - 30, 'Ripe!', '#ffe27a');
        world.events.push('ripe');
        setMessage(world, `${crop.name} is ripe — harvest it before it wilts!`);
      }
    } else if (plot.state === 'ripe') {
      plot.ripeAge += dt;
      if (plot.ripeAge >= CROP_TYPES[plot.crop].ripeSeconds) {
        plot.state = 'wilted';
        plot.eat = 0;
        world.events.push('wilt');
        loseLife(world, 'wilt');
      }
    }
  }
}

function advanceDay(world) {
  world.day += 1;
  world.dayTime = 0;
  world.score += DAY_BONUS;
  world.pestTimer = Math.min(world.pestTimer, 1.2);
  world.events.push('day');
  setMessage(world, `Day ${world.day} — ${seasonOfDay(world.day)}. Pests come faster now.`);
}

// Advance the whole garden by dt seconds of game time.
export function updateWorld(world, dt, moveX = 0, moveY = 0) {
  if (world.over) return;
  world.time += dt;
  world.dayTime += dt;
  if (world.dayTime >= DAY_SECONDS) advanceDay(world);
  updateKeeper(world, dt, moveX, moveY);
  updatePlots(world, dt);
  updatePests(world, dt);
  const maxPests = Math.min(6, 2 + world.day);
  world.pestTimer -= dt;
  if (world.pestTimer <= 0) {
    if (world.pests.filter((p) => !p.fleeing).length < maxPests) spawnPest(world);
    world.pestTimer = Math.max(3.5, 13 - world.day * 0.9);
  }
  for (const popup of world.popups) {
    popup.life -= dt;
    popup.y -= 26 * dt;
  }
  world.popups = world.popups.filter((p) => p.life > 0);
  for (const drop of world.droplets) {
    drop.vy += 420 * dt;
    drop.x += drop.vx * dt;
    drop.y += drop.vy * dt;
    drop.life -= dt;
  }
  world.droplets = world.droplets.filter((d) => d.life > 0);
}
