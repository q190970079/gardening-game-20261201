// Bloomkeeper rendering: every pixel is drawn in code — garden, keeper with
// watering can, crops at each stage, pests, HUD, calendar and inventory.

import { CROPS, DAY_SECONDS, SEASONS, VIEW, WEEKDAYS, plotRect, seasonOf } from './config.js';
import { PLOT_EMPTY, PLOT_GROWING, PLOT_RIPE, PLOT_WILTED, growthStage } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_PAUSE = 'pause';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function heart(ctx, x, y, s, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s, y - s * 0.4, x - s * 0.35, y - s * 1.05, x, y - s * 0.45);
  ctx.bezierCurveTo(x + s * 0.35, y - s * 1.05, x + s, y - s * 0.4, x, y + s * 0.35);
  ctx.closePath();
  ctx.fillStyle = filled ? '#e5484d' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#a81f28' : 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2; ctx.stroke();
}

function coin(ctx, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29);
  ctx.fillStyle = '#f7c948'; ctx.fill();
  ctx.strokeStyle = '#b9821c'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, '$', x, y + 1, r * 1.15, '#8a5a00');
}

function drawBackdrop(ctx, world) {
  const season = seasonOf(world.day);
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, season.sky[0]); sky.addColorStop(0.35, season.sky[1]); sky.addColorStop(0.36, season.grass); sky.addColorStop(1, '#4f9e3d');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Sun travelling across the day, low over the fence line.
  const sunT = Math.min(1, world.dayTime / DAY_SECONDS);
  const sunX = 340 + sunT * 880; const sunY = 116 - Math.sin(sunT * Math.PI) * 10;
  ctx.beginPath(); ctx.arc(sunX, sunY, 15, 0, 6.29); ctx.fillStyle = '#ffe27a'; ctx.fill();
  ctx.strokeStyle = '#f0b429'; ctx.lineWidth = 2.5; ctx.stroke();
  // Fence along the top of the beds.
  ctx.fillStyle = '#a4713b';
  for (let x = 292; x < VIEW.width - 10; x += 46) { rr(ctx, x, 104, 12, 30, 3); ctx.fill(); }
  ctx.fillRect(290, 112, VIEW.width - 300, 7);
  // Flower dots in the grass, fixed by position so frames are stable.
  const flowers = ['#ff8fab', '#ffd166', '#ffffff', '#c77dff', '#ff6b6b'];
  for (let i = 0; i < 46; i += 1) {
    const fx = 300 + ((i * 173) % 950); const fy = 640 + ((i * 61) % 62);
    ctx.beginPath(); ctx.arc(fx, fy, 3.4, 0, 6.29); ctx.fillStyle = flowers[i % flowers.length]; ctx.fill();
  }
  if (season.name === 'Winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 30; i += 1) { ctx.beginPath(); ctx.arc((i * 211) % 1280, 130 + ((i * 97) % 560), 2.6, 0, 6.29); ctx.fill(); }
  }
}

function drawCrop(ctx, plot, cx, cy, t) {
  const stage = growthStage(plot);
  const crop = CROPS[plot.crop];
  const sway = Math.sin(t * 2 + plot.wobble) * 2;
  if (stage === PLOT_WILTED) {
    ctx.strokeStyle = '#8a7a5a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx, cy + 16); ctx.quadraticCurveTo(cx + 12, cy - 4, cx + 22, cy + 8); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 24, cy + 8, 8, 0, 6.29); ctx.fillStyle = '#a08c62'; ctx.fill();
    return;
  }
  if (stage === 'seed') {
    ctx.fillStyle = crop.leaf;
    ctx.beginPath(); ctx.ellipse(cx - 6 + sway * 0.3, cy + 4, 8, 4.5, -0.5, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 6 + sway * 0.3, cy + 4, 8, 4.5, 0.5, 0, 6.29); ctx.fill();
    return;
  }
  const grow = stage === 'sprout' ? 0.55 : stage === 'growing' ? 0.85 : 1;
  const h = 34 * grow;
  ctx.strokeStyle = crop.leaf; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx, cy + 16); ctx.quadraticCurveTo(cx + sway, cy + 16 - h * 0.6, cx + sway * 1.4, cy + 16 - h); ctx.stroke();
  ctx.fillStyle = crop.leaf;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 13 * grow + sway, cy + 6 - h * 0.55, 13 * grow, 6 * grow, side * 0.55, 0, 6.29);
    ctx.fill();
  }
  if (stage === 'growing' || stage === PLOT_RIPE) {
    const r = (stage === PLOT_RIPE ? 17 : 10) * (crop.id === 'pumpkin' ? 1.35 : 1);
    const bx = cx + sway * 1.4; const by = cy + 14 - h - r * 0.4;
    ctx.beginPath(); ctx.arc(bx, by, r, 0, 6.29); ctx.fillStyle = crop.body; ctx.fill();
    ctx.strokeStyle = crop.accent; ctx.lineWidth = 2.5; ctx.stroke();
    if (crop.id === 'pumpkin') {
      ctx.strokeStyle = 'rgba(140,60,0,0.55)'; ctx.lineWidth = 2;
      for (const off of [-0.55, 0, 0.55]) { ctx.beginPath(); ctx.ellipse(bx, by, r * Math.abs(off) + 2, r * 0.96, 0, 0, 6.29); ctx.stroke(); }
    }
    if (crop.id === 'carrot' && stage === PLOT_RIPE) {
      ctx.fillStyle = crop.body;
      ctx.beginPath(); ctx.moveTo(bx - 8, by - 4); ctx.lineTo(bx + 8, by - 4); ctx.lineTo(bx, by + 22); ctx.closePath(); ctx.fill();
    }
    if (crop.id === 'radish' && stage === PLOT_RIPE) {
      ctx.fillStyle = '#fff5f5';
      ctx.beginPath(); ctx.moveTo(bx - 4, by + r * 0.7); ctx.lineTo(bx + 4, by + r * 0.7); ctx.lineTo(bx, by + r + 9); ctx.closePath(); ctx.fill();
    }
  }
}

function drawPlot(ctx, world, plot, t) {
  const r = plotRect(plot.index);
  const cx = r.x + r.w / 2; const cy = r.y + r.h / 2;
  const wet = plot.water > 0.22;
  rr(ctx, r.x, r.y, r.w, r.h, 14);
  ctx.fillStyle = plot.state === PLOT_EMPTY ? '#8a5a2b' : wet ? '#6f4423' : '#9c6b38';
  ctx.fill();
  ctx.strokeStyle = '#5d3a1a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) { ctx.beginPath(); ctx.moveTo(r.x + 14, r.y + i * 38); ctx.lineTo(r.x + r.w - 14, r.y + i * 38); ctx.stroke(); }
  if (plot.state === PLOT_EMPTY) {
    text(ctx, 'empty bed', cx, cy - 8, 17, 'rgba(255,244,220,0.85)');
    text(ctx, 'SPACE to plant', cx, cy + 14, 14, 'rgba(255,244,220,0.6)', 'center', 'normal');
    return;
  }
  // Three crop clumps per bed so stages read at a glance.
  for (const off of [-52, 0, 52]) drawCrop(ctx, plot, cx + off, cy + 16, t);
  const crop = CROPS[plot.crop];
  text(ctx, crop.name, cx, r.y + 18, 16, '#fff7e0');
  if (plot.state === PLOT_RIPE) {
    const pulse = 1 + Math.sin(t * 6) * 0.12;
    ctx.beginPath(); ctx.arc(r.x + r.w - 20, r.y + 20, 13 * pulse, 0, 6.29);
    ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.strokeStyle = '#a86a00'; ctx.lineWidth = 2.5; ctx.stroke();
    text(ctx, '!', r.x + r.w - 20, r.y + 21, 19, '#7a4d00');
    text(ctx, 'RIPE — harvest!', cx, r.y + r.h - 14, 15, '#ffe27a');
    rr(ctx, r.x + 14, r.y + r.h - 30, r.w - 28, 7, 3); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    rr(ctx, r.x + 14, r.y + r.h - 30, (r.w - 28) * Math.max(0, plot.ripeLeft / crop.ripeSeconds), 7, 3); ctx.fillStyle = '#ffb703'; ctx.fill();
  } else if (plot.state === PLOT_GROWING) {
    rr(ctx, r.x + 14, r.y + r.h - 30, r.w - 28, 7, 3); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
    rr(ctx, r.x + 14, r.y + r.h - 30, (r.w - 28) * Math.min(1, plot.growth), 7, 3); ctx.fillStyle = '#7ee787'; ctx.fill();
    text(ctx, wet ? 'growing' : 'THIRSTY — water me', cx, r.y + r.h - 13, 14, wet ? '#d8ffd8' : '#ffd166');
  } else if (plot.state === PLOT_WILTED) {
    text(ctx, 'WILTED — clear it', cx, r.y + r.h - 14, 15, '#e8dcc3');
  }
  if (plot.eatLeft > 0) {
    rr(ctx, r.x + 14, r.y + 30, r.w - 28, 8, 3); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
    rr(ctx, r.x + 14, r.y + 30, (r.w - 28) * Math.min(1, plot.eatLeft), 8, 3); ctx.fillStyle = '#e5484d'; ctx.fill();
    text(ctx, 'PEST EATING!', cx, r.y + 48, 14, '#ffb3b8');
  }
}

function drawKeeper(ctx, world, t) {
  const k = world.keeper;
  const bob = k.moving ? Math.abs(Math.sin(t * 11)) * 3 : Math.sin(t * 2) * 1;
  const x = k.x; const y = k.y - bob;
  ctx.beginPath(); ctx.ellipse(x, k.y + 24, 20, 6, 0, 0, 6.29); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
  // Boots and legs.
  ctx.fillStyle = '#4a3728';
  ctx.fillRect(x - 11, y + 8, 8, 15); ctx.fillRect(x + 3, y + 8, 8, 15);
  // Overalls and shirt.
  rr(ctx, x - 14, y - 18, 28, 30, 7); ctx.fillStyle = '#2f6fb2'; ctx.fill();
  rr(ctx, x - 14, y - 18, 28, 11, 5); ctx.fillStyle = '#f4a259'; ctx.fill();
  // Head and straw hat.
  ctx.beginPath(); ctx.arc(x, y - 28, 11, 0, 6.29); ctx.fillStyle = '#f2c79b'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(x, y - 35, 21, 6, 0, 0, 6.29); ctx.fillStyle = '#e9c46a'; ctx.fill();
  ctx.beginPath(); ctx.arc(x, y - 38, 10, Math.PI, 6.29); ctx.fillStyle = '#e9c46a'; ctx.fill();
  ctx.fillStyle = '#264653';
  ctx.beginPath(); ctx.arc(x + k.face * 4, y - 28, 1.8, 0, 6.29); ctx.fill();
  // Arm holding the watering can out in front — always visible in hand.
  const canX = x + k.face * 24; const canY = y - 2 + (k.watering > 0 ? -6 : 0);
  ctx.strokeStyle = '#f2c79b'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x + k.face * 10, y - 10); ctx.lineTo(canX, canY - 4); ctx.stroke();
  ctx.save();
  ctx.translate(canX, canY);
  if (k.watering > 0) ctx.rotate(k.face * 0.5);
  rr(ctx, -11, -9, 22, 18, 4); ctx.fillStyle = '#3aa0e8'; ctx.fill();
  ctx.strokeStyle = '#1d6fb8'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(k.face * 11, -4); ctx.lineTo(k.face * 24, -10); ctx.lineTo(k.face * 24, -2); ctx.lineTo(k.face * 11, 3); ctx.closePath();
  ctx.fillStyle = '#2b84c4'; ctx.fill();
  ctx.beginPath(); ctx.arc(-k.face * 12, -2, 6, Math.PI * 0.5, Math.PI * 1.6); ctx.strokeStyle = '#1d6fb8'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  if (k.watering > 0) {
    ctx.fillStyle = '#7cc7ff';
    for (let i = 0; i < 5; i += 1) { ctx.beginPath(); ctx.arc(canX + k.face * (26 + i * 4), canY + 4 + i * 7, 2.6, 0, 6.29); ctx.fill(); }
  }
}

function drawPest(ctx, pest, t) {
  const colors = ['#5a3ea8', '#8a3324', '#3e6b35'];
  const c = colors[pest.kind % colors.length];
  ctx.beginPath(); ctx.ellipse(pest.x, pest.y + 12, 15, 5, 0, 0, 6.29); ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
  ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 2.5;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i += 1) {
    const legSwing = Math.sin(pest.wobble + i * 2) * 3;
    ctx.beginPath(); ctx.moveTo(pest.x + s * 10, pest.y + 2 + i * 4); ctx.lineTo(pest.x + s * 19, pest.y + 8 + i * 4 + legSwing); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(pest.x, pest.y, 15, 12, 0, 0, 6.29); ctx.fillStyle = c; ctx.fill();
  ctx.strokeStyle = '#241a10'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(pest.x, pest.y - 11, 8, 0, 6.29); ctx.fillStyle = c; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#241a10'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(pest.x - 4, pest.y - 17); ctx.quadraticCurveTo(pest.x - 11, pest.y - 26, pest.x - 15, pest.y - 24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(pest.x + 4, pest.y - 17); ctx.quadraticCurveTo(pest.x + 11, pest.y - 26, pest.x + 15, pest.y - 24); ctx.stroke();
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath(); ctx.arc(pest.x - 3.5, pest.y - 12, 2.2, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(pest.x + 3.5, pest.y - 12, 2.2, 0, 6.29); ctx.fill();
  if (pest.eat > 0) text(ctx, 'munch!', pest.x, pest.y - 34, 13, '#ffe1e1');
}

function drawCalendar(ctx, world, x, y) {
  const season = seasonOf(world.day);
  text(ctx, `Day ${world.day} · ${season.name}`, x + 118, y + 12, 20, '#ffffff');
  const today = (world.day - 1) % 7;
  WEEKDAYS.forEach((d, i) => {
    const bx = x + i * 34;
    rr(ctx, bx, y + 26, 30, 30, 5);
    ctx.fillStyle = i === today ? '#ffd23f' : 'rgba(255,255,255,0.18)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, d[0], bx + 15, y + 36, 13, i === today ? '#5a3d00' : '#ffffff');
    text(ctx, String(world.day - today + i), bx + 15, y + 49, 11, i === today ? '#5a3d00' : 'rgba(255,255,255,0.75)', 'center', 'normal');
  });
  SEASONS.forEach((s, i) => {
    const bx = x + i * 60;
    ctx.beginPath(); ctx.arc(bx + 8, y + 70, 6, 0, 6.29);
    ctx.fillStyle = s === season ? '#ffd23f' : 'rgba(255,255,255,0.3)'; ctx.fill();
    text(ctx, s.name.slice(0, 3), bx + 30, y + 71, 12, s === season ? '#ffd23f' : 'rgba(255,255,255,0.65)', 'left', 'normal');
  });
}

function drawHud(ctx, world) {
  rr(ctx, 8, 8, VIEW.width - 16, 88, 14);
  ctx.fillStyle = 'rgba(18,52,28,0.88)'; ctx.fill();
  ctx.strokeStyle = '#2f7a3e'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, 'LIVES', 62, 26, 14, '#b8e6c3');
  for (let i = 0; i < 3; i += 1) heart(ctx, 34 + i * 34, 58, 15, i < world.lives);
  text(ctx, 'SCORE', VIEW.width / 2, 26, 16, '#b8e6c3');
  text(ctx, String(world.score), VIEW.width / 2, 58, 40, '#ffffff');
  coin(ctx, VIEW.width / 2 - 130, 58, 13);
  text(ctx, String(world.coins), VIEW.width / 2 - 102, 59, 26, '#ffd23f', 'left');
  const sel = CROPS[world.selected];
  rr(ctx, VIEW.width / 2 + 76, 40, 168, 36, 9); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  text(ctx, `Seed: ${sel.name}`, VIEW.width / 2 + 160, 59, 18, '#ffffff');
  drawCalendar(ctx, world, VIEW.width - 262, 12);
  // Day progress bar, tucked along the HUD's bottom edge.
  rr(ctx, 290, 86, VIEW.width - 306, 7, 3); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  rr(ctx, 290, 86, (VIEW.width - 306) * Math.min(1, world.dayTime / DAY_SECONDS), 7, 3); ctx.fillStyle = '#ffd23f'; ctx.fill();
}

function drawCropIcon(ctx, crop, x, y, s = 1) {
  ctx.beginPath(); ctx.arc(x, y, 11 * s, 0, 6.29); ctx.fillStyle = crop.body; ctx.fill();
  ctx.strokeStyle = crop.accent; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = crop.leaf;
  ctx.beginPath(); ctx.ellipse(x - 5 * s, y - 12 * s, 7 * s, 3.6 * s, -0.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 5 * s, y - 12 * s, 7 * s, 3.6 * s, 0.5, 0, 6.29); ctx.fill();
}

function drawInventory(ctx, world) {
  rr(ctx, 12, 108, 266, 356, 14);
  ctx.fillStyle = 'rgba(255,250,235,0.96)'; ctx.fill();
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, 'SEED POUCH', 145, 130, 20, '#5d3a1a');
  text(ctx, 'click or 1-3 to select · B buys', 145, 150, 12.5, '#8a6a45', 'center', 'normal');
  CROPS.forEach((crop, i) => {
    const y = 168 + i * 62;
    rr(ctx, 24, y, 242, 54, 10);
    ctx.fillStyle = i === world.selected ? '#ffe9a8' : '#f3e8cf'; ctx.fill();
    ctx.strokeStyle = i === world.selected ? '#d99a16' : '#c9ae7e'; ctx.lineWidth = i === world.selected ? 3 : 2; ctx.stroke();
    drawCropIcon(ctx, crop, 52, y + 29);
    text(ctx, crop.name, 76, y + 19, 18, '#4a2f12', 'left');
    text(ctx, `seeds: ${world.seeds[i]}`, 76, y + 39, 14, '#7a5a30', 'left', 'normal');
    text(ctx, `${crop.score} pts`, 196, y + 19, 14, '#1d7a2e', 'left');
    rr(ctx, 196, y + 30, 58, 19, 6); ctx.fillStyle = world.coins >= crop.seedCost ? '#2f9e44' : '#b9b0a0'; ctx.fill();
    text(ctx, `buy ${crop.seedCost}`, 225, y + 40, 12.5, '#ffffff');
  });
  text(ctx, 'HARVEST BASKET', 145, 372, 19, '#5d3a1a');
  CROPS.forEach((crop, i) => {
    const y = 390 + i * 22;
    drawCropIcon(ctx, crop, 44, y, 0.72);
    text(ctx, crop.name, 64, y + 1, 15, '#4a2f12', 'left');
    text(ctx, `x ${world.harvested[i]}`, 238, y + 1, 16, '#1d7a2e', 'right');
  });
  const total = world.harvested.reduce((a, b) => a + b, 0);
  text(ctx, `Harvested in all: ${total}`, 145, 452, 14.5, '#7a5a30', 'center', 'normal');
  // Controls card under the inventory.
  rr(ctx, 12, 476, 266, 132, 14);
  ctx.fillStyle = 'rgba(18,52,28,0.9)'; ctx.fill(); ctx.strokeStyle = '#2f7a3e'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, 'HOW TO PLAY', 145, 496, 16, '#b8e6c3');
  const lines = ['WASD / arrows — walk', 'SPACE — plant · water · harvest', 'Walk into a pest to shoo it', 'Click a bed or pest to go there', 'Harvest ripe crops before they wilt!'];
  lines.forEach((line, i) => text(ctx, line, 145, 518 + i * 18, 13.5, '#ffffff', 'center', 'normal'));
}

function drawMessage(ctx, world) {
  if (world.messageTime <= 0 || !world.message) return;
  rr(ctx, 296, 618, VIEW.width - 312, 40, 10);
  ctx.fillStyle = 'rgba(18,52,28,0.9)'; ctx.fill();
  text(ctx, world.message, VIEW.width / 2 + 140, 639, 19, '#fff7d6');
}

export function drawWorld(ctx, world, t) {
  drawBackdrop(ctx, world);
  for (const plot of world.plots) drawPlot(ctx, world, plot, t);
  for (const pest of world.pests) drawPest(ctx, pest, t);
  drawKeeper(ctx, world, t);
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fillStyle = p.color; ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.min(1, f.life);
    text(ctx, f.text, f.x, f.y, 20, f.color);
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, world);
  drawInventory(ctx, world);
  drawMessage(ctx, world);
}

export function drawTitle(ctx, world, t) {
  drawWorld(ctx, world, t);
  ctx.fillStyle = 'rgba(10,38,18,0.62)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  rr(ctx, 290, 92, 700, 470, 22);
  ctx.fillStyle = 'rgba(255,250,235,0.98)'; ctx.fill();
  ctx.strokeStyle = '#2f7a3e'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'BLOOMKEEPER', 640, 158, 62, '#1d7a2e');
  text(ctx, 'Tend the beds. Water the crops. Chase the pests.', 640, 202, 21, '#5d3a1a', 'center', 'normal');
  CROPS.forEach((crop, i) => {
    const x = 470 + i * 170;
    drawCropIcon(ctx, crop, x, 252, 1.5);
    text(ctx, crop.name, x, 288, 18, '#4a2f12');
    text(ctx, `${crop.score} pts · seed ${crop.seedCost}`, x, 310, 13.5, '#7a5a30', 'center', 'normal');
  });
  const lines = [
    'Plant seeds, water them as they grow, and harvest ripe crops for coins.',
    'Pests march in every day to eat your beds — walk into them to shoo them off.',
    'A ripe crop eaten or left to wilt costs one of your 3 hearts.',
    'Survive the seasons: Spring, Summer, Autumn, Winter — each day is harder.',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 352 + i * 26, 17.5, '#33402a', 'center', 'normal'));
  const pulse = 1 + Math.sin(t * 3.2) * 0.03;
  ctx.save(); ctx.translate(640, 492); ctx.scale(pulse, pulse);
  rr(ctx, -190, -26, 380, 52, 12); ctx.fillStyle = '#2f9e44'; ctx.fill();
  text(ctx, 'Press SPACE or Click to Start', 0, 1, 22, '#ffffff');
  ctx.restore();
  text(ctx, 'WASD / arrows walk · SPACE plant-water-harvest · 1-3 seeds · B buy · P pause', 640, 540, 14.5, '#7a5a30', 'center', 'normal');
}

export function drawOver(ctx, world, t) {
  drawWorld(ctx, world, t);
  ctx.fillStyle = 'rgba(30,10,8,0.66)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  rr(ctx, 340, 110, 600, 470, 22);
  ctx.fillStyle = 'rgba(255,250,235,0.98)'; ctx.fill();
  ctx.strokeStyle = '#a81f28'; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, 'GAME OVER', 640, 168, 54, '#a81f28');
  text(ctx, 'The pests and the wilting won this season.', 640, 206, 18, '#5d3a1a', 'center', 'normal');
  text(ctx, 'FINAL SCORE', 640, 248, 20, '#7a5a30');
  text(ctx, String(world.score), 640, 300, 76, '#1d7a2e');
  text(ctx, `Reached Day ${world.day} · ${seasonOf(world.day).name}`, 640, 352, 22, '#4a2f12');
  CROPS.forEach((crop, i) => {
    const x = 490 + i * 150;
    drawCropIcon(ctx, crop, x, 398, 1.2);
    text(ctx, `${crop.name} x ${world.harvested[i]}`, x, 428, 15.5, '#4a2f12');
  });
  const total = world.harvested.reduce((a, b) => a + b, 0);
  text(ctx, `Harvested ${total} crops · ${world.coins} coins left`, 640, 462, 17, '#7a5a30', 'center', 'normal');
  rr(ctx, 450, 492, 380, 52, 12); ctx.fillStyle = '#2f9e44'; ctx.fill();
  text(ctx, 'Press R or Click to Play Again', 640, 519, 21, '#ffffff');
}

export function drawPause(ctx, world, t) {
  drawWorld(ctx, world, t);
  ctx.fillStyle = 'rgba(10,38,18,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'PAUSED', 640, 330, 56, '#ffffff');
  text(ctx, 'Press P to keep gardening', 640, 378, 21, '#d8ffd8', 'center', 'normal');
}
