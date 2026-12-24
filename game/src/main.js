// Wrenfall Atlas — Nine Post Roads. A complete open-world courier game:
// nine letters, nine landmarks, one coastal vale crossed on foot or by
// red post-bike, with a labelled atlas, gold road routes, keepers who sign
// receipts, stamps and cairns off the roads, weather and a turning day.

import { LANDMARKS, growScenery, landmarkById, scatterCollectibles } from './world.js';
import { LETTERS, createQuestState, refreshRoute, tryDeliver } from './quests.js';
import { createBike, createPlayer, stepPlayer, toggleMount, whistleBike } from './player.js';
import { createKeepers, createVillagers, createWildlife, nearestTalker, stepNpcs } from './npcs.js';
import {
  createTerrainCanvas, drawAtmosphere, drawBike, drawBoat, drawHouse,
  drawLandmark, drawPerson, drawRoute, drawSheep, drawTerrain, drawTree,
  screenToWorld, worldToScreen,
} from './render.js';
import {
  drawAtlas, drawControlsBar, drawDialogue, drawEnding, drawHelp,
  drawMinimap, drawQuestCard, drawStatusStrip, drawToast,
} from './hud.js';
import { bikeBell, createAudio, deliveryChime, stampSparkle, startAudio, stepMusic, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

export function createGameState() {
  const player = createPlayer();
  const quest = createQuestState();
  const state = {
    player,
    bike: createBike(),
    quest,
    scenery: growScenery(),
    collectibles: scatterCollectibles(),
    keepers: createKeepers(),
    villagers: createVillagers(),
    wildlife: createWildlife(),
    terrain: createTerrainCanvas(),
    camera: { x: player.x, y: player.y, zoom: 0.62 },
    clock: 8 * 60,
    time: 0,
    weather: { raining: false },
    keys: new Set(),
    toast: null,
    dialogue: null,
    atlasOpen: false,
    helpOpen: false,
    paused: false,
    ended: false,
    audio: createAudio(),
    minimapBox: null,
  };
  refreshRoute(quest, player);
  return state;
}

const state = createGameState();
const view = { width: 1280, height: 720 };

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  view.width = window.innerWidth;
  view.height = window.innerHeight;
  canvas.width = Math.floor(view.width * ratio);
  canvas.height = Math.floor(view.height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function say(text, seconds = 4) {
  state.toast = { text, until: state.time + seconds };
  statusLine.textContent = text;
}

// Screenshot scenes are real game states: same renderer, same HUD, posed at
// four honest moments of a ride so the cover shows the whole promise.
export function poseShotScene(name) {
  const { player, quest } = state;
  if (name === 'cover') {
    quest.index = 2;
    quest.delivered = ['market', 'windmill'];
    quest.coins = 46;
    player.x = 1560;
    player.y = 2190;
    player.mounted = true;
    player.facing = Math.PI;
    state.bike.x = player.x;
    state.bike.y = player.y;
    state.clock = 16 * 60 + 40;
    state.camera = { x: 1330, y: 2180, zoom: 0.52 };
    say('The gold dots follow the bridge road to Gullwatch Lighthouse.', 999);
  } else if (name === 'atlas') {
    quest.index = 6;
    quest.delivered = ['market', 'windmill', 'lighthouse', 'harbor', 'orchard', 'ruins'];
    quest.coins = 198;
    player.x = 980;
    player.y = 2520;
    state.clock = 11 * 60 + 15;
    state.atlasOpen = true;
  } else if (name === 'market') {
    quest.index = 1;
    quest.delivered = ['market'];
    quest.coins = 24;
    player.x = 2050;
    player.y = 1810;
    player.facing = -Math.PI / 2;
    state.bike.x = 1945;
    state.bike.y = 1860;
    state.clock = 10 * 60 + 20;
    state.camera = { x: 2050, y: 1640, zoom: 0.7 };
    state.dialogue = { name: 'Baker Fenwick · Bramblewick Market', line: 'Saffron received, Wren. Sanna\u2019s sailcloth is next — mind the hill road.' };
    say('Delivered: a saffron order · +24 coins (swift bonus included)', 999);
  } else if (name === 'dusk') {
    quest.index = 3;
    quest.delivered = ['market', 'windmill', 'lighthouse'];
    quest.coins = 82;
    player.x = 760;
    player.y = 2460;
    player.mounted = true;
    player.facing = 0.5;
    state.bike.x = player.x;
    state.bike.y = player.y;
    state.clock = 19 * 60 + 20;
    state.camera = { x: 820, y: 2380, zoom: 0.66 };
    say('Dusk: Odile\u2019s beam turns over the bay. Harbor next.', 999);
  }
  refreshRoute(quest, player);
  state.time = 12.5;
}

if (shot) poseShotScene(shot);
else say('Morning, Wren. Alba has nine letters and the vale is waking up.', 6);

function inputVector() {
  const keys = state.keys;
  return {
    x: (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0),
    y: (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0),
    sprint: keys.has('shift'),
  };
}

function deliverHere() {
  const result = tryDeliver(state.quest, state.player, state.clock);
  if (!result) return false;
  deliveryChime(state.audio);
  state.dialogue = {
    name: `${result.place.keeper} · ${result.place.name}`,
    line: result.done
      ? 'Nine receipts signed. The vale will talk about this ride all winter.'
      : `Signed with thanks. Next: ${result.next.item} for ${landmarkById(result.next.to).name}.`,
  };
  say(`Delivered: ${result.letter.item} · +${result.paid} coins${result.swiftBonus ? ' (swift bonus included)' : ''}`, 6);
  if (result.done) state.ended = true;
  return true;
}

function talkHere() {
  if (deliverHere()) return;
  const person = nearestTalker(state.keepers, state.villagers, state.player);
  if (person) {
    state.dialogue = { name: person.name, line: person.line };
  } else {
    const letter = LETTERS[state.quest.index];
    if (letter) say(`The gold dots lead to ${landmarkById(letter.to).name}. E delivers at the keeper\u2019s door.`);
  }
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  startAudio(state.audio);
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (state.ended && key === 'enter') { state.ended = false; say('Free roam: the vale is yours, Wren.'); return; }
  if (state.ended && key === 't') { location.reload(); return; }
  if (key === 'm') state.atlasOpen = !state.atlasOpen;
  else if (key === 'h') state.helpOpen = !state.helpOpen;
  else if (key === 'escape') { state.atlasOpen = false; state.helpOpen = false; }
  else if (key === 'p') { state.paused = !state.paused; say(state.paused ? 'Paused. The vale holds its breath.' : 'Riding on.'); }
  else if (key === 'f') { say(toggleMount(state.player, state.bike)); bikeBell(state.audio); }
  else if (key === 'r') { say(whistleBike(state.player, state.bike)); bikeBell(state.audio); }
  else if (key === 'e') talkHere();
  else if (key === 'n') say(toggleMute(state.audio));
  state.keys.add(key);
});
window.addEventListener('keyup', (event) => state.keys.delete(event.key.toLowerCase()));

canvas.addEventListener('pointerdown', (event) => {
  startAudio(state.audio);
  const box = state.minimapBox;
  if (box && event.clientX >= box.x && event.clientX <= box.x + box.w && event.clientY >= box.y && event.clientY <= box.y + box.h) {
    state.player.waypoint = {
      x: ((event.clientX - box.x) / box.w) * 4800,
      y: ((event.clientY - box.y) / box.h) * 3200,
    };
  } else {
    state.player.waypoint = screenToWorld(state.camera, view, event.clientX, event.clientY);
  }
  say('Waypoint set. Wren takes the road toward the flag.', 2.5);
});
canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  state.camera.zoom = Math.max(0.34, Math.min(1.15, state.camera.zoom * (event.deltaY < 0 ? 1.09 : 0.92)));
}, { passive: false });

// Pickups and viewpoint cairns reward leaving the gold route.
function collectNearby() {
  const { player, collectibles } = state;
  for (const stamp of collectibles.stamps) {
    if (!stamp.taken && Math.hypot(stamp.x - player.x, stamp.y - player.y) < 58) {
      stamp.taken = true;
      state.quest.coins += 3;
      stampSparkle(state.audio);
      const found = collectibles.stamps.filter((s) => s.taken).length;
      say(`Lost stamp found (${found}/40) · +3 coins`, 3);
    }
  }
  for (const cairn of collectibles.cairns) {
    if (!cairn.lit && Math.hypot(cairn.x - player.x, cairn.y - player.y) < 82) {
      cairn.lit = true;
      state.quest.coins += 8;
      deliveryChime(state.audio);
      const lit = collectibles.cairns.filter((c) => c.lit).length;
      say(`Viewpoint cairn lit (${lit}/12) — the vale spreads out below · +8 coins`, 4);
    }
  }
}

export function stepGame(dt) {
  state.time += dt;
  state.clock = (state.clock + dt * 0.5) % (24 * 60);
  state.weather.raining = state.clock > 13 * 60 && state.clock < 14 * 60 + 10;
  if (!state.atlasOpen && !state.helpOpen && !state.ended) {
    stepPlayer(state.player, state.bike, inputVector(), dt, state.scenery, state.weather);
    collectNearby();
  }
  stepNpcs(state.keepers, state.villagers, state.wildlife, state.player, state.time, dt);
  const lookX = state.player.x + Math.cos(state.player.facing) * 90;
  const lookY = state.player.y + Math.sin(state.player.facing) * 60;
  state.camera.x += (lookX - state.camera.x) * Math.min(1, dt * 3.2);
  state.camera.y += (lookY - state.camera.y) * Math.min(1, dt * 3.2);
  if (Math.floor(state.time * 2) !== Math.floor((state.time - dt) * 2)) {
    refreshRoute(state.quest, state.player);
  }
  stepMusic(state.audio, state.time);
}

function drawCollectibles() {
  for (const stamp of state.collectibles.stamps) {
    if (stamp.taken) continue;
    const p = worldToScreen(state.camera, view, stamp.x, stamp.y);
    if (p.x < -40 || p.y < -40 || p.x > view.width + 40 || p.y > view.height + 40) continue;
    const pulse = 1 + Math.sin(state.time * 3 + stamp.tone * 9) * 0.18;
    ctx.fillStyle = '#ffd34d';
    ctx.strokeStyle = '#8a6a00';
    ctx.lineWidth = 2;
    ctx.save();
    ctx.translate(p.x, p.y - 12);
    ctx.rotate(Math.sin(state.time * 2 + stamp.tone * 7) * 0.25);
    ctx.scale(pulse, pulse);
    ctx.fillRect(-11, -8, 22, 16);
    ctx.strokeRect(-11, -8, 22, 16);
    ctx.beginPath();
    ctx.moveTo(-11, -8);
    ctx.lineTo(0, 1);
    ctx.lineTo(11, -8);
    ctx.stroke();
    ctx.restore();
  }
  for (const cairn of state.collectibles.cairns) {
    const p = worldToScreen(state.camera, view, cairn.x, cairn.y);
    if (p.x < -80 || p.y < -120 || p.x > view.width + 80 || p.y > view.height + 80) continue;
    ctx.fillStyle = '#8d8574';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - i * 13, 30 - i * 6, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (cairn.lit) {
      ctx.fillStyle = '#ffb84d';
      ctx.beginPath();
      ctx.arc(p.x, p.y - 58 + Math.sin(state.time * 6) * 2, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawWaypointAndTarget() {
  const { player, quest } = state;
  if (player.waypoint) {
    const p = worldToScreen(state.camera, view, player.waypoint.x, player.waypoint.y);
    ctx.strokeStyle = '#c33d2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x, p.y - 52);
    ctx.stroke();
    ctx.fillStyle = '#c33d2b';
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 52);
    ctx.lineTo(p.x + 34, p.y - 42);
    ctx.lineTo(p.x, p.y - 32);
    ctx.closePath();
    ctx.fill();
  }
  const letter = LETTERS[quest.index];
  if (letter) {
    const place = landmarkById(letter.to);
    const p = worldToScreen(state.camera, view, place.x, place.y);
    const bounce = Math.sin(state.time * 3.2) * 8;
    ctx.fillStyle = '#ffd34d';
    ctx.strokeStyle = '#2c2118';
    ctx.lineWidth = 2.5;
    ctx.fillRect(p.x - 26, p.y - 250 + bounce, 52, 36);
    ctx.strokeRect(p.x - 26, p.y - 250 + bounce, 52, 36);
    ctx.beginPath();
    ctx.moveTo(p.x - 26, p.y - 250 + bounce);
    ctx.lineTo(p.x, p.y - 228 + bounce);
    ctx.lineTo(p.x + 26, p.y - 250 + bounce);
    ctx.stroke();
    const near = Math.hypot(player.x - place.x, player.y - place.y) < 190;
    if (near) {
      ctx.font = '800 18px Georgia, serif';
      const label = `Press E — deliver to ${place.keeper}`;
      const w = ctx.measureText(label).width + 36;
      ctx.fillStyle = 'rgba(44,33,24,0.92)';
      ctx.beginPath();
      ctx.roundRect(p.x - w / 2, p.y - 206 + bounce, w, 38, 12);
      ctx.fill();
      ctx.fillStyle = '#faf3dc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, p.x, p.y - 187 + bounce);
    }
  }
}

export function drawGame() {
  drawTerrain(ctx, state.terrain, state.camera, view);
  drawRoute(ctx, state.quest.route, state.camera, view, state.time);
  drawCollectibles();

  // Everything standing in the vale, painted back to front by its feet.
  const standing = [];
  for (const house of state.scenery.houses) standing.push({ y: house.y, draw: () => drawHouse(ctx, house, state.camera, view) });
  for (const tree of state.scenery.trees) standing.push({ y: tree.y, draw: () => drawTree(ctx, tree, state.camera, view, state.time) });
  for (const place of LANDMARKS) standing.push({ y: place.y + 40, draw: () => drawLandmark(ctx, place, state.camera, view, state.time, state.clock) });
  for (const lamp of state.scenery.lamps) {
    standing.push({
      y: lamp.y,
      draw: () => {
        const p = worldToScreen(state.camera, view, lamp.x, lamp.y);
        if (p.x < -40 || p.y < -90 || p.x > view.width + 40 || p.y > view.height + 40) return;
        ctx.strokeStyle = '#3a2c20';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x, p.y - 46);
        ctx.stroke();
        ctx.fillStyle = state.clock > 17.5 * 60 || state.clock < 6.5 * 60 ? '#ffd34d' : '#e8e3d5';
        ctx.beginPath();
        ctx.arc(p.x, p.y - 52, 8, 0, Math.PI * 2);
        ctx.fill();
      },
    });
  }
  for (const sheep of state.wildlife.sheep) standing.push({ y: sheep.y, draw: () => drawSheep(ctx, sheep, state.camera, view, state.time) });
  for (const boat of state.wildlife.boats) standing.push({ y: boat.y, draw: () => drawBoat(ctx, boat, state.camera, view) });
  for (const keeper of state.keepers) {
    standing.push({
      y: keeper.y,
      draw: () => {
        const p = worldToScreen(state.camera, view, keeper.x, keeper.y);
        drawPerson(ctx, p.x, p.y, state.camera.zoom * 1.25, keeper.coat, 0, state.time * 1.4 + keeper.phase);
      },
    });
  }
  for (const villager of state.villagers) {
    standing.push({
      y: villager.y,
      draw: () => {
        const p = worldToScreen(state.camera, view, villager.x, villager.y);
        drawPerson(ctx, p.x, p.y, state.camera.zoom * 1.2, villager.coat, 0, state.time * 6 + villager.t * 30);
      },
    });
  }
  if (!state.player.mounted) {
    standing.push({ y: state.bike.y, draw: () => drawBike(ctx, state.bike, state.camera, view) });
    standing.push({
      y: state.player.y,
      draw: () => {
        const p = worldToScreen(state.camera, view, state.player.x, state.player.y);
        const walk = state.player.moving > 12 ? state.time * (state.player.moving / 26) : 0;
        drawPerson(ctx, p.x, p.y, state.camera.zoom * 1.45, '#c33d2b', state.player.facing, walk, true);
      },
    });
  } else {
    standing.push({ y: state.player.y, draw: () => drawBike(ctx, state.bike, state.camera, view, state.player, state.time) });
  }
  standing.sort((a, b) => a.y - b.y);
  for (const item of standing) item.draw();

  drawWaypointAndTarget();
  drawAtmosphere(ctx, view, state.clock, state.weather, state.time);
  drawQuestCard(ctx, state);
  state.minimapBox = drawMinimap(ctx, state, view);
  drawStatusStrip(ctx, state, view);
  drawControlsBar(ctx, view);
  drawDialogue(ctx, state.dialogue, view);
  drawToast(ctx, state.toast, view, state.time);
  if (state.atlasOpen) drawAtlas(ctx, state, view);
  if (state.helpOpen) drawHelp(ctx, view);
  if (state.ended) drawEnding(ctx, state, view);
  if (state.paused) {
    ctx.fillStyle = 'rgba(24,32,26,0.45)';
    ctx.fillRect(0, 0, view.width, view.height);
    ctx.font = '800 44px Georgia, serif';
    ctx.fillStyle = '#faf3dc';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to ride on', view.width / 2, view.height / 2);
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused && !shot) stepGame(dt);
  drawGame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
