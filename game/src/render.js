// Rendering Wrenfall Vale: a pre-painted terrain canvas (sea, river, roads,
// fields) under tall landmark buildings, so the map in the corner and the
// ground under the rider always describe the same place.

import { LANDMARKS, LAKE, RIVER, ROADS, WORLD, biomeAt, seaLineY, seededRandom } from './world.js';

export const BIOME_COLOURS = {
  grass: '#79a84f',
  meadow: '#8fbc5a',
  wheat: '#d9b45c',
  pine: '#4d7a45',
  highland: '#8d9077',
  marsh: '#6f9a6a',
  sand: '#e6d29a',
  water: '#2e7fa8',
};

export function worldToScreen(camera, view, x, y) {
  return {
    x: (x - camera.x) * camera.zoom + view.width / 2,
    y: (y - camera.y) * camera.zoom + view.height / 2,
  };
}

export function screenToWorld(camera, view, x, y) {
  return {
    x: (x - view.width / 2) / camera.zoom + camera.x,
    y: (y - view.height / 2) / camera.zoom + camera.y,
  };
}

// Paint the whole vale once at half scale: biome washes, the sea, the river,
// wheat stripes, field hedges, then every post road with its pale edges.
export function createTerrainCanvas() {
  const scale = 0.5;
  const canvas = document.createElement('canvas');
  canvas.width = WORLD.width * scale;
  canvas.height = WORLD.height * scale;
  const ctx = canvas.getContext('2d');
  const rand = seededRandom(424242);
  ctx.fillStyle = BIOME_COLOURS.grass;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 2600; i++) {
    const x = rand() * WORLD.width;
    const y = rand() * WORLD.height;
    const biome = biomeAt(x, y);
    if (biome === 'water') continue;
    ctx.fillStyle = BIOME_COLOURS[biome];
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(x * scale, y * scale, (60 + rand() * 170) * scale, (40 + rand() * 110) * scale, rand() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Wheat stripes on Tern Hill and ploughed fields by the orchard.
  ctx.strokeStyle = 'rgba(146,104,32,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    ctx.beginPath();
    ctx.moveTo((700 + i * 46) * scale, 620 * scale);
    ctx.lineTo((980 + i * 46) * scale, 1420 * scale);
    ctx.stroke();
  }
  const fieldColours = ['#a8bf62', '#c9a94e', '#7fa653', '#b5c46a'];
  for (let i = 0; i < 22; i++) {
    const x = 2600 + rand() * 1900;
    const y = 2150 + rand() * 760;
    if (biomeAt(x, y) === 'water') continue;
    const fieldW = (220 + rand() * 260) * scale;
    const fieldH = (130 + rand() * 170) * scale;
    ctx.fillStyle = fieldColours[i % fieldColours.length];
    ctx.globalAlpha = 0.75;
    ctx.fillRect(x * scale, y * scale, fieldW, fieldH);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(61,92,44,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeRect(x * scale, y * scale, fieldW, fieldH);
  }

  // Sea, south bay, lake and river, each with a pale shore line.
  const paintWater = (path) => {
    ctx.fillStyle = BIOME_COLOURS.water;
    path();
    ctx.fill();
  };
  paintWater(() => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let y = 0; y <= WORLD.height; y += 80) ctx.lineTo(seaLineY(y) * scale, y * scale);
    ctx.lineTo(0, WORLD.height * scale);
    ctx.closePath();
  });
  paintWater(() => {
    ctx.beginPath();
    ctx.moveTo(0, WORLD.height * scale);
    for (let x = 0; x <= WORLD.width; x += 90) ctx.lineTo(x * scale, (2960 + Math.sin(x / 520) * 90) * scale);
    ctx.lineTo(WORLD.width * scale, WORLD.height * scale);
    ctx.closePath();
  });
  paintWater(() => {
    ctx.beginPath();
    ctx.ellipse(LAKE.x * scale, LAKE.y * scale, LAKE.rx * scale, LAKE.ry * scale, 0, 0, Math.PI * 2);
  });
  ctx.strokeStyle = BIOME_COLOURS.water;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 92 * scale;
  ctx.beginPath();
  RIVER.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x * scale, y * scale) : ctx.lineTo(x * scale, y * scale)));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,230,245,0.55)';
  ctx.lineWidth = 10 * scale;
  ctx.stroke();

  // Post roads: broad pale dirt, warm centre, then the bridges over water.
  for (const road of ROADS) {
    for (const [width, colour] of [[64, '#cbb27f'], [46, '#e3cd9c']]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width * scale;
      ctx.beginPath();
      road.pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x * scale, y * scale) : ctx.lineTo(x * scale, y * scale)));
      ctx.stroke();
    }
  }
  ctx.fillStyle = '#8a5a33';
  for (const [x, y, angle] of [[1280, 2280, 0.5], [2750, 1880, -0.7], [1980, 2480, 0.9]]) {
    ctx.save();
    ctx.translate(x * scale, y * scale);
    ctx.rotate(angle);
    ctx.fillRect(-95 * scale, -34 * scale, 190 * scale, 68 * scale);
    ctx.fillStyle = '#a06a3a';
    for (let i = -4; i <= 4; i++) ctx.fillRect(i * 22 * scale - 3, -34 * scale, 6, 68 * scale);
    ctx.restore();
    ctx.fillStyle = '#8a5a33';
  }
  return canvas;
}

export function drawTerrain(ctx, terrain, camera, view) {
  const scale = 0.5;
  const left = camera.x - view.width / 2 / camera.zoom;
  const top = camera.y - view.height / 2 / camera.zoom;
  const width = view.width / camera.zoom;
  const height = view.height / camera.zoom;
  ctx.fillStyle = '#2e7fa8';
  ctx.fillRect(0, 0, view.width, view.height);
  ctx.drawImage(
    terrain,
    left * scale, top * scale, width * scale, height * scale,
    0, 0, view.width, view.height,
  );
}

// The gold dotted route the planner chose, marching toward the letter's door.
export function drawRoute(ctx, route, camera, view, time) {
  if (!route || route.length < 2) return;
  ctx.save();
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 5;
  ctx.setLineDash([2, 16]);
  ctx.lineDashOffset = -time * 42;
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(90,50,0,0.65)';
  ctx.shadowBlur = 4;
  ctx.beginPath();
  route.forEach((point, i) => {
    const p = worldToScreen(camera, view, point.x, point.y);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.stroke();
  ctx.restore();
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(30,45,25,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function labelPlate(ctx, x, y, text, accent = '#2c2118') {
  ctx.font = '700 15px Georgia, serif';
  const width = ctx.measureText(text).width + 22;
  ctx.fillStyle = 'rgba(250,243,220,0.94)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - 13, width, 26, 13);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1);
}

// One cottage: cream walls, a pitched roof, a door and two lit windows.
export function drawHouse(ctx, house, camera, view) {
  const p = worldToScreen(camera, view, house.x, house.y);
  const w = house.w * camera.zoom;
  if (p.x < -160 || p.y < -160 || p.x > view.width + 160 || p.y > view.height + 160) return;
  shadow(ctx, p.x + 8, p.y + 16, w * 0.62, w * 0.2);
  ctx.fillStyle = '#f3e7c8';
  ctx.fillRect(p.x - w / 2, p.y - w * 0.32, w, w * 0.52);
  ctx.fillStyle = house.roof;
  ctx.beginPath();
  ctx.moveTo(p.x - w * 0.62, p.y - w * 0.3);
  ctx.lineTo(p.x, p.y - w * 0.86);
  ctx.lineTo(p.x + w * 0.62, p.y - w * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(p.x - w * 0.09, p.y - w * 0.08, w * 0.18, w * 0.28);
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(p.x - w * 0.36, p.y - w * 0.16, w * 0.16, w * 0.16);
  ctx.fillRect(p.x + w * 0.2, p.y - w * 0.16, w * 0.16, w * 0.16);
}

export function drawTree(ctx, tree, camera, view, time) {
  const p = worldToScreen(camera, view, tree.x, tree.y);
  const r = tree.r * camera.zoom;
  if (p.x < -90 || p.y < -140 || p.x > view.width + 90 || p.y > view.height + 90) return;
  const sway = Math.sin(time * 0.8 + tree.x * 0.01) * 2;
  shadow(ctx, p.x + r * 0.35, p.y + r * 0.32, r * 0.95, r * 0.3);
  ctx.fillStyle = '#6b4a2c';
  ctx.fillRect(p.x - 3, p.y - r * 0.4, 6, r * 0.55);
  if (tree.pine) {
    ctx.fillStyle = tree.tone > 0.5 ? '#2f5d3a' : '#386b42';
    for (let i = 0; i < 3; i++) {
      const w = r * (1.25 - i * 0.3);
      const y = p.y - r * 0.35 - i * r * 0.62;
      ctx.beginPath();
      ctx.moveTo(p.x - w / 2 + sway, y);
      ctx.lineTo(p.x + sway, y - r * 0.95);
      ctx.lineTo(p.x + w / 2 + sway, y);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const greens = ['#4d8a3d', '#5da047', '#6fae4e', '#87b84f'];
    ctx.fillStyle = greens[Math.floor(tree.tone * greens.length)];
    for (const [ox, oy, orr] of [[0, -0.85, 1], [-0.55, -0.5, 0.72], [0.55, -0.5, 0.72]]) {
      ctx.beginPath();
      ctx.arc(p.x + ox * r + sway, p.y + oy * r, orr * r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,210,0.35)';
    ctx.beginPath();
    ctx.arc(p.x - r * 0.3 + sway, p.y - r * 1.1, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Each landmark is drawn tall and distinct, so a rider reads the vale by
// silhouettes: striped lighthouse, turning sails, brass dome, station clock.
export function drawLandmark(ctx, place, camera, view, time, clockMinutes) {
  const p = worldToScreen(camera, view, place.x, place.y);
  const z = camera.zoom;
  if (p.x < -320 || p.y < -420 || p.x > view.width + 320 || p.y > view.height + 320) return;
  shadow(ctx, p.x + 16, p.y + 30 * z, 105 * z, 26 * z);
  const dusk = clockMinutes > 17.5 * 60 || clockMinutes < 6.5 * 60;

  if (place.kind === 'lighthouse') {
    if (dusk) {
      const sweep = Math.sin(time * 0.35) * 0.55 - 2.5;
      const grad = ctx.createRadialGradient(p.x, p.y - 215 * z, 10, p.x, p.y - 215 * z, 520 * z);
      grad.addColorStop(0, 'rgba(255,240,170,0.78)');
      grad.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 215 * z);
      ctx.arc(p.x, p.y - 215 * z, 520 * z, sweep - 0.16, sweep + 0.16);
      ctx.closePath();
      ctx.fill();
    }
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#c33d2b' : '#f6f0dd';
      const w = (74 - i * 7) * z;
      ctx.fillRect(p.x - w / 2, p.y - (i + 1) * 44 * z, w, 44 * z);
    }
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(p.x - 26 * z, p.y - 252 * z, 52 * z, 34 * z);
    ctx.fillStyle = dusk ? '#ffe98a' : '#bcd8e8';
    ctx.fillRect(p.x - 17 * z, p.y - 246 * z, 34 * z, 22 * z);
    ctx.fillStyle = '#c33d2b';
    ctx.beginPath();
    ctx.moveTo(p.x - 36 * z, p.y - 252 * z);
    ctx.lineTo(p.x, p.y - 292 * z);
    ctx.lineTo(p.x + 36 * z, p.y - 252 * z);
    ctx.closePath();
    ctx.fill();
  } else if (place.kind === 'windmill') {
    ctx.fillStyle = '#efe3c2';
    ctx.beginPath();
    ctx.moveTo(p.x - 52 * z, p.y + 24 * z);
    ctx.lineTo(p.x - 30 * z, p.y - 168 * z);
    ctx.lineTo(p.x + 30 * z, p.y - 168 * z);
    ctx.lineTo(p.x + 52 * z, p.y + 24 * z);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = place.roof;
    ctx.beginPath();
    ctx.moveTo(p.x - 44 * z, p.y - 166 * z);
    ctx.lineTo(p.x, p.y - 216 * z);
    ctx.lineTo(p.x + 44 * z, p.y - 166 * z);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5a3a22';
    ctx.lineWidth = 7 * z;
    for (let i = 0; i < 4; i++) {
      const angle = time * 0.45 + (i * Math.PI) / 2 + 0.4;
      const tipX = p.x + Math.cos(angle) * 128 * z;
      const tipY = p.y - 178 * z + Math.sin(angle) * 128 * z;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 178 * z);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(250,243,220,0.92)';
      ctx.save();
      ctx.translate(tipX, tipY);
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillRect(-8 * z, -34 * z, 30 * z, 58 * z);
      ctx.restore();
    }
  } else if (place.kind === 'observatory') {
    ctx.fillStyle = '#d8d2c2';
    ctx.fillRect(p.x - 78 * z, p.y - 92 * z, 156 * z, 116 * z);
    ctx.fillStyle = place.roof;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 92 * z, 82 * z, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(p.x + 18 * z, p.y - 176 * z, 26 * z, 58 * z);
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 13 * z;
    ctx.beginPath();
    ctx.moveTo(p.x + 30 * z, p.y - 150 * z);
    ctx.lineTo(p.x + 118 * z, p.y - 212 * z);
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    for (let i = -2; i <= 2; i++) ctx.fillRect(p.x + i * 30 * z - 7 * z, p.y - 58 * z, 14 * z, 20 * z);
  } else if (place.kind === 'market') {
    const awnings = ['#c33d2b', '#d97b29', '#2e7a5d', '#6b3f8e', '#2e6f8e', '#c9a227'];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const sx = p.x + Math.cos(angle) * 118 * z;
      const sy = p.y + Math.sin(angle) * 62 * z;
      ctx.fillStyle = '#8a5a33';
      ctx.fillRect(sx - 42 * z, sy - 8 * z, 84 * z, 34 * z);
      ctx.fillStyle = awnings[i];
      ctx.beginPath();
      ctx.moveTo(sx - 52 * z, sy - 8 * z);
      ctx.lineTo(sx, sy - 52 * z);
      ctx.lineTo(sx + 52 * z, sy - 8 * z);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let s = -2; s <= 2; s++) ctx.fillRect(sx + s * 18 * z - 4 * z, sy - 30 * z, 8 * z, 22 * z);
    }
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(p.x - 5 * z, p.y - 150 * z, 10 * z, 150 * z);
    ctx.fillStyle = '#c33d2b';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 150 * z);
    ctx.lineTo(p.x + 58 * z, p.y - 134 * z + Math.sin(time * 3) * 4);
    ctx.lineTo(p.x, p.y - 118 * z);
    ctx.closePath();
    ctx.fill();
  } else if (place.kind === 'harbor') {
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(p.x - 150 * z, p.y + 6 * z, 300 * z, 26 * z);
    for (let i = -3; i <= 3; i++) ctx.fillRect(p.x + i * 44 * z - 4 * z, p.y + 26 * z, 8 * z, 42 * z);
    for (let i = 0; i < 3; i++) {
      const bx = p.x + (-110 + i * 105) * z;
      const by = p.y + (86 + (i % 2) * 34) * z + Math.sin(time + i * 2) * 3;
      ctx.fillStyle = ['#c33d2b', '#2e6f8e', '#2e7a5d'][i];
      ctx.beginPath();
      ctx.moveTo(bx - 46 * z, by);
      ctx.lineTo(bx + 46 * z, by);
      ctx.lineTo(bx + 30 * z, by + 24 * z);
      ctx.lineTo(bx - 30 * z, by + 24 * z);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#5a3a22';
      ctx.lineWidth = 4 * z;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, by - 74 * z);
      ctx.stroke();
      ctx.fillStyle = '#f6f0dd';
      ctx.beginPath();
      ctx.moveTo(bx, by - 74 * z);
      ctx.lineTo(bx + 38 * z, by - 8 * z);
      ctx.lineTo(bx, by - 8 * z);
      ctx.closePath();
      ctx.fill();
    }
    drawHouse(ctx, { x: place.x - 40, y: place.y - 60, w: 130, roof: place.roof }, camera, view);
  } else if (place.kind === 'ruins') {
    ctx.fillStyle = '#b8ae98';
    for (let i = -2; i <= 2; i++) {
      const h = (150 - Math.abs(i) * 26) * z;
      ctx.fillRect(p.x + i * 52 * z - 15 * z, p.y - h, 30 * z, h + 20 * z);
      ctx.fillRect(p.x + i * 52 * z - 21 * z, p.y - h - 12 * z, 42 * z, 14 * z);
    }
    ctx.fillStyle = '#9a8f76';
    ctx.fillRect(p.x - 138 * z, p.y - 176 * z, 276 * z, 20 * z);
    ctx.fillStyle = '#c9a227';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 118 * z, 24 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7d7466';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 104 * z, 9 * z, 0, Math.PI * 2);
    ctx.fill();
  } else if (place.kind === 'station') {
    ctx.fillStyle = '#e9dcc0';
    ctx.fillRect(p.x - 110 * z, p.y - 96 * z, 220 * z, 112 * z);
    ctx.fillStyle = place.roof;
    ctx.beginPath();
    ctx.moveTo(p.x - 128 * z, p.y - 94 * z);
    ctx.lineTo(p.x, p.y - 160 * z);
    ctx.lineTo(p.x + 128 * z, p.y - 94 * z);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#faf3dc';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 118 * z, 27 * z, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c2118';
    ctx.lineWidth = 3 * z;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 118 * z);
    ctx.lineTo(p.x + Math.cos((clockMinutes / 720) * Math.PI * 2 - Math.PI / 2) * 17 * z, p.y - 118 * z + Math.sin((clockMinutes / 720) * Math.PI * 2 - Math.PI / 2) * 17 * z);
    ctx.stroke();
    // The golden-hour train waits at the platform, steam curling up.
    const trainY = p.y + 74 * z;
    ctx.fillStyle = '#3c4652';
    ctx.fillRect(p.x - 190 * z, trainY, 150 * z, 52 * z);
    ctx.fillStyle = '#6b3f5e';
    ctx.fillRect(p.x - 30 * z, trainY + 6 * z, 190 * z, 46 * z);
    ctx.fillStyle = '#ffd98a';
    for (let i = 0; i < 5; i++) ctx.fillRect(p.x + (-14 + i * 36) * z, trainY + 16 * z, 22 * z, 18 * z);
    ctx.fillStyle = '#22282f';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(p.x + (-160 + i * 58) * z, trainY + 58 * z, 14 * z, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(245,245,245,0.75)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(p.x - 160 * z + Math.sin(time * 1.4 + i) * 10, trainY - (22 + i * 26) * z, (15 + i * 8) * z, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (place.kind === 'orchard') {
    drawHouse(ctx, { x: place.x, y: place.y - 30, w: 150, roof: place.roof }, camera, view);
    for (let row = 0; row < 3; row++) {
      for (let i = -3; i <= 3; i++) {
        if (i === 0 && row === 0) continue;
        const tx = p.x + i * 74 * z;
        const ty = p.y + (58 + row * 62) * z;
        ctx.fillStyle = '#5d8a3c';
        ctx.beginPath();
        ctx.arc(tx, ty - 30 * z, 34 * z, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e8c84a';
        for (let f = 0; f < 5; f++) {
          ctx.beginPath();
          ctx.arc(tx + Math.sin(f * 2.4 + i) * 20 * z, ty - 30 * z + Math.cos(f * 1.9) * 16 * z, 5 * z, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  } else {
    // Post house: the biggest roof in the vale, with a white envelope sign.
    ctx.fillStyle = '#f3e7c8';
    ctx.fillRect(p.x - 104 * z, p.y - 78 * z, 208 * z, 100 * z);
    ctx.fillStyle = place.roof;
    ctx.beginPath();
    ctx.moveTo(p.x - 124 * z, p.y - 76 * z);
    ctx.lineTo(p.x, p.y - 162 * z);
    ctx.lineTo(p.x + 124 * z, p.y - 76 * z);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    ctx.fillRect(p.x - 20 * z, p.y - 44 * z, 40 * z, 66 * z);
    ctx.fillStyle = '#ffd98a';
    for (const ox of [-72, -40, 40, 72]) ctx.fillRect(p.x + ox * z - 11 * z, p.y - 52 * z, 22 * z, 26 * z);
    ctx.fillStyle = '#faf3dc';
    ctx.strokeStyle = '#2c2118';
    ctx.lineWidth = 3 * z;
    ctx.fillRect(p.x - 34 * z, p.y - 128 * z, 68 * z, 44 * z);
    ctx.strokeRect(p.x - 34 * z, p.y - 128 * z, 68 * z, 44 * z);
    ctx.beginPath();
    ctx.moveTo(p.x - 34 * z, p.y - 128 * z);
    ctx.lineTo(p.x, p.y - 100 * z);
    ctx.lineTo(p.x + 34 * z, p.y - 128 * z);
    ctx.stroke();
  }
  labelPlate(ctx, p.x, p.y + 58 * z, place.name);
}

// A person: coat, hat, satchel and two walking legs, readable at a glance.
export function drawPerson(ctx, x, y, scale, coat, facing, walkPhase, isPlayer = false) {
  shadow(ctx, x + 4, y + 4, 17 * scale, 6 * scale);
  const bob = Math.abs(Math.sin(walkPhase)) * 3 * scale;
  const legSwing = Math.sin(walkPhase) * 9 * scale;
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = 6 * scale;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y - 16 * scale - bob);
  ctx.lineTo(x + legSwing, y);
  ctx.moveTo(x, y - 16 * scale - bob);
  ctx.lineTo(x - legSwing, y);
  ctx.stroke();
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.roundRect(x - 13 * scale, y - 46 * scale - bob, 26 * scale, 34 * scale, 9 * scale);
  ctx.fill();
  ctx.strokeStyle = coat;
  ctx.lineWidth = 7 * scale;
  ctx.beginPath();
  ctx.moveTo(x - 12 * scale, y - 40 * scale - bob);
  ctx.lineTo(x - 18 * scale - legSwing * 0.5, y - 18 * scale - bob);
  ctx.moveTo(x + 12 * scale, y - 40 * scale - bob);
  ctx.lineTo(x + 18 * scale + legSwing * 0.5, y - 18 * scale - bob);
  ctx.stroke();
  if (isPlayer) {
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(x + 8 * scale, y - 38 * scale - bob, 17 * scale, 20 * scale);
    ctx.fillStyle = '#faf3dc';
    ctx.fillRect(x + 11 * scale, y - 44 * scale - bob, 12 * scale, 9 * scale);
  }
  ctx.fillStyle = '#eec39a';
  ctx.beginPath();
  ctx.arc(x, y - 56 * scale - bob, 11 * scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isPlayer ? '#c33d2b' : '#5a4632';
  ctx.beginPath();
  ctx.ellipse(x, y - 64 * scale - bob, 16 * scale, 5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 9 * scale, y - 76 * scale - bob, 18 * scale, 12 * scale);
  void facing;
}

// The red post-bike, parked or ridden, with a brass lamp and letter box.
export function drawBike(ctx, bike, camera, view, rider = null, time = 0) {
  const p = worldToScreen(camera, view, bike.x, bike.y);
  const z = camera.zoom * 1.15;
  shadow(ctx, p.x + 6, p.y + 6, 42 * z, 10 * z);
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 6 * z;
  for (const ox of [-34, 34]) {
    ctx.beginPath();
    ctx.arc(p.x + ox * z, p.y, 17 * z, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#9aa3ab';
    ctx.lineWidth = 2 * z;
    for (let i = 0; i < 3; i++) {
      const a = time * (rider ? 9 : 0) + (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(p.x + ox * z - Math.cos(a) * 15 * z, p.y - Math.sin(a) * 15 * z);
      ctx.lineTo(p.x + ox * z + Math.cos(a) * 15 * z, p.y + Math.sin(a) * 15 * z);
      ctx.stroke();
    }
    ctx.strokeStyle = '#2c2118';
    ctx.lineWidth = 6 * z;
  }
  ctx.strokeStyle = '#c33d2b';
  ctx.lineWidth = 7 * z;
  ctx.beginPath();
  ctx.moveTo(p.x - 34 * z, p.y);
  ctx.lineTo(p.x - 6 * z, p.y - 26 * z);
  ctx.lineTo(p.x + 26 * z, p.y - 30 * z);
  ctx.lineTo(p.x + 34 * z, p.y);
  ctx.moveTo(p.x - 6 * z, p.y - 26 * z);
  ctx.lineTo(p.x + 2 * z, p.y - 2 * z);
  ctx.lineTo(p.x + 26 * z, p.y - 30 * z);
  ctx.stroke();
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(p.x - 18 * z, p.y - 38 * z, 24 * z, 8 * z);
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(p.x - 52 * z, p.y - 34 * z, 26 * z, 22 * z);
  ctx.fillStyle = '#faf3dc';
  ctx.fillRect(p.x - 47 * z, p.y - 40 * z, 16 * z, 10 * z);
  ctx.fillStyle = '#ffd34d';
  ctx.beginPath();
  ctx.arc(p.x + 40 * z, p.y - 34 * z, 7 * z, 0, Math.PI * 2);
  ctx.fill();
  if (rider) {
    drawPerson(ctx, p.x - 2 * z, p.y - 26 * z, z * 0.92, '#c33d2b', rider.facing, time * 2, true);
  }
}

export function drawSheep(ctx, sheep, camera, view, time) {
  const p = worldToScreen(camera, view, sheep.x, sheep.y);
  const z = camera.zoom;
  shadow(ctx, p.x + 4, p.y + 8 * z, 26 * z, 8 * z);
  ctx.fillStyle = '#f6f0dd';
  for (const [ox, oy, r] of [[0, -16, 22], [-16, -10, 16], [16, -10, 16]]) {
    ctx.beginPath();
    ctx.arc(p.x + ox * z, p.y + oy * z + Math.sin(time * 2 + sheep.phase) * 1.5, r * z, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#3a2c20';
  ctx.beginPath();
  ctx.arc(p.x + 26 * z, p.y - 14 * z, 9 * z, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBoat(ctx, boat, camera, view) {
  const p = worldToScreen(camera, view, boat.x, boat.y + (boat.bob || 0));
  const z = camera.zoom;
  ctx.fillStyle = '#7a4a2b';
  ctx.beginPath();
  ctx.moveTo(p.x - 52 * z, p.y);
  ctx.lineTo(p.x + 52 * z, p.y);
  ctx.lineTo(p.x + 34 * z, p.y + 26 * z);
  ctx.lineTo(p.x - 34 * z, p.y + 26 * z);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a3a22';
  ctx.lineWidth = 4 * z;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x, p.y - 88 * z);
  ctx.stroke();
  ctx.fillStyle = boat.sail;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y - 88 * z);
  ctx.lineTo(p.x + 44 * z, p.y - 8 * z);
  ctx.lineTo(p.x, p.y - 8 * z);
  ctx.closePath();
  ctx.fill();
}

// Day tint, rain and fireflies: the same vale at dawn, noon and dusk.
export function drawAtmosphere(ctx, view, clockMinutes, weather, time) {
  let tint = null;
  if (clockMinutes < 6.5 * 60 || clockMinutes > 20 * 60) tint = 'rgba(18,28,64,0.42)';
  else if (clockMinutes > 17 * 60) tint = 'rgba(255,138,61,0.20)';
  else if (clockMinutes < 8 * 60) tint = 'rgba(255,183,120,0.16)';
  if (tint) {
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, view.width, view.height);
  }
  if (weather.raining) {
    ctx.strokeStyle = 'rgba(200,225,245,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = ((i * 173 + time * 620) % (view.width + 80)) - 40;
      const y = ((i * 311 + time * 980) % (view.height + 60)) - 30;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(70,90,110,0.16)';
    ctx.fillRect(0, 0, view.width, view.height);
  }
  if (clockMinutes > 18.5 * 60 || clockMinutes < 6 * 60) {
    ctx.fillStyle = 'rgba(255,240,150,0.9)';
    for (let i = 0; i < 42; i++) {
      const x = (i * 257 + Math.sin(time * 0.7 + i * 2.1) * 60 + view.width) % view.width;
      const y = (i * 149 + Math.cos(time * 0.9 + i * 1.7) * 40 + view.height) % view.height;
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const vignette = ctx.createRadialGradient(view.width / 2, view.height / 2, view.height * 0.42, view.width / 2, view.height / 2, view.width * 0.72);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(20,26,18,0.30)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, view.width, view.height);
}

export { LANDMARKS };
