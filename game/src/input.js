// Bloomkeeper v2 — keyboard and mouse input.
// One clear job: turn keys and clicks into keeper actions on the world.

import {
  BED_COUNT, START_BUTTON, RESTART_BUTTON, seedCardRect, seedBuyRect,
  pointInRect, bedCentre, BED_W, BED_H,
} from './config.js';
import {
  walkToBed, walkToPoint, walkToPest, interactBed, nearestBedInReach,
  buySeed, setMessage,
} from './world.js';

const MOVE_KEYS = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export function createInput(canvas, game) {
  const pressed = new Set();

  function moveVector() {
    let x = 0;
    let y = 0;
    for (const code of pressed) {
      const v = MOVE_KEYS[code];
      if (v) { x += v[0]; y += v[1]; }
    }
    return { x, y };
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  function bedAtPoint(x, y) {
    for (let i = 0; i < BED_COUNT; i += 1) {
      const c = bedCentre(i);
      if (Math.abs(x - c.x) <= BED_W / 2 && Math.abs(y - c.y) <= BED_H / 2) return i;
    }
    return -1;
  }

  function pestAtPoint(x, y) {
    let best = null;
    let bestDist = 34;
    for (const pest of game.world.pests) {
      if (pest.fleeing) continue;
      const d = Math.hypot(x - pest.x, y - pest.y);
      if (d < bestDist) { bestDist = d; best = pest; }
    }
    return best;
  }

  function onPlayClick(x, y) {
    const world = game.world;
    for (let i = 0; i < 3; i += 1) {
      if (pointInRect(x, y, seedBuyRect(i))) {
        world.selected = i;
        buySeed(world);
        return;
      }
      if (pointInRect(x, y, seedCardRect(i))) {
        world.selected = i;
        game.sound.play('click');
        setMessage(world, `${['Radish', 'Carrot', 'Pumpkin'][i]} seed selected.`);
        return;
      }
    }
    const pest = pestAtPoint(x, y);
    if (pest) {
      walkToPest(world, pest);
      return;
    }
    const bed = bedAtPoint(x, y);
    if (bed >= 0) {
      walkToBed(world, bed);
      return;
    }
    if (x > 288) walkToPoint(world, x, y);
  }

  function onPointerDown(event) {
    game.sound.unlock();
    const { x, y } = canvasPoint(event);
    if (game.screen === 'title') {
      game.startRun();
      return;
    }
    if (game.screen === 'over') {
      if (pointInRect(x, y, RESTART_BUTTON)) game.restartRun();
      return;
    }
    if (!game.paused) onPlayClick(x, y);
  }

  function onKeyDown(event) {
    game.sound.unlock();
    if (MOVE_KEYS[event.code] || event.code === 'Space') event.preventDefault();
    if (event.repeat) return;
    pressed.add(event.code);
    if (game.screen === 'title') {
      if (event.code === 'Space' || event.code === 'Enter') game.startRun();
      return;
    }
    if (game.screen === 'over') {
      if (event.code === 'KeyR' || event.code === 'Space' || event.code === 'Enter') game.restartRun();
      return;
    }
    const world = game.world;
    if (event.code === 'KeyP') {
      game.togglePause();
      return;
    }
    if (game.paused) return;
    if (event.code === 'Space') {
      const bed = nearestBedInReach(world);
      if (bed >= 0) interactBed(world, bed);
      else setMessage(world, 'Walk closer to a bed, then press SPACE to tend it.');
    } else if (event.code === 'Digit1') {
      world.selected = 0;
    } else if (event.code === 'Digit2') {
      world.selected = 1;
    } else if (event.code === 'Digit3') {
      world.selected = 2;
    } else if (event.code === 'KeyB') {
      buySeed(world);
    }
  }

  function onKeyUp(event) {
    pressed.delete(event.code);
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  return { moveVector };
}
