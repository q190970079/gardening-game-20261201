// Screenshot scenes behind ?shot=title|play|intense|over. Each scene puts
// the real world into a state a player would reach — crops at several
// stages, the keeper mid-watering, pests closing in, a finished run — then
// steps the simulation briefly so particles and motion settle naturally.

import { plotCentre } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { PLOT_GROWING, PLOT_RIPE, PLOT_WILTED } from './world.js';

function setPlot(world, index, crop, growth, water = 0.8) {
  const plot = world.plots[index];
  plot.crop = crop; plot.growth = growth; plot.water = water;
  if (growth >= 1) { plot.state = PLOT_RIPE; plot.ripeLeft = 14; }
  else plot.state = PLOT_GROWING;
  return plot;
}

function gardenInProgress(world) {
  setPlot(world, 0, 0, 1);            // radish ripe
  setPlot(world, 1, 1, 0.72);         // carrot growing
  setPlot(world, 2, 2, 0.4);          // pumpkin sprout
  setPlot(world, 3, 0, 0.18, 0.1);    // radish seed, thirsty
  setPlot(world, 5, 1, 1);            // carrot ripe
  setPlot(world, 6, 2, 0.82);         // pumpkin growing
  setPlot(world, 7, 0, 0.55);         // radish sprout
  setPlot(world, 9, 2, 0.24);         // pumpkin seed
  setPlot(world, 10, 1, 0.6, 0.12);   // carrot thirsty
  setPlot(world, 12, 0, 0.88);        // radish nearly ripe
  setPlot(world, 14, 2, 1);           // pumpkin ripe
  world.plots[8].state = PLOT_WILTED; world.plots[8].crop = 1;
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    gardenInProgress(world);
    world.score = 0;
    return SCREEN_TITLE;
  }
  if (name === 'play') {
    gardenInProgress(world);
    world.score = 132; world.coins = 41; world.day = 2; world.dayTime = 18;
    world.seeds = [4, 3, 1]; world.harvested = [3, 2, 0]; world.selected = 1;
    const c = plotCentre(6);
    world.keeper.x = c.x - 30; world.keeper.y = c.y + 62; world.keeper.face = 1;
    world.water(world.plots[6]);
    world.say('Pumpkin watered. Harvest the ripe radishes next.', 9);
    for (let i = 0; i < 12; i += 1) world.step(1 / 60, { x: 0, y: 0 });
    return SCREEN_PLAY;
  }
  if (name === 'intense') {
    gardenInProgress(world);
    world.score = 486; world.coins = 63; world.day = 6; world.dayTime = 33; world.lives = 2;
    world.seeds = [2, 4, 3]; world.harvested = [9, 7, 3]; world.selected = 2;
    const c = plotCentre(5);
    world.keeper.x = c.x - 90; world.keeper.y = c.y + 70; world.keeper.face = 1;
    world.harvest(world.plots[0]);
    setPlot(world, 0, 1, 0.35);
    world.pests = [
      { x: c.x + 120, y: c.y + 6, target: 5, fleeing: false, eat: 1.5, wobble: 2, kind: 0 },
      { x: plotCentre(14).x - 130, y: plotCentre(14).y - 30, target: 14, fleeing: false, eat: 0, wobble: 4, kind: 1 },
      { x: plotCentre(12).x + 60, y: plotCentre(12).y + 110, target: 12, fleeing: false, eat: 0, wobble: 1, kind: 2 },
      { x: 330, y: 560, target: 9, fleeing: false, eat: 0, wobble: 3, kind: 1 },
    ];
    world.plots[5].eatLeft = 0.62;
    world.say('Day 6 — Summer. Pests are eating the ripe carrots!', 9);
    for (let i = 0; i < 8; i += 1) world.step(1 / 60, { x: 1, y: -0.3 });
    world.plots[5].eatLeft = 0.62;
    return SCREEN_PLAY;
  }
  // Game over: a finished run with its final score on screen.
  gardenInProgress(world);
  world.score = 742; world.coins = 18; world.day = 8; world.dayTime = 41; world.lives = 0;
  world.seeds = [0, 1, 0]; world.harvested = [14, 11, 5]; world.over = true;
  return SCREEN_OVER;
}
