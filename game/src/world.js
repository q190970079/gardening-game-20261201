// Bloomkeeper world: the whole simulation. Planting, watering, growth,
// pests, days and lives advance here; render.js only draws this state.

import {
  CROPS, DAY_SECONDS, GRID, INTERACT_RANGE, KEEPER_SPEED, PEST_EAT_SECONDS,
  SHOO_RANGE, START_COINS, START_LIVES, VIEW, dayTuning, makeRng, plotCentre, seasonOf,
} from './config.js';

export const PLOT_EMPTY = 'empty';
export const PLOT_GROWING = 'growing';
export const PLOT_RIPE = 'ripe';
export const PLOT_WILTED = 'wilted';

export function growthStage(plot) {
  if (plot.state !== PLOT_GROWING) return plot.state;
  if (plot.growth < 0.3) return 'seed';
  if (plot.growth < 0.62) return 'sprout';
  return 'growing';
}

export class World {
  constructor(seed = 1) {
    this.rng = makeRng(seed);
    this.reset();
  }

  reset() {
    this.time = 0;
    this.score = 0;
    this.coins = START_COINS;
    this.lives = START_LIVES;
    this.day = 1;
    this.dayTime = 0;
    this.over = false;
    this.selected = 0;
    this.seeds = CROPS.map((c) => c.startSeeds);
    this.harvested = CROPS.map(() => 0);
    this.plots = Array.from({ length: GRID.cols * GRID.rows }, (_, i) => ({
      index: i, state: PLOT_EMPTY, crop: -1, growth: 0, water: 0, ripeLeft: 0, eatLeft: 0, wobble: this.rng() * 6.28,
    }));
    this.keeper = { x: 640, y: 640, face: 1, walkTo: null, pendingPlot: -1, pendingPest: null, watering: 0, shooCooldown: 0 };
    this.pests = [];
    this.spawnTimer = 6;
    this.particles = [];
    this.floaters = [];
    this.message = 'Plant a seed: walk to a bed and press SPACE.';
    this.messageTime = 6;
    this.events = [];
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }

  say(text, seconds = 3.5) { this.message = text; this.messageTime = seconds; }

  nearestPlot(x, y, maxDist = Infinity) {
    let best = -1; let bestDist = maxDist;
    for (const plot of this.plots) {
      const c = plotCentre(plot.index);
      const d = Math.hypot(c.x - x, c.y - y);
      if (d < bestDist) { bestDist = d; best = plot.index; }
    }
    return best;
  }

  plotAt(x, y) {
    for (const plot of this.plots) {
      const c = plotCentre(plot.index);
      if (Math.abs(x - c.x) < 96 && Math.abs(y - c.y) < 82) return plot.index;
    }
    return -1;
  }

  selectCrop(i) {
    if (i >= 0 && i < CROPS.length) { this.selected = i; this.emit('select'); }
  }

  buySeed(i = this.selected) {
    const crop = CROPS[i];
    if (this.coins < crop.seedCost) { this.say(`Not enough coins for ${crop.name} seeds (${crop.seedCost}). Harvest something first.`); this.emit('deny'); return false; }
    this.coins -= crop.seedCost;
    this.seeds[i] += 1;
    this.say(`Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`);
    this.emit('buy', { crop: i });
    return true;
  }

  plant(plot) {
    const i = this.selected;
    if (this.seeds[i] <= 0) {
      if (!this.buySeed(i)) return false;
    }
    this.seeds[i] -= 1;
    plot.state = PLOT_GROWING; plot.crop = i; plot.growth = 0.02; plot.water = 0.35; plot.eatLeft = 0;
    const c = plotCentre(plot.index);
    this.burst(c.x, c.y + 18, '#8a5a2b', 8);
    this.say(`Planted ${CROPS[i].name}. Water it to help it grow.`);
    this.emit('plant', { crop: i });
    return true;
  }

  water(plot) {
    plot.water = 1;
    this.keeper.watering = 0.7;
    const c = plotCentre(plot.index);
    for (let n = 0; n < 16; n += 1) {
      this.particles.push({ x: c.x - 40 + this.rng() * 80, y: c.y - 46, vx: (this.rng() - 0.5) * 30, vy: 90 + this.rng() * 70, life: 0.55, max: 0.55, color: '#3aa0e8', size: 3.5, gravity: 60 });
    }
    this.say(`${CROPS[plot.crop].name} watered.`);
    this.emit('water');
    return true;
  }

  harvest(plot) {
    const crop = CROPS[plot.crop];
    this.score += crop.score;
    this.coins += crop.coins;
    this.harvested[plot.crop] += 1;
    const c = plotCentre(plot.index);
    this.floaters.push({ x: c.x, y: c.y - 40, text: `+${crop.score}`, color: '#1d7a2e', life: 1.2 });
    this.floaters.push({ x: c.x, y: c.y - 16, text: `+${crop.coins} coins`, color: '#a86a00', life: 1.2 });
    this.burst(c.x, c.y - 10, crop.accent, 14);
    plot.state = PLOT_EMPTY; plot.crop = -1; plot.growth = 0; plot.water = 0; plot.ripeLeft = 0;
    this.say(`Harvested ${crop.name}: +${crop.score} score, +${crop.coins} coins.`);
    this.emit('harvest', { crop: crop.id });
    return true;
  }

  clearWilted(plot) {
    plot.state = PLOT_EMPTY; plot.crop = -1; plot.growth = 0; plot.water = 0;
    this.say('Cleared the wilted bed. Plant again.');
    this.emit('clear');
    return true;
  }

  loseLife(reason) {
    this.lives -= 1;
    this.emit('life', { reason });
    if (this.lives <= 0) {
      this.over = true;
      this.say('Game over.');
      this.emit('over');
    } else {
      this.say(`${reason} ${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left.`, 4.5);
    }
  }

  shooPest(pest) {
    if (pest.fleeing) return;
    pest.fleeing = true;
    pest.target = -1;
    this.score += 5;
    this.floaters.push({ x: pest.x, y: pest.y - 26, text: 'Shoo! +5', color: '#7a3ea8', life: 1 });
    this.burst(pest.x, pest.y, '#c9a6ff', 8);
    this.say('Pest chased off. +5 score.');
    this.emit('shoo');
  }

  // The one action button: shoo a pest in reach, else work the nearest bed.
  interact() {
    if (this.over) return;
    const k = this.keeper;
    for (const pest of this.pests) {
      if (!pest.fleeing && Math.hypot(pest.x - k.x, pest.y - k.y) < SHOO_RANGE + 30) { this.shooPest(pest); return; }
    }
    const index = this.nearestPlot(k.x, k.y, INTERACT_RANGE + 60);
    if (index < 0) { this.say('Walk closer to a bed, then press SPACE.'); return; }
    this.workPlot(this.plots[index]);
  }

  workPlot(plot) {
    if (plot.state === PLOT_EMPTY) this.plant(plot);
    else if (plot.state === PLOT_RIPE) this.harvest(plot);
    else if (plot.state === PLOT_WILTED) this.clearWilted(plot);
    else if (plot.water < 0.55) this.water(plot);
    else this.say(`${CROPS[plot.crop].name} is growing well. It needs water again soon.`);
  }

  walkToPlot(index) {
    const c = plotCentre(index);
    this.keeper.walkTo = { x: c.x, y: c.y + 58 };
    this.keeper.pendingPlot = index;
    this.keeper.pendingPest = null;
  }

  walkToPest(pest) {
    this.keeper.pendingPest = pest;
    this.keeper.pendingPlot = -1;
  }

  spawnPest() {
    const candidates = this.plots.filter((p) => p.state === PLOT_RIPE || p.state === PLOT_GROWING);
    if (candidates.length === 0) return;
    const ripe = candidates.filter((p) => p.state === PLOT_RIPE);
    const pool = ripe.length > 0 && this.rng() < 0.75 ? ripe : candidates;
    const target = pool[Math.floor(this.rng() * pool.length)];
    const edge = Math.floor(this.rng() * 3);
    const start = edge === 0 ? { x: 290, y: 140 + this.rng() * 480 }
      : edge === 1 ? { x: VIEW.width - 14, y: 140 + this.rng() * 480 }
        : { x: 320 + this.rng() * 920, y: VIEW.height - 12 };
    this.pests.push({ x: start.x, y: start.y, target: target.index, fleeing: false, eat: 0, wobble: this.rng() * 6.28, kind: Math.floor(this.rng() * 3) });
    this.emit('pest');
  }

  burst(x, y, color, n) {
    for (let i = 0; i < n; i += 1) {
      const a = this.rng() * 6.28; const s = 30 + this.rng() * 90;
      this.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 40, life: 0.6, max: 0.6, color, size: 3 + this.rng() * 3, gravity: 160 });
    }
  }

  step(dt, move) {
    if (this.over) return;
    this.time += dt;
    this.dayTime += dt;
    if (this.messageTime > 0) this.messageTime -= dt;
    const season = seasonOf(this.day);
    const tuning = dayTuning(this.day);

    if (this.dayTime >= DAY_SECONDS) {
      this.dayTime = 0;
      this.day += 1;
      this.score += tuning.dayBonus;
      const s = seasonOf(this.day);
      this.say(`Day ${this.day} — ${s.name}. +${tuning.dayBonus} for surviving the day. Pests get bolder.`, 5);
      this.emit('day', { day: this.day });
    }

    // Keeper movement: keys win over a click-to-walk destination.
    const k = this.keeper;
    if (k.shooCooldown > 0) k.shooCooldown -= dt;
    if (k.watering > 0) k.watering -= dt;
    let vx = move.x; let vy = move.y;
    if (vx === 0 && vy === 0 && k.pendingPest && !k.pendingPest.fleeing) {
      const dx = k.pendingPest.x - k.x; const dy = k.pendingPest.y - k.y;
      const d = Math.hypot(dx, dy);
      if (d < SHOO_RANGE) { this.shooPest(k.pendingPest); k.pendingPest = null; }
      else { vx = dx / d; vy = dy / d; }
    } else if (vx === 0 && vy === 0 && k.walkTo) {
      const dx = k.walkTo.x - k.x; const dy = k.walkTo.y - k.y;
      const d = Math.hypot(dx, dy);
      if (d < 8) {
        k.walkTo = null;
        if (k.pendingPlot >= 0) { this.workPlot(this.plots[k.pendingPlot]); k.pendingPlot = -1; }
      } else { vx = dx / d; vy = dy / d; }
    }
    const len = Math.hypot(vx, vy) || 1;
    if (vx !== 0 || vy !== 0) {
      k.x += (vx / len) * KEEPER_SPEED * dt;
      k.y += (vy / len) * KEEPER_SPEED * dt;
      if (vx !== 0) k.face = vx > 0 ? 1 : -1;
      k.moving = true;
    } else k.moving = false;
    k.x = Math.max(300, Math.min(VIEW.width - 24, k.x));
    k.y = Math.max(120, Math.min(VIEW.height - 26, k.y));

    // Walking into a pest shoos it too, with a short cooldown.
    if (k.shooCooldown <= 0) {
      for (const pest of this.pests) {
        if (!pest.fleeing && Math.hypot(pest.x - k.x, pest.y - k.y) < 46) {
          this.shooPest(pest); k.shooCooldown = 0.5; break;
        }
      }
    }

    // Crops: dry soil slows growth; a ripe crop wilts if left too long.
    for (const plot of this.plots) {
      if (plot.state === PLOT_GROWING) {
        const crop = CROPS[plot.crop];
        plot.water = Math.max(0, plot.water - dt / crop.drySeconds);
        const rate = (plot.water > 0.22 ? 1.25 : 0.5) * season.growth;
        plot.growth += (dt / crop.growSeconds) * rate;
        if (plot.growth >= 1) {
          plot.state = PLOT_RIPE; plot.ripeLeft = crop.ripeSeconds;
          const c = plotCentre(plot.index);
          this.floaters.push({ x: c.x, y: c.y - 52, text: `${crop.name} ripe!`, color: '#1d7a2e', life: 1.4 });
          this.emit('ripe', { crop: crop.id });
        }
      } else if (plot.state === PLOT_RIPE) {
        plot.ripeLeft -= dt;
        if (plot.ripeLeft <= 0) {
          plot.state = PLOT_WILTED;
          this.loseLife(`A ${CROPS[plot.crop].name} wilted unharvested.`);
          if (this.over) return;
        }
      }
    }

    // Pests: walk to a bed, then eat. Eating a ripe crop costs a life.
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnTimer = tuning.spawnEvery * (0.7 + this.rng() * 0.6);
      if (this.pests.filter((p) => !p.fleeing).length < tuning.maxPests) this.spawnPest();
    }
    const pestSpeed = tuning.pestSpeed * season.pestSpeed;
    for (const pest of this.pests) {
      pest.wobble += dt * 9;
      if (pest.fleeing) {
        pest.x += (pest.x < VIEW.width / 2 ? -1 : 1) * pestSpeed * 2.4 * dt;
        pest.y += pestSpeed * 1.4 * dt;
        continue;
      }
      const plot = this.plots[pest.target];
      if (!plot || plot.state === PLOT_EMPTY || plot.state === PLOT_WILTED) { pest.fleeing = true; continue; }
      const c = plotCentre(pest.target);
      const dx = c.x - pest.x; const dy = c.y + 10 - pest.y;
      const d = Math.hypot(dx, dy);
      if (d > 26) {
        pest.x += (dx / d) * pestSpeed * dt;
        pest.y += (dy / d) * pestSpeed * dt;
        pest.eat = 0;
      } else {
        pest.eat += dt;
        plot.eatLeft = pest.eat / PEST_EAT_SECONDS;
        if (pest.eat >= PEST_EAT_SECONDS) {
          const wasRipe = plot.state === PLOT_RIPE;
          const name = CROPS[plot.crop].name;
          plot.state = PLOT_EMPTY; plot.crop = -1; plot.growth = 0; plot.water = 0; plot.eatLeft = 0;
          pest.fleeing = true;
          this.burst(c.x, c.y, '#6b4a2b', 12);
          if (wasRipe) { this.loseLife(`A pest ate a ripe ${name}.`); if (this.over) return; }
          else { this.say(`A pest ate a young ${name}. Chase pests off sooner.`); this.emit('eaten'); }
        }
      }
    }
    this.pests = this.pests.filter((p) => p.x > -60 && p.x < VIEW.width + 60 && p.y < VIEW.height + 60);

    for (const p of this.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt; }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) { f.life -= dt; f.y -= 26 * dt; }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }
}
