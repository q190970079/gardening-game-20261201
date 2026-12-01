// Bloomkeeper entry point: wires input, world, rendering and sound into a
// fixed-step loop. ?shot=title|play|intense|over stages a screenshot scene;
// ?test=1 speeds time up for automated play-testing.

import { Sfx } from './audio.js';
import { STEP, VIEW } from './config.js';
import { Input, inventoryHit } from './input.js';
import { SCREEN_OVER, SCREEN_PAUSE, SCREEN_PLAY, SCREEN_TITLE, drawOver, drawPause, drawTitle, drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const world = new World(Number.isFinite(seed) ? seed : 7);
const sfx = new Sfx();
let screen = SCREEN_TITLE;
let timeScale = params.get('test') === '1' ? 8 : 1;

const shot = params.get('shot');
if (shot) screen = stageShot(shot, world);

function startRun() {
  world.reset();
  screen = SCREEN_PLAY;
}

function onKey(key) {
  sfx.wake();
  if (screen === SCREEN_TITLE) {
    if (key === ' ' || key === 'enter') startRun();
    return;
  }
  if (screen === SCREEN_OVER) {
    if (key === 'r' || key === ' ' || key === 'enter') startRun();
    return;
  }
  if (key === 'p') { screen = screen === SCREEN_PAUSE ? SCREEN_PLAY : SCREEN_PAUSE; return; }
  if (screen === SCREEN_PAUSE) return;
  if (key === 'r') { startRun(); return; }
  if (key === ' ' || key === 'e') world.interact();
  if (key === '1') world.selectCrop(0);
  if (key === '2') world.selectCrop(1);
  if (key === '3') world.selectCrop(2);
  if (key === 'b') world.buySeed();
}

function onClick(x, y) {
  sfx.wake();
  if (screen === SCREEN_TITLE) { startRun(); return; }
  if (screen === SCREEN_OVER) { startRun(); return; }
  if (screen === SCREEN_PAUSE) { screen = SCREEN_PLAY; return; }
  const hit = inventoryHit(x, y);
  if (hit) {
    if (hit.kind === 'buy') { world.selectCrop(hit.crop); world.buySeed(hit.crop); }
    else world.selectCrop(hit.crop);
    return;
  }
  for (const pest of world.pests) {
    if (!pest.fleeing && Math.hypot(pest.x - x, pest.y - y) < 44) { world.walkToPest(pest); return; }
  }
  const index = world.plotAt(x, y);
  if (index >= 0) world.walkToPlot(index);
}

const input = new Input(canvas, { onKey, onClick });

let last = performance.now();
let acc = 0;
let clock = 0;
let frames = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  clock += dt;
  if (screen === SCREEN_PLAY) {
    acc += dt * timeScale;
    let guard = 0;
    while (acc >= STEP && guard < 600) {
      world.step(STEP, input.moveVector());
      acc -= STEP; guard += 1;
      if (world.over) { screen = SCREEN_OVER; break; }
    }
    for (const event of world.events.splice(0)) sfx.play(event);
  }
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, clock);
  else if (screen === SCREEN_OVER) drawOver(ctx, world, clock);
  else if (screen === SCREEN_PAUSE) drawPause(ctx, world, clock);
  else drawWorld(ctx, world, clock);
  frames += 1;
  if (shot && frames >= 4) window.__shotReady = true;
  const status = document.getElementById('status');
  if (status && frames % 30 === 0) {
    status.textContent = screen === SCREEN_PLAY
      ? `Bloomkeeper: score ${world.score}, ${world.lives} lives, day ${world.day}. ${world.message}`
      : `Bloomkeeper: ${screen}. Score ${world.score}.`;
  }
}
requestAnimationFrame(frame);

// Hooks for automated play-testing: read the state, drive real inputs.
window.__game = {
  world,
  get screen() { return screen; },
  get score() { return world.score; },
  get lives() { return world.lives; },
  get coins() { return world.coins; },
  get day() { return world.day; },
  plots: () => world.plots.map((p) => ({ state: p.state, crop: p.crop, growth: +p.growth.toFixed(2), water: +p.water.toFixed(2) })),
  pests: () => world.pests.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), fleeing: p.fleeing, target: p.target })),
  keeper: () => ({ x: Math.round(world.keeper.x), y: Math.round(world.keeper.y) }),
  harvested: () => [...world.harvested],
  setTimeScale: (n) => { timeScale = n; },
};
