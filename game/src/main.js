// Bloomkeeper v2 — boot, game loop and the play-test surface.
// One clear job: run the world, paint it, and route sound events.

import { createWorld, updateWorld } from './world.js';
import { drawGame } from './render.js';
import { createInput } from './input.js';
import { createSoundBank } from './audio.js';
import { stageShotScene } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '7', 10);
const baseSeed = Number.isFinite(seedParam) ? seedParam : 7;
const testMode = params.get('test') === '1';
const shotName = params.get('shot');
const TIME_SCALE = testMode ? 3 : 1;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const game = {
  world: createWorld(baseSeed),
  screen: 'title',
  paused: false,
  sound: createSoundBank(),
  startRun() {
    game.world = createWorld(testMode ? baseSeed : (Date.now() % 100000) + 1);
    game.screen = 'play';
    game.paused = false;
    game.sound.play('click');
  },
  restartRun() {
    game.startRun();
  },
  togglePause() {
    if (game.screen === 'play') game.paused = !game.paused;
  },
};

const input = createInput(canvas, game);

let animTime = 0;
let shotMode = false;
if (shotName) {
  game.screen = stageShotScene(game.world, shotName);
  shotMode = true;
  animTime = 2.6;
}

function drainSoundEvents() {
  for (const eventName of game.world.events) game.sound.play(eventName);
  game.world.events.length = 0;
}

let lastNow = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
  lastNow = now;
  if (!shotMode) {
    animTime += dt;
    if (game.screen === 'play' && !game.paused) {
      const move = input.moveVector();
      updateWorld(game.world, dt * TIME_SCALE, move.x, move.y);
      drainSoundEvents();
      if (game.world.over) game.screen = 'over';
    }
  }
  drawGame(ctx, game.world, { screen: game.screen, paused: game.paused, animTime });
  if (shotMode) window.__shotReady = true;
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);

// Read-only surface the headless play-test drives and inspects.
window.__game = {
  get screen() { return game.screen; },
  get score() { return game.world.score; },
  get coins() { return game.world.coins; },
  get lives() { return game.world.lives; },
  get world() { return game.world; },
  plots() { return game.world.plots; },
  pests() { return game.world.pests; },
  keeper() { return game.world.keeper; },
  harvested() { return game.world.harvested; },
};
