// The heads-up display: quest card, labelled minimap, compass, purse and
// stamps, controls along the bottom, and the full parchment atlas on M.

import { LANDMARKS, WORLD } from './world.js';
import { LETTERS, dayPhase, formatClock, questDetail, questHeadline } from './quests.js';

function panel(ctx, x, y, w, h, fill = 'rgba(250,243,220,0.95)') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, value, x, y, size = 16, weight = 700, colour = '#2c2118', align = 'left') {
  ctx.font = `${weight} ${size}px Georgia, serif`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

// Top-left: the letter in hand, who waits for it, and how far the road runs.
export function drawQuestCard(ctx, state) {
  const { quest, player } = state;
  panel(ctx, 18, 16, 520, 104);
  ctx.fillStyle = '#c33d2b';
  ctx.beginPath();
  ctx.roundRect(18, 16, 520, 34, 14);
  ctx.fill();
  ctx.fillRect(18, 36, 520, 14);
  text(ctx, `WRENFALL ATLAS · LETTER ${Math.min(quest.index + 1, 9)} OF 9`, 36, 34, 16, 800, '#faf3dc');
  const headline = questHeadline(quest);
  text(ctx, headline, 36, 68, headline.length > 38 ? 18 : 21, 800);
  text(ctx, questDetail(quest), 36, 96, 15, 600, '#5a4632');
  const letter = LETTERS[quest.index];
  if (letter) {
    const place = LANDMARKS.find((p) => p.id === letter.to);
    const metres = Math.round(Math.hypot(place.x - player.x, place.y - player.y) / 4);
    text(ctx, `${metres} m`, 516, 68, 22, 800, '#c33d2b', 'right');
  }
  // Nine envelope pips: signed ones filled gold.
  for (let i = 0; i < 9; i++) {
    const x = 36 + i * 30;
    ctx.fillStyle = i < quest.delivered.length ? '#c9a227' : '#e3d5ae';
    ctx.strokeStyle = '#2c2118';
    ctx.lineWidth = 1.5;
    ctx.fillRect(x, 128, 22, 15);
    ctx.strokeRect(x, 128, 22, 15);
    ctx.beginPath();
    ctx.moveTo(x, 128);
    ctx.lineTo(x + 11, 137);
    ctx.lineTo(x + 22, 128);
    ctx.stroke();
  }
}

// Top-right minimap: the real terrain, every landmark named, route in gold,
// rider as a red arrow. It matches the world because it is the world, shrunk.
export function drawMinimap(ctx, state, view) {
  const w = 300;
  const h = 200;
  const x = view.width - w - 18;
  const y = 16;
  panel(ctx, x - 6, y - 6, w + 12, h + 38);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.clip();
  ctx.drawImage(state.terrain, x, y, w, h);
  const sx = (wx) => x + (wx / WORLD.width) * w;
  const sy = (wy) => y + (wy / WORLD.height) * h;
  if (state.quest.route.length > 1) {
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    state.quest.route.forEach((point, i) => (i === 0 ? ctx.moveTo(sx(point.x), sy(point.y)) : ctx.lineTo(sx(point.x), sy(point.y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const place of LANDMARKS) {
    const isTarget = LETTERS[state.quest.index]?.to === place.id;
    ctx.fillStyle = isTarget ? '#ffd34d' : '#faf3dc';
    ctx.strokeStyle = '#2c2118';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(sx(place.x), sy(place.y), isTarget ? 7 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, place.short, sx(place.x), sy(place.y) - 11, 10, 800, '#2c2118', 'center');
  }
  const px = sx(state.player.x);
  const py = sy(state.player.y);
  ctx.fillStyle = '#c33d2b';
  ctx.strokeStyle = '#faf3dc';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + Math.cos(state.player.facing) * 11, py + Math.sin(state.player.facing) * 11);
  ctx.lineTo(px + Math.cos(state.player.facing + 2.5) * 8, py + Math.sin(state.player.facing + 2.5) * 8);
  ctx.lineTo(px + Math.cos(state.player.facing - 2.5) * 8, py + Math.sin(state.player.facing - 2.5) * 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  text(ctx, 'WRENFALL VALE — press M for the atlas', x + w / 2, y + h + 18, 13, 800, '#2c2118', 'center');
  return { x, y, w, h };
}

// Clock, weather, purse, stamps, cairns and stamina in one honest strip.
export function drawStatusStrip(ctx, state, view) {
  const y = view.height - 92;
  panel(ctx, 18, y, 560, 44);
  const stamps = state.collectibles.stamps.filter((s) => s.taken).length;
  const cairns = state.collectibles.cairns.filter((c) => c.lit).length;
  text(ctx, `${formatClock(state.clock)} ${dayPhase(state.clock)}`, 36, y + 22, 17, 800);
  text(ctx, state.weather.raining ? 'rain' : 'clear', 196, y + 22, 15, 600, '#5a4632');
  text(ctx, `${state.quest.coins} coins`, 268, y + 22, 17, 800, '#8a6a00');
  text(ctx, `stamps ${stamps}/40`, 392, y + 22, 15, 700);
  text(ctx, `cairns ${cairns}/12`, 492, y + 22, 15, 700);
  // Stamina bar under the strip.
  ctx.fillStyle = 'rgba(44,33,24,0.55)';
  ctx.beginPath();
  ctx.roundRect(18, y + 50, 220, 12, 6);
  ctx.fill();
  ctx.fillStyle = state.player.stamina > 0.25 ? '#7fbf4d' : '#e08a3c';
  ctx.beginPath();
  ctx.roundRect(20, y + 52, 216 * state.player.stamina, 8, 4);
  ctx.fill();
  text(ctx, state.player.mounted ? 'riding' : 'on foot', 250, y + 56, 14, 700, '#faf3dc');
}

export function drawControlsBar(ctx, view) {
  const label = 'WASD move · Shift sprint · F post-bike · R whistle · E deliver · M atlas · click waypoint · wheel zoom · H help';
  ctx.font = '700 15px Georgia, serif';
  const w = ctx.measureText(label).width + 36;
  panel(ctx, view.width - w - 18, view.height - 52, w, 36, 'rgba(44,33,24,0.88)');
  text(ctx, label, view.width - w / 2 - 18, view.height - 34, 15, 700, '#faf3dc', 'center');
}

export function drawToast(ctx, toast, view, time) {
  if (!toast || time > toast.until) return;
  ctx.font = '700 19px Georgia, serif';
  const w = Math.min(view.width - 80, ctx.measureText(toast.text).width + 48);
  panel(ctx, view.width / 2 - w / 2, view.height - 168, w, 48, 'rgba(44,33,24,0.92)');
  text(ctx, toast.text, view.width / 2, view.height - 144, 19, 700, '#faf3dc', 'center');
}

export function drawDialogue(ctx, dialogue, view) {
  if (!dialogue) return;
  panel(ctx, view.width / 2 - 360, view.height - 250, 720, 74);
  text(ctx, dialogue.name, view.width / 2 - 332, view.height - 226, 17, 800, '#c33d2b');
  text(ctx, `\u201C${dialogue.line}\u201D`, view.width / 2 - 332, view.height - 198, 18, 600);
}

// The full atlas on M: parchment, named landmarks, the gold route, a legend
// that explains every mark, and the nine receipts down the side.
export function drawAtlas(ctx, state, view) {
  ctx.fillStyle = 'rgba(24,32,26,0.72)';
  ctx.fillRect(0, 0, view.width, view.height);
  const w = Math.min(view.width - 90, 1060);
  const h = Math.min(view.height - 70, 650);
  const x = view.width / 2 - w / 2;
  const y = view.height / 2 - h / 2;
  panel(ctx, x, y, w, h, '#f3e7c8');
  text(ctx, 'THE WRENFALL ATLAS', x + 34, y + 38, 30, 800);
  text(ctx, 'Nine post roads · one rider · follow the gold dots', x + 34, y + 68, 16, 600, '#5a4632');
  const mapX = x + 30;
  const mapY = y + 92;
  const mapW = w - 300;
  const mapH = h - 150;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mapX, mapY, mapW, mapH, 12);
  ctx.clip();
  ctx.drawImage(state.terrain, mapX, mapY, mapW, mapH);
  const sx = (wx) => mapX + (wx / WORLD.width) * mapW;
  const sy = (wy) => mapY + (wy / WORLD.height) * mapH;
  if (state.quest.route.length > 1) {
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 4;
    ctx.setLineDash([8, 7]);
    ctx.beginPath();
    state.quest.route.forEach((point, i) => (i === 0 ? ctx.moveTo(sx(point.x), sy(point.y)) : ctx.lineTo(sx(point.x), sy(point.y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const place of LANDMARKS) {
    const done = state.quest.delivered.includes(place.id);
    const isTarget = LETTERS[state.quest.index]?.to === place.id;
    ctx.fillStyle = isTarget ? '#ffd34d' : done ? '#7fbf4d' : '#faf3dc';
    ctx.strokeStyle = '#2c2118';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx(place.x), sy(place.y), isTarget ? 10 : 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    text(ctx, place.name, sx(place.x), sy(place.y) - 16, 13, 800, '#2c2118', 'center');
  }
  ctx.fillStyle = '#c33d2b';
  ctx.beginPath();
  ctx.arc(sx(state.player.x), sy(state.player.y), 8, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'WREN', sx(state.player.x), sy(state.player.y) + 20, 12, 800, '#c33d2b', 'center');
  ctx.restore();
  const sideX = x + w - 248;
  text(ctx, 'RECEIPTS', sideX, y + 112, 17, 800, '#c33d2b');
  LETTERS.forEach((letter, i) => {
    const place = LANDMARKS.find((p) => p.id === letter.to);
    const done = i < state.quest.delivered.length;
    const current = i === state.quest.index;
    text(ctx, `${done ? '\u2713' : current ? '\u25B6' : '\u00B7'} ${place.short}`, sideX, y + 142 + i * 30, 16, current ? 800 : 600, done ? '#4d7a2e' : '#2c2118');
    text(ctx, `${letter.pay}c`, sideX + 196, y + 142 + i * 30, 14, 600, '#5a4632', 'right');
  });
  text(ctx, 'Gold dot: next letter', sideX, y + h - 96, 14, 600, '#5a4632');
  text(ctx, 'Green: signed & paid', sideX, y + h - 70, 14, 600, '#5a4632');
  text(ctx, 'Red: you, Wren', sideX, y + h - 44, 14, 600, '#5a4632');
  text(ctx, 'M or Esc closes the atlas', x + w / 2, y + h - 24, 14, 700, '#5a4632', 'center');
}

export function drawHelp(ctx, view) {
  ctx.fillStyle = 'rgba(24,32,26,0.72)';
  ctx.fillRect(0, 0, view.width, view.height);
  const w = 760;
  const h = 520;
  const x = view.width / 2 - w / 2;
  const y = view.height / 2 - h / 2;
  panel(ctx, x, y, w, h);
  text(ctx, 'HOW TO RIDE THE NINE POST ROADS', x + 40, y + 48, 26, 800);
  const lines = [
    'Deliver nine letters. Each envelope names its keeper; the gold',
    'dotted route follows real roads, bridges and the ford.',
    '',
    'WASD / arrow keys — walk or ride        Shift — sprint (stamina)',
    'F — mount or park the red post-bike     R — whistle it back',
    'E — talk, and deliver at a keeper\u2019s door',
    'M — open the Wrenfall Atlas             Click — set a waypoint',
    'Mouse wheel — zoom the camera           P — pause · H — this help',
    '',
    'Off the roads: forty lost stamps glint in the grass, twelve',
    'viewpoint cairns wait to be lit, sheep scatter, boats bob,',
    'rain slows the lanes, and dusk turns the lighthouse beam.',
    'Deliver before 17:00 for a 6-coin swift bonus on every letter.',
  ];
  lines.forEach((line, i) => text(ctx, line, x + 40, y + 96 + i * 30, 18, 600));
  text(ctx, 'Press H or Esc to ride on', x + w / 2, y + h - 34, 15, 700, '#5a4632', 'center');
}

export function drawEnding(ctx, state, view) {
  ctx.fillStyle = 'rgba(24,32,26,0.66)';
  ctx.fillRect(0, 0, view.width, view.height);
  const w = 720;
  const h = 430;
  const x = view.width / 2 - w / 2;
  const y = view.height / 2 - h / 2;
  panel(ctx, x, y, w, h);
  text(ctx, 'NINE LETTERS, NINE ROADS, ONE RIDER', x + w / 2, y + 58, 28, 800, '#2c2118', 'center');
  text(ctx, 'Alba pins the nine signed receipts above the post-house door.', x + w / 2, y + 98, 18, 600, '#5a4632', 'center');
  const stamps = state.collectibles.stamps.filter((s) => s.taken).length;
  const cairns = state.collectibles.cairns.filter((c) => c.lit).length;
  const rows = [
    ['Letters delivered', '9 of 9'],
    ['Coins earned', `${state.quest.coins}`],
    ['Lost stamps found', `${stamps} of 40`],
    ['Viewpoint cairns lit', `${cairns} of 12`],
    ['Vale clock', formatClock(state.clock)],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, x + 120, y + 152 + i * 38, 19, 600);
    text(ctx, value, x + w - 120, y + 152 + i * 38, 19, 800, '#c33d2b', 'right');
  });
  text(ctx, 'Enter — keep roaming the vale      T — ride the roads again', x + w / 2, y + h - 42, 17, 800, '#2c2118', 'center');
}
