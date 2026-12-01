// Bloomkeeper input: WASD/arrows to walk, SPACE/E to work a bed, 1-3 to
// pick a seed, B to buy, P pause, R restart — plus mouse clicks that walk
// the keeper to a bed or pest, select seeds and press the buy buttons.

import { CROPS, VIEW } from './config.js';

export class Input {
  constructor(canvas, hooks) {
    this.keys = new Set();
    this.hooks = hooks;
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(key);
      this.hooks.onKey(key);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointerdown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * VIEW.width;
      const y = ((e.clientY - rect.top) / rect.height) * VIEW.height;
      this.hooks.onClick(x, y);
    });
  }

  moveVector() {
    let x = 0; let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    return { x, y };
  }
}

// Which inventory control a click at (x, y) hits: a seed row, its buy
// button, or nothing. Coordinates mirror render.js drawInventory.
export function inventoryHit(x, y) {
  for (let i = 0; i < CROPS.length; i += 1) {
    const rowY = 168 + i * 62;
    if (x >= 196 && x <= 254 && y >= rowY + 30 && y <= rowY + 49) return { kind: 'buy', crop: i };
    if (x >= 24 && x <= 266 && y >= rowY && y <= rowY + 54) return { kind: 'select', crop: i };
  }
  return null;
}
