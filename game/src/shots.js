// Bloomkeeper v2 — deterministic staged scenes for the four screenshots.
// One clear job: arrange a fixed garden state per shot, with no drift.

import { bedStandPoint } from './config.js';
import { spawnWaterDroplets } from './world.js';

function setPlot(world, index, crop, state, growth = 0, water = 0, ripeAge = 0) {
  const plot = world.plots[index];
  plot.crop = crop;
  plot.state = state;
  plot.growth = growth;
  plot.water = water;
  plot.ripeAge = ripeAge;
  plot.eat = 0;
}

function clearPlots(world) {
  for (let i = 0; i < world.plots.length; i += 1) setPlot(world, i, -1, 'empty');
}

// A full mid-game garden: every crop stage on show at once.
function stagePlayGarden(world) {
  clearPlots(world);
  setPlot(world, 0, 0, 'ripe', 1, 0.6, 2);
  setPlot(world, 1, 1, 'growing', 0.75, 0.8);
  setPlot(world, 2, 2, 'growing', 0.35, 0.7);
  setPlot(world, 3, 0, 'growing', 0.12, 0.18);
  setPlot(world, 5, 1, 'ripe', 1, 0.5, 3);
  setPlot(world, 6, 2, 'growing', 0.68, 1);
  setPlot(world, 7, 0, 'growing', 0.45, 0.85);
  setPlot(world, 8, 1, 'wilted', 1, 0);
  setPlot(world, 9, 2, 'growing', 0.3, 0.6);
  setPlot(world, 10, 1, 'growing', 0.4, 0.22);
  setPlot(world, 12, 0, 'growing', 0.8, 0.9);
  setPlot(world, 14, 2, 'ripe', 1, 0.7, 1);
}

// Advance staged droplets along their arcs so the spray reads mid-air.
function settleDroplets(world) {
  for (let step = 0; step < 16; step += 1) {
    for (const d of world.droplets) {
      d.vy += 420 / 60;
      d.x += d.vx / 60;
      d.y += d.vy / 60;
    }
  }
}

function stageTitle(world) {
  stagePlayGarden(world);
  world.day = 1;
  world.dayTime = 9;
  world.score = 0;
  world.coins = 24;
  world.lives = 3;
  world.selected = 0;
  world.seeds = [6, 4, 2];
  world.harvested = [0, 0, 0];
  world.message = 'Plant a seed: walk to a bed and press SPACE.';
  const stand = bedStandPoint(14);
  world.keeper.x = stand.x;
  world.keeper.y = stand.y;
  world.keeper.face = -1;
  return 'title';
}

function stagePlay(world) {
  stagePlayGarden(world);
  world.day = 2;
  world.dayTime = 15;
  world.score = 132;
  world.coins = 41;
  world.lives = 3;
  world.selected = 1;
  world.seeds = [4, 3, 1];
  world.harvested = [3, 2, 0];
  world.message = 'Watering the pumpkins — the ripe radishes are ready to harvest!';
  const stand = bedStandPoint(6);
  world.keeper.x = stand.x - 46;
  world.keeper.y = stand.y;
  world.keeper.face = 1;
  world.keeper.watering = 0.9;
  spawnWaterDroplets(world, 6);
  settleDroplets(world);
  return 'play';
}

function stageIntense(world) {
  stagePlayGarden(world);
  setPlot(world, 0, 1, 'growing', 0.4, 0.8);
  setPlot(world, 5, 1, 'ripe', 1, 0.5, 4);
  world.day = 6;
  world.dayTime = 31;
  world.score = 496;
  world.coins = 68;
  world.lives = 2;
  world.selected = 2;
  world.seeds = [2, 4, 3];
  world.harvested = [10, 7, 3];
  world.message = 'Day 6 — Summer. Pests are eating the ripe carrots!';
  world.pests = [
    { x: 410, y: 372, target: 5, fleeing: false, eating: true, speed: 72, kind: 0, phase: 1.2 },
    { x: 388, y: 528, target: 10, fleeing: false, eating: false, speed: 76, kind: 1, phase: 2.6 },
    { x: 1142, y: 530, target: 14, fleeing: false, eating: true, speed: 80, kind: 2, phase: 4.1 },
  ];
  world.plots[5].eat = 2.4;
  const stand = bedStandPoint(12);
  world.keeper.x = stand.x;
  world.keeper.y = stand.y;
  world.keeper.face = 1;
  world.popups = [
    { x: 776, y: 498, text: '+9 coins', color: '#f5b921', life: 1.5, maxLife: 1.6 },
    { x: 776, y: 520, text: '+22 pts', color: '#bff0c2', life: 1.5, maxLife: 1.6 },
  ];
  return 'play';
}

function stageOver(world) {
  stagePlayGarden(world);
  world.day = 8;
  world.dayTime = 22;
  world.score = 742;
  world.coins = 18;
  world.lives = 0;
  world.selected = 0;
  world.seeds = [0, 1, 0];
  world.harvested = [14, 11, 5];
  world.over = true;
  world.message = 'The pests and the wilting won this season.';
  world.keeper.x = 1050;
  world.keeper.y = 584;
  world.keeper.face = -1;
  return 'over';
}

// Stage the named screenshot scene and return the screen it belongs on.
export function stageShotScene(world, name) {
  world.pests = [];
  world.popups = [];
  world.droplets = [];
  world.keeper.watering = 0;
  world.keeper.tx = null;
  world.keeper.ty = null;
  world.keeper.pendingBed = -1;
  world.keeper.pendingPest = null;
  if (name === 'title') return stageTitle(world);
  if (name === 'play') return stagePlay(world);
  if (name === 'intense') return stageIntense(world);
  if (name === 'over') return stageOver(world);
  return 'title';
}
