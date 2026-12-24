// The vale is lived in: keepers at their doors, villagers on their rounds,
// sheep that scatter, boats on the bay and one golden-hour train.

import { LANDMARKS } from './world.js';

const KEEPER_LINES = {
  posthouse: 'Nine letters, nine roads, one rider. That is the whole job, Wren.',
  market: 'Mind the kettle drums, and try a saffron bun on the house.',
  lighthouse: 'When my beam turns, the bay tells the truth.',
  harbor: 'Tide is turning. Best hour to cross to the lighthouse.',
  windmill: 'Four sails, one wind. The wheat does not care about hurry.',
  observatory: 'Come back at dusk. The dome opens and the vale goes quiet.',
  ruins: 'The cloister bell hums when the river runs high. Listen.',
  orchard: 'Pear rows, marsh mist, and the sweetest shortcut in the vale.',
  station: 'One train a day. Miss it and the vale keeps you another night.',
};

export function createKeepers() {
  return LANDMARKS.map((place, i) => ({
    id: place.id,
    name: place.keeper,
    x: place.x + 96,
    y: place.y + 74,
    homeX: place.x + 96,
    homeY: place.y + 74,
    phase: i * 1.7,
    coat: ['#b8452e', '#d97b29', '#e8e3d5', '#2e6f8e', '#8a5a33', '#4a4e7a', '#7d7466', '#5d8a3c', '#6b3f5e'][i],
    line: KEEPER_LINES[place.id],
  }));
}

export function createVillagers() {
  const rounds = [
    ['Moss', 2050, 1650, 2350, 2050, '#3c7a5d'],
    ['Pell', 2350, 2050, 2050, 1650, '#c25e7a'],
    ['Tamsin', 980, 2620, 1280, 2280, '#2e6f8e'],
    ['Rook', 3150, 2350, 2750, 1880, '#8a5a33'],
    ['Ivy', 1500, 980, 2050, 1650, '#5d8a3c'],
    ['Bram', 4150, 2050, 3650, 1980, '#6b3f5e'],
    ['Noor', 3300, 1500, 3350, 980, '#d97b29'],
    ['Cato', 620, 2380, 980, 2620, '#4a4e7a'],
  ];
  return rounds.map(([name, ax, ay, bx, by, coat], i) => ({
    name, ax, ay, bx, by, coat, t: (i % 4) / 4, dir: 1, x: ax, y: ay, speed: 0.008 + i * 0.0011,
    line: [
      'Roads are shorter when somebody is expecting you.',
      'Follow the gold dots. They never lie about bridges.',
      'Stamps glint off the roads, if your eyes are patient.',
      'The orchard shortcut smells of pears after rain.',
      'Windmill flour makes the market buns rise.',
      'Golden hour, one train, no exceptions.',
      'Cairns lit at dusk can be seen across the vale.',
      'Odile\u2019s beam swept my boat home last night.',
    ][i],
  }));
}

export function createWildlife() {
  const sheep = [];
  for (let i = 0; i < 26; i++) {
    sheep.push({
      x: 820 + (i % 7) * 120 + (i * 37) % 60,
      y: 1080 + Math.floor(i / 7) * 115 + (i * 53) % 50,
      phase: i * 2.3,
      fleeX: 0,
      fleeY: 0,
    });
  }
  const boats = [
    { x: 300, y: 2100, phase: 0, sail: '#f2ead8' },
    { x: 260, y: 2620, phase: 2.1, sail: '#e8b4a0' },
    { x: 1500, y: 2850, phase: 4.2, sail: '#f2ead8' },
  ];
  const birds = [];
  for (let i = 0; i < 18; i++) birds.push({ phase: i * 0.9, radius: 500 + (i % 5) * 220, height: 0.6 + (i % 3) * 0.2 });
  return { sheep, boats, birds };
}

// Villagers walk their rounds, keepers sway at their doors, sheep scatter
// from a fast rider and drift home, boats bob on the swell.
export function stepNpcs(keepers, villagers, wildlife, player, time, dt) {
  for (const keeper of keepers) {
    keeper.x = keeper.homeX + Math.sin(time * 0.5 + keeper.phase) * 26;
    keeper.y = keeper.homeY + Math.cos(time * 0.37 + keeper.phase) * 14;
  }
  for (const villager of villagers) {
    villager.t += villager.dir * villager.speed * dt * 10;
    if (villager.t > 1) { villager.t = 1; villager.dir = -1; }
    if (villager.t < 0) { villager.t = 0; villager.dir = 1; }
    villager.x = villager.ax + (villager.bx - villager.ax) * villager.t;
    villager.y = villager.ay + (villager.by - villager.ay) * villager.t + Math.sin(time * 2 + villager.t * 40) * 6;
  }
  for (const sheep of wildlife.sheep) {
    const dx = sheep.x - player.x;
    const dy = sheep.y - player.y;
    const d = Math.hypot(dx, dy);
    if (d < 190 && player.moving > 200) {
      sheep.fleeX += (dx / (d || 1)) * dt * 260;
      sheep.fleeY += (dy / (d || 1)) * dt * 260;
    }
    sheep.x += sheep.fleeX * dt + Math.sin(time * 0.4 + sheep.phase) * dt * 7;
    sheep.y += sheep.fleeY * dt + Math.cos(time * 0.33 + sheep.phase) * dt * 7;
    sheep.fleeX *= 0.92;
    sheep.fleeY *= 0.92;
  }
  for (const boat of wildlife.boats) {
    boat.x += Math.sin(time * 0.05 + boat.phase) * dt * 14;
    boat.bob = Math.sin(time * 0.9 + boat.phase) * 5;
  }
}

// E talks to whoever stands closest: keeper first, then a villager.
export function nearestTalker(keepers, villagers, player) {
  let best = null;
  let bestDist = 190;
  for (const person of [...keepers, ...villagers]) {
    const d = Math.hypot(person.x - player.x, person.y - player.y);
    if (d < bestDist) { bestDist = d; best = person; }
  }
  return best;
}
