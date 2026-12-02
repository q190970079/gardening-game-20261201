// Bloomkeeper v2 — all drawing: garden beds, crops, keeper, pests, HUD.
// One clear job: paint the world the simulation describes, procedurally.

import {
  VIEW_W, VIEW_H, BED_COUNT, BED_W, BED_H, CROP_TYPES, WEEKDAYS,
  START_BUTTON, RESTART_BUTTON, seedCardRect, seedBuyRect, bedCentre,
  seasonOfDay, weekStartOfDay, soilSpeckles, PALETTE, DAY_SECONDS,
} from './config.js';
import { stageOf } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function mixColor(hexA, hexB, t) {
  const a = [1, 3, 5].map((i) => parseInt(hexA.slice(i, i + 2), 16));
  const b = [1, 3, 5].map((i) => parseInt(hexB.slice(i, i + 2), 16));
  const m = a.map((v, i) => Math.round(v + (b[i] - v) * t));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", Arial, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function heartShape(ctx, x, y, size, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.35);
  ctx.bezierCurveTo(x - size, y - size * 0.35, x - size * 0.45, y - size, x, y - size * 0.35);
  ctx.bezierCurveTo(x + size * 0.45, y - size, x + size, y - size * 0.35, x, y + size * 0.35);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = PALETTE.heart;
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x - size * 0.3, y - size * 0.35, size * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

// Deterministic pseudo-random in [0,1) from an integer, for scenery detail.
function hash01(n) {
  let s = (n * 2654435761) >>> 0;
  s = (s ^ (s >> 13)) >>> 0;
  s = Math.imul(s, 1274126177) >>> 0;
  return ((s ^ (s >> 16)) >>> 0) / 4294967296;
}

function drawScenery(ctx, world) {
  // Grass base with mowing stripes and blade texture.
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 8; i += 1) {
    if (i % 2 === 0) ctx.fillRect(i * 160, 96, 160, VIEW_H - 96);
  }
  ctx.strokeStyle = PALETTE.grassDark;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 130; i += 1) {
    const x = hash01(i * 3 + 1) * VIEW_W;
    const y = 640 + hash01(i * 3 + 2) * 72;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (hash01(i * 3 + 3) - 0.5) * 5, y - 6 - hash01(i + 9) * 5);
    ctx.stroke();
  }
  // Flower dots along the bottom grass and beside the panel.
  const flowerColors = ['#ffd166', '#ef5d7a', '#ffffff', '#c39bff', '#ff9f68'];
  for (let i = 0; i < 46; i += 1) {
    const x = 16 + hash01(i * 7 + 4) * (VIEW_W - 32);
    const y = 668 + hash01(i * 7 + 5) * 42;
    ctx.fillStyle = flowerColors[i % flowerColors.length];
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7cc';
    ctx.beginPath();
    ctx.arc(x, y, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Wooden fence behind the beds.
  ctx.fillStyle = PALETTE.woodDark;
  ctx.fillRect(288, 106, 988, 7);
  for (let x = 296; x < 1272; x += 42) {
    ctx.fillStyle = PALETTE.woodLight;
    roundRect(ctx, x, 98, 13, 24, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.woodDark;
    ctx.beginPath();
    ctx.arc(x + 6.5, 108, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner trees are drawn over the beds in drawGame, canopies overhanging.
  // Gentle day tint: warm light grows toward evening.
  const progress = Math.min(1, world.dayTime / DAY_SECONDS);
  if (progress > 0.55) {
    ctx.fillStyle = `rgba(255,150,60,${((progress - 0.55) * 0.22).toFixed(3)})`;
    ctx.fillRect(0, 96, VIEW_W, VIEW_H - 96);
  }
}

function drawTree(ctx, x, y, scale) {
  ctx.fillStyle = '#7c5527';
  ctx.fillRect(x - 4 * scale, y - 26 * scale, 8 * scale, 28 * scale);
  const blobs = [[0, -44, 24], [-16, -34, 17], [16, -34, 17], [0, -58, 16]];
  for (const [dx, dy, r] of blobs) {
    ctx.fillStyle = PALETTE.leafDark;
    ctx.beginPath();
    ctx.arc(x + dx * scale, y + dy * scale, r * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.leaf;
    ctx.beginPath();
    ctx.arc(x + dx * scale - 3, y + dy * scale - 3, r * scale * 0.62, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.radish;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.arc(x + (hash01(i * 11 + x) - 0.5) * 34 * scale, y - (30 + hash01(i * 11 + 2) * 26) * scale, 3 * scale, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLeaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// One plant of a bed at (x, baseY): seed, sprout, bud, ripe or wilted.
function drawPlant(ctx, plot, x, baseY, animTime, plantIndex) {
  const stage = stageOf(plot);
  if (stage === 'empty') return;
  if (stage === 'seed') {
    ctx.fillStyle = '#5d3a1e';
    ctx.beginPath();
    ctx.ellipse(x, baseY + 4, 15, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f3e3b3';
    for (const dx of [-7, 0, 7]) {
      ctx.beginPath();
      ctx.arc(x + dx, baseY + 2, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    drawLeaf(ctx, x, baseY, 9, -0.9, PALETTE.leaf);
    drawLeaf(ctx, x, baseY, 9, -2.2, PALETTE.leaf);
    return;
  }
  if (stage === 'wilted') {
    ctx.strokeStyle = '#8a7a52';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, baseY + 4);
    ctx.quadraticCurveTo(x + 3, baseY - 12, x + 10, baseY - 16);
    ctx.stroke();
    drawLeaf(ctx, x + 10, baseY - 16, 15, 0.5, '#9a8a5f');
    drawLeaf(ctx, x + 2, baseY - 8, 12, 2.7, '#7d6f4a');
    return;
  }
  const crop = CROP_TYPES[plot.crop];
  const sway = Math.sin(animTime * 1.7 + plantIndex * 1.3 + x * 0.02) * 1.6;
  const growScale = stage === 'sprout' ? 0.55 + plot.growth * 0.5 : 1;
  const stemH = (stage === 'ripe' ? 30 : 24) * growScale;
  ctx.strokeStyle = PALETTE.leafDark;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(x, baseY + 4);
  ctx.quadraticCurveTo(x + sway, baseY - stemH * 0.6, x + sway, baseY - stemH);
  ctx.stroke();
  const topX = x + sway;
  const topY = baseY - stemH;
  drawLeaf(ctx, topX, topY + 8, 17 * growScale, -0.55, PALETTE.leaf);
  drawLeaf(ctx, topX, topY + 8, 17 * growScale, Math.PI + 0.55, PALETTE.leaf);
  drawLeaf(ctx, topX, topY + 2, 14 * growScale, -1.25, PALETTE.leafDark);
  drawLeaf(ctx, topX, topY + 2, 14 * growScale, Math.PI + 1.25, PALETTE.leafDark);
  if (stage === 'sprout') return;
  // Bud and ripe fruit differ per crop so the three read at a glance.
  const ripe = stage === 'ripe';
  const fruitR = ripe ? 19 : 10 + plot.growth * 5;
  if (crop.id === 'radish') {
    ctx.fillStyle = PALETTE.radish;
    ctx.beginPath();
    ctx.arc(x, baseY - 4, fruitR * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd3dd';
    ctx.beginPath();
    ctx.arc(x - fruitR * 0.25, baseY - 4 - fruitR * 0.25, fruitR * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 4 + fruitR * 0.7);
    ctx.lineTo(x + 2, baseY + 6);
    ctx.stroke();
  } else if (crop.id === 'carrot') {
    ctx.fillStyle = PALETTE.carrot;
    ctx.beginPath();
    ctx.moveTo(x - fruitR * 0.62, baseY - 10);
    ctx.lineTo(x + fruitR * 0.62, baseY - 10);
    ctx.lineTo(x + 1.5, baseY + (ripe ? 9 : 2));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#c96a12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - fruitR * 0.4, baseY - 4);
    ctx.lineTo(x + fruitR * 0.4, baseY - 4);
    ctx.moveTo(x - fruitR * 0.28, baseY + 1);
    ctx.lineTo(x + fruitR * 0.28, baseY + 1);
    ctx.stroke();
    drawLeaf(ctx, topX, topY, 16 * growScale, -1.45, PALETTE.leaf);
    drawLeaf(ctx, topX, topY, 16 * growScale, -1.75, PALETTE.leafDark);
  } else {
    ctx.fillStyle = ripe ? PALETTE.pumpkin : mixColor('#7fae4c', PALETTE.pumpkin, plot.growth);
    ctx.beginPath();
    ctx.ellipse(x, baseY - 6, fruitR, fruitR * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85a10';
    ctx.lineWidth = 2;
    for (const f of [-0.55, 0, 0.55]) {
      ctx.beginPath();
      ctx.ellipse(x + f * fruitR * 0.5, baseY - 6, fruitR * 0.42, fruitR * 0.8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.leafDark;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 6 - fruitR * 0.8);
    ctx.quadraticCurveTo(x + 3, baseY - 12 - fruitR * 0.8, x + 7, baseY - 13 - fruitR * 0.8);
    ctx.stroke();
  }
  if (ripe) {
    const glow = ctx.createRadialGradient(x, baseY - 8, 4, x, baseY - 8, 34);
    glow.addColorStop(0, 'rgba(255,226,122,0.4)');
    glow.addColorStop(1, 'rgba(255,226,122,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, baseY - 8, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe98a';
    for (let i = 0; i < 3; i += 1) {
      const ph = animTime * 2.2 + i * 2.1 + plantIndex;
      const sx = x + Math.sin(ph) * 17;
      const sy = baseY - 16 + Math.cos(ph * 1.3) * 8;
      ctx.beginPath();
      ctx.arc(sx, sy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBed(ctx, world, index, animTime) {
  const plot = world.plots[index];
  const c = bedCentre(index);
  const x = c.x - BED_W / 2;
  const y = c.y - BED_H / 2;
  // Wooden frame with corner posts.
  ctx.fillStyle = PALETTE.woodDark;
  roundRect(ctx, x, y, BED_W, BED_H, 12);
  ctx.fill();
  ctx.fillStyle = PALETTE.woodLight;
  roundRect(ctx, x + 4, y + 4, BED_W - 8, BED_H - 8, 9);
  ctx.fill();
  // Soil darkens as it holds water; furrows and speckles give it texture.
  const soil = mixColor(PALETTE.soilDry, PALETTE.soilWet, plot.state === 'growing' || plot.state === 'ripe' ? plot.water : 0.25);
  ctx.fillStyle = soil;
  roundRect(ctx, x + 10, y + 10, BED_W - 20, BED_H - 20, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,36,16,0.35)';
  ctx.lineWidth = 3;
  for (let r = 0; r < 3; r += 1) {
    const fy = y + 52 + r * 34;
    ctx.beginPath();
    ctx.moveTo(x + 16, fy);
    ctx.bezierCurveTo(x + 60, fy - 3, x + 120, fy + 3, x + BED_W - 16, fy);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(46,28,12,0.3)';
  for (const s of soilSpeckles(index + 1)) {
    ctx.beginPath();
    ctx.arc(x + 14 + s.x * (BED_W - 28), y + 14 + s.y * (BED_H - 28), s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.water > 0.75 && plot.state === 'growing') {
    ctx.fillStyle = 'rgba(160,210,255,0.16)';
    roundRect(ctx, x + 10, y + 10, BED_W - 20, 26, 8);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.woodDark;
  for (const [px, py] of [[x + 8, y + 8], [x + BED_W - 8, y + 8], [x + 8, y + BED_H - 8], [x + BED_W - 8, y + BED_H - 8]]) {
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Label and the three plants.
  const stage = stageOf(plot);
  const label = plot.state === 'empty' ? 'empty bed' : CROP_TYPES[plot.crop].name;
  text(ctx, label, c.x, y + 24, 17, '#fff7e0');
  for (let p = 0; p < 3; p += 1) {
    drawPlant(ctx, plot, c.x - 52 + p * 52, c.y + 24, animTime, p);
  }
  if (stage === 'empty') {
    text(ctx, 'SPACE to plant', c.x, c.y + 6, 13.5, 'rgba(255,247,224,0.85)', 'center', 600);
  }
  // Status bar and words under the plants.
  const barX = x + 16;
  const barW = BED_W - 32;
  const barY = y + BED_H - 30;
  ctx.fillStyle = 'rgba(30,18,8,0.55)';
  roundRect(ctx, barX, barY, barW, 8, 4);
  ctx.fill();
  let frac = 0;
  let barColor = '#7ee787';
  let status = '';
  if (plot.state === 'growing') {
    frac = plot.growth;
    if (plot.water < 0.35) { status = 'THIRSTY — water me'; barColor = '#ffb84d'; }
    else status = stage === 'seed' ? 'seeded' : 'growing';
  } else if (plot.state === 'ripe') {
    frac = 1 - plot.ripeAge / CROP_TYPES[plot.crop].ripeSeconds;
    barColor = PALETTE.gold;
    status = 'RIPE — harvest!';
  } else if (plot.state === 'wilted') {
    frac = 0;
    status = 'WILTED — clear it';
  }
  if (frac > 0) {
    ctx.fillStyle = barColor;
    roundRect(ctx, barX, barY, Math.max(8, barW * Math.min(1, frac)), 8, 4);
    ctx.fill();
  }
  if (status) text(ctx, status, c.x, barY + 17, 12.5, status.startsWith('THIRSTY') ? '#ffd9a0' : '#fff7e0');
  if (plot.state === 'ripe') {
    const pulse = 1 + Math.sin(animTime * 5) * 0.1;
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(x + BED_W - 20, y + 20, 11 * pulse, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '!', x + BED_W - 20, y + 21, 16, '#6b4a00');
  }
  const eater = world.pests.find((p) => !p.fleeing && p.eating && p.target === index);
  if (eater) {
    ctx.fillStyle = '#c0392b';
    roundRect(ctx, barX, y + 36, barW, 7, 3.5);
    ctx.fill();
    text(ctx, 'PEST EATING!', c.x, y + 52, 12.5, '#ffb3a7');
  }
}

function drawWateringCan(ctx, x, y, face, tilt) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt * face);
  ctx.scale(face, 1);
  // Body, spout, handle and rose head of the can.
  ctx.fillStyle = '#3a7bd5';
  roundRect(ctx, -13, -11, 26, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#2f62ad';
  roundRect(ctx, -13, 4, 26, 7, 3);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(11, -4);
  ctx.lineTo(30, -13);
  ctx.lineTo(33, -7);
  ctx.lineTo(13, 3);
  ctx.closePath();
  ctx.fillStyle = '#3a7bd5';
  ctx.fill();
  ctx.fillStyle = '#2f62ad';
  ctx.beginPath();
  ctx.ellipse(32, -10, 4.5, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2f62ad';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(-4, -12, 9, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#bfe0ff';
  ctx.beginPath();
  ctx.arc(-6, -4, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKeeper(ctx, world) {
  const k = world.keeper;
  const bob = k.moving ? Math.abs(Math.sin(k.walkPhase)) * 3.4 : Math.sin(world.time * 2) * 0.8;
  const x = k.x;
  const y = k.y - bob;
  ctx.fillStyle = 'rgba(20,40,16,0.3)';
  ctx.beginPath();
  ctx.ellipse(k.x, k.y + 26, 22, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots and overalls.
  const step = k.moving ? Math.sin(k.walkPhase) * 7 : 0;
  ctx.fillStyle = '#5b3a1e';
  roundRect(ctx, x - 11 + step * 0.5, y + 18, 9, 6, 2);
  ctx.fill();
  roundRect(ctx, x + 2 - step * 0.5, y + 18, 9, 6, 2);
  ctx.fill();
  ctx.fillStyle = '#3d6fb4';
  roundRect(ctx, x - 12, y - 2, 24, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#e8b04b';
  roundRect(ctx, x - 13, y - 16, 26, 16, 6);
  ctx.fill();
  // Arm reaching to the can.
  ctx.strokeStyle = '#e8b04b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + k.face * 10, y - 10);
  ctx.lineTo(x + k.face * 24, y - 2);
  ctx.stroke();
  ctx.strokeStyle = '#f2c48d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x - k.face * 10, y - 10);
  ctx.lineTo(x - k.face * 15, y + 2);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f2c48d';
  ctx.beginPath();
  ctx.arc(x, y - 24, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2a18';
  ctx.beginPath();
  ctx.arc(x + k.face * 4, y - 25, 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d06b';
  ctx.beginPath();
  ctx.ellipse(x, y - 31, 17, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 32, 9.5, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#d9a83c';
  ctx.fillRect(x - 9.5, y - 34.5, 19, 3);
  // The watering can, tilted while watering.
  const tilt = k.watering > 0 ? -0.42 : -0.06;
  drawWateringCan(ctx, x + k.face * 27, y - 6, k.face, tilt);
}

function drawDroplets(ctx, world) {
  for (const d of world.droplets) {
    ctx.fillStyle = 'rgba(90,180,255,0.95)';
    ctx.beginPath();
    ctx.ellipse(d.x, d.y, 3.1, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(d.x - 1, d.y - 1.6, 1.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

const PEST_COLORS = [
  { body: '#6c4ab0', shell: '#8a68c9' },
  { body: '#b03a3a', shell: '#cf5a4a' },
  { body: '#3f7d3a', shell: '#5da244' },
];

function drawPest(ctx, pest) {
  const colors = PEST_COLORS[pest.kind % 3];
  const wiggle = Math.sin(pest.phase) * 2;
  ctx.fillStyle = 'rgba(20,40,16,0.3)';
  ctx.beginPath();
  ctx.ellipse(pest.x, pest.y + 12, 16, 4.6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Six scuttling legs.
  ctx.strokeStyle = '#2e2418';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i += 1) {
    const off = (i - 1) * 8 + (i % 2 === 0 ? wiggle : -wiggle);
    ctx.beginPath();
    ctx.moveTo(pest.x - 8, pest.y + off * 0.4);
    ctx.lineTo(pest.x - 17, pest.y + off);
    ctx.moveTo(pest.x + 8, pest.y + off * 0.4);
    ctx.lineTo(pest.x + 17, pest.y + off);
    ctx.stroke();
  }
  // Shell, head, antennae and eyes.
  ctx.fillStyle = colors.body;
  ctx.beginPath();
  ctx.ellipse(pest.x, pest.y, 14, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.shell;
  ctx.beginPath();
  ctx.ellipse(pest.x - 3, pest.y - 3, 8.5, 6, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2418';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(pest.x, pest.y - 10);
  ctx.lineTo(pest.x, pest.y + 10);
  ctx.stroke();
  ctx.fillStyle = '#2e2418';
  ctx.beginPath();
  ctx.arc(pest.x, pest.y - 13, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2e2418';
  ctx.beginPath();
  ctx.moveTo(pest.x - 3, pest.y - 17);
  ctx.quadraticCurveTo(pest.x - 9, pest.y - 24, pest.x - 13, pest.y - 22 + wiggle * 0.4);
  ctx.moveTo(pest.x + 3, pest.y - 17);
  ctx.quadraticCurveTo(pest.x + 9, pest.y - 24, pest.x + 13, pest.y - 22 - wiggle * 0.4);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(pest.x - 2.4, pest.y - 14, 1.5, 0, Math.PI * 2);
  ctx.arc(pest.x + 2.4, pest.y - 14, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawPopups(ctx, world) {
  for (const popup of world.popups) {
    const alpha = Math.max(0, Math.min(1, popup.life / popup.maxLife + 0.25));
    ctx.globalAlpha = alpha;
    ctx.font = '800 19px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(30,20,8,0.75)';
    ctx.strokeText(popup.text, popup.x, popup.y);
    ctx.fillStyle = popup.color;
    ctx.fillText(popup.text, popup.x, popup.y);
    ctx.globalAlpha = 1;
  }
}

function drawCropIcon(ctx, cropId, x, y, scale = 1) {
  if (cropId === 'radish') {
    ctx.fillStyle = PALETTE.radish;
    ctx.beginPath();
    ctx.arc(x, y + 3 * scale, 9 * scale, 0, Math.PI * 2);
    ctx.fill();
    drawLeaf(ctx, x, y - 5 * scale, 11 * scale, -0.7, PALETTE.leaf);
    drawLeaf(ctx, x, y - 5 * scale, 11 * scale, Math.PI + 0.7, PALETTE.leafDark);
  } else if (cropId === 'carrot') {
    ctx.fillStyle = PALETTE.carrot;
    ctx.beginPath();
    ctx.moveTo(x - 7 * scale, y - 3 * scale);
    ctx.lineTo(x + 7 * scale, y - 3 * scale);
    ctx.lineTo(x + 1 * scale, y + 11 * scale);
    ctx.closePath();
    ctx.fill();
    drawLeaf(ctx, x, y - 4 * scale, 11 * scale, -1.2, PALETTE.leaf);
    drawLeaf(ctx, x, y - 4 * scale, 11 * scale, -1.9, PALETTE.leafDark);
  } else {
    ctx.fillStyle = PALETTE.pumpkin;
    ctx.beginPath();
    ctx.ellipse(x, y + 3 * scale, 10 * scale, 8.4 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b85a10';
    ctx.lineWidth = 1.6 * scale;
    ctx.beginPath();
    ctx.ellipse(x, y + 3 * scale, 4.6 * scale, 8 * scale, 0, 0, Math.PI * 2);
    ctx.stroke();
    drawLeaf(ctx, x, y - 5 * scale, 10 * scale, -0.9, PALETTE.leafDark);
  }
}

function drawSeasonCalendar(ctx, world) {
  const season = seasonOfDay(world.day);
  text(ctx, `Day ${world.day} · ${season}`, 1136, 24, 21, '#ffffff', 'center', 800);
  const start = weekStartOfDay(world.day);
  for (let i = 0; i < 7; i += 1) {
    const dayNum = start + i;
    const cx = 1028 + i * 30;
    const isToday = dayNum === world.day;
    ctx.fillStyle = isToday ? PALETTE.gold : 'rgba(255,255,255,0.14)';
    roundRect(ctx, cx - 13, 38, 26, 30, 5);
    ctx.fill();
    text(ctx, WEEKDAYS[i], cx, 47, 11, isToday ? '#6b4a00' : '#cfe8d4');
    text(ctx, String(dayNum), cx, 60, 11, isToday ? '#6b4a00' : '#ffffff');
  }
  const labels = ['Spr', 'Sum', 'Aut', 'Win'];
  for (let i = 0; i < 4; i += 1) {
    const cx = 1036 + i * 52;
    const active = season === ['Spring', 'Summer', 'Autumn', 'Winter'][i];
    ctx.fillStyle = active ? PALETTE.gold : 'rgba(255,255,255,0.3)';
    ctx.beginPath();
    ctx.arc(cx, 80, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, labels[i], cx + 17, 80, 11, active ? '#ffe27a' : 'rgba(255,255,255,0.65)', 'left', 600);
  }
  // Sun arc: the dot travels as the day passes.
  const progress = Math.min(1, world.dayTime / DAY_SECONDS);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(952, 62, 26, Math.PI, 0);
  ctx.stroke();
  const sunAngle = Math.PI - progress * Math.PI;
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(952 + Math.cos(sunAngle) * 26, 62 - Math.sin(sunAngle) * 26, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 922, 62, 60, 3.5, 2);
  ctx.fill();
}

function drawHud(ctx, world) {
  ctx.fillStyle = PALETTE.hudGreen;
  roundRect(ctx, 6, 6, VIEW_W - 12, 88, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudGreenDark;
  ctx.lineWidth = 2;
  roundRect(ctx, 6, 6, VIEW_W - 12, 88, 14);
  ctx.stroke();
  text(ctx, 'LIVES', 52, 24, 13, '#bfe3c8');
  for (let i = 0; i < 3; i += 1) {
    heartShape(ctx, 34 + i * 34, 56, 13, i < world.lives);
  }
  // Coins and the big centred score.
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(516, 50, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b8860b';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, '$', 516, 51, 17, '#7a5a00');
  text(ctx, String(world.coins), 544, 50, 27, '#ffd94d', 'left', 800);
  text(ctx, 'SCORE', 640, 24, 14, '#bfe3c8');
  text(ctx, String(world.score), 640, 58, 44, '#ffffff', 'center', 800);
  // Selected seed pill.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, 716, 32, 168, 38, 19);
  ctx.fill();
  text(ctx, `Seed: ${CROP_TYPES[world.selected].name}`, 800, 52, 18, '#ffffff');
  drawSeasonCalendar(ctx, world);
  // Day progress bar under the HUD.
  const progress = Math.min(1, world.dayTime / DAY_SECONDS);
  ctx.fillStyle = 'rgba(20,54,31,0.35)';
  roundRect(ctx, 292, 97, 980, 5, 2.5);
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  roundRect(ctx, 292, 97, Math.max(6, 980 * progress), 5, 2.5);
  ctx.fill();
}

function drawSidePanel(ctx, world) {
  ctx.fillStyle = PALETTE.panelCream;
  roundRect(ctx, 8, 100, 272, 512, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2.5;
  roundRect(ctx, 8, 100, 272, 512, 14);
  ctx.stroke();
  text(ctx, 'SEED POUCH', 144, 122, 19, '#4a381f', 'center', 800);
  text(ctx, 'click or 1-3 to select · B buys', 144, 140, 11.5, '#8a7550', 'center', 600);
  for (let i = 0; i < 3; i += 1) {
    const card = seedCardRect(i);
    const crop = CROP_TYPES[i];
    const selected = world.selected === i;
    ctx.fillStyle = selected ? '#fff3c4' : '#ffffff';
    roundRect(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.gold : '#d8c9a3';
    ctx.lineWidth = selected ? 3.4 : 1.8;
    roundRect(ctx, card.x, card.y, card.w, card.h, 10);
    ctx.stroke();
    drawCropIcon(ctx, crop.id, card.x + 26, card.y + 38, 1.25);
    text(ctx, crop.name, card.x + 50, card.y + 22, 17, '#3c2c16', 'left', 800);
    text(ctx, `seeds: ${world.seeds[i]}`, card.x + 50, card.y + 44, 13, '#7a6748', 'left', 600);
    text(ctx, `${crop.points} pts`, card.x + card.w - 10, card.y + 20, 13.5, '#3c2c16', 'right', 800);
    const buy = seedBuyRect(i);
    ctx.fillStyle = world.coins >= crop.seedCost ? '#3e9e4f' : '#a9b3a4';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 8);
    ctx.fill();
    text(ctx, `buy ${crop.seedCost}`, buy.x + buy.w / 2, buy.y + buy.h / 2 + 1, 13, '#ffffff');
    text(ctx, `key ${i + 1}`, card.x + 50, card.y + 63, 11, '#a08c64', 'left', 600);
  }
  // Harvest basket: what the keeper has gathered, and the coin purse.
  text(ctx, 'HARVEST BASKET', 144, 422, 17, '#4a381f', 'center', 800);
  let total = 0;
  for (let i = 0; i < 3; i += 1) {
    const y = 448 + i * 26;
    total += world.harvested[i];
    drawCropIcon(ctx, CROP_TYPES[i].id, 40, y, 0.95);
    text(ctx, CROP_TYPES[i].name, 62, y, 14.5, '#3c2c16', 'left', 700);
    text(ctx, `x ${world.harvested[i]}`, 252, y, 15, '#3c2c16', 'right', 800);
  }
  text(ctx, `Harvested in all: ${total} · Coins: ${world.coins}`, 144, 532, 13, '#7a6748', 'center', 700);
  // How-to box.
  ctx.fillStyle = PALETTE.hudGreen;
  roundRect(ctx, 18, 546, 252, 56, 10);
  ctx.fill();
  text(ctx, 'HOW TO PLAY', 144, 560, 12.5, '#bfe3c8', 'center', 800);
  text(ctx, 'WASD / arrows — walk', 144, 576, 11.5, '#ffffff', 'center', 600);
  text(ctx, 'SPACE — plant · water · harvest', 144, 591, 11.5, '#ffffff', 'center', 600);
}

function drawMessageBar(ctx, world) {
  ctx.fillStyle = PALETTE.hudGreenDark;
  roundRect(ctx, 292, 622, 980, 38, 10);
  ctx.fill();
  text(ctx, world.message, 782, 642, 18, '#ffffff', 'center', 700);
}

function drawTitleScreen(ctx, world) {
  ctx.fillStyle = 'rgba(18,40,22,0.32)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.panelCream;
  roundRect(ctx, 322, 108, 636, 496, 22);
  ctx.fill();
  ctx.strokeStyle = PALETTE.leafDark;
  ctx.lineWidth = 4;
  roundRect(ctx, 322, 108, 636, 496, 22);
  ctx.stroke();
  text(ctx, 'BLOOMKEEPER', 640, 168, 62, '#23713a', 'center', 800);
  text(ctx, 'Tend the beds. Water the crops. Chase the pests.', 640, 210, 19, '#5d4a2c', 'center', 600);
  for (let i = 0; i < 3; i += 1) {
    const cx = 470 + i * 170;
    drawCropIcon(ctx, CROP_TYPES[i].id, cx, 258, 2);
    text(ctx, CROP_TYPES[i].name, cx, 292, 18, '#3c2c16', 'center', 800);
    text(ctx, `${CROP_TYPES[i].points} pts · seed ${CROP_TYPES[i].seedCost}`, cx, 314, 13, '#7a6748', 'center', 600);
  }
  text(ctx, 'Plant seeds, water them as they grow, and harvest ripe crops for coins.', 640, 352, 16.5, '#3c2c16', 'center', 600);
  text(ctx, 'Pests march in every day to eat your beds — walk into them to shoo them off.', 640, 378, 16.5, '#3c2c16', 'center', 600);
  text(ctx, 'A ripe crop eaten or left to wilt costs one of your 3 hearts.', 640, 404, 16.5, '#3c2c16', 'center', 600);
  text(ctx, 'Survive the seasons: Spring, Summer, Autumn, Winter — each day is harder.', 640, 430, 16.5, '#3c2c16', 'center', 600);
  ctx.fillStyle = '#2f9e44';
  roundRect(ctx, START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, 14);
  ctx.fill();
  text(ctx, 'Press SPACE or Click to Start', 640, START_BUTTON.y + 32, 24, '#ffffff', 'center', 800);
  text(ctx, 'WASD / arrows walk · SPACE plant-water-harvest · 1-3 seeds · B buy · P pause', 640, 586, 13, '#7a6748', 'center', 600);
}

function drawGameOverScreen(ctx, world) {
  ctx.fillStyle = 'rgba(24,16,10,0.48)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.panelCream;
  roundRect(ctx, 352, 108, 576, 496, 22);
  ctx.fill();
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 4;
  roundRect(ctx, 352, 108, 576, 496, 22);
  ctx.stroke();
  text(ctx, 'GAME OVER', 640, 168, 56, '#c0392b', 'center', 800);
  text(ctx, 'The pests and the wilting won this season.', 640, 206, 17, '#5d4a2c', 'center', 600);
  text(ctx, 'FINAL SCORE', 640, 248, 17, '#8a7550', 'center', 800);
  text(ctx, String(world.score), 640, 298, 84, '#23713a', 'center', 800);
  text(ctx, `Reached Day ${world.day} · ${seasonOfDay(world.day)}`, 640, 350, 22, '#3c2c16', 'center', 800);
  let total = 0;
  for (let i = 0; i < 3; i += 1) {
    const cx = 480 + i * 160;
    total += world.harvested[i];
    drawCropIcon(ctx, CROP_TYPES[i].id, cx, 396, 1.7);
    text(ctx, `${CROP_TYPES[i].name} x ${world.harvested[i]}`, cx, 426, 15, '#3c2c16', 'center', 700);
  }
  text(ctx, `Harvested ${total} crops · ${world.coins} coins left`, 640, 462, 16, '#5d4a2c', 'center', 600);
  ctx.fillStyle = '#2f9e44';
  roundRect(ctx, RESTART_BUTTON.x, RESTART_BUTTON.y, RESTART_BUTTON.w, RESTART_BUTTON.h, 14);
  ctx.fill();
  text(ctx, 'Press R or Click to Play Again', 640, RESTART_BUTTON.y + 32, 23, '#ffffff', 'center', 800);
}

function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(18,40,22,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = PALETTE.panelCream;
  roundRect(ctx, 490, 300, 300, 110, 16);
  ctx.fill();
  text(ctx, 'Paused', 640, 338, 30, '#23713a', 'center', 800);
  text(ctx, 'Press P to resume', 640, 372, 16, '#5d4a2c', 'center', 600);
}

// Paint one frame: scenery, beds, pests, keeper, HUD, then any overlay.
export function drawGame(ctx, world, view) {
  const animTime = view.animTime;
  drawScenery(ctx, world);
  for (let i = 0; i < BED_COUNT; i += 1) drawBed(ctx, world, i, animTime);
  drawTree(ctx, 302, 150, 0.85);
  drawTree(ctx, 1256, 150, 0.95);
  drawDroplets(ctx, world);
  for (const pest of world.pests) drawPest(ctx, pest);
  drawKeeper(ctx, world);
  drawPopups(ctx, world);
  drawSidePanel(ctx, world);
  drawHud(ctx, world);
  drawMessageBar(ctx, world);
  if (view.screen === 'title') drawTitleScreen(ctx, world);
  else if (view.screen === 'over') drawGameOverScreen(ctx, world);
  else if (view.paused) drawPauseOverlay(ctx);
}
