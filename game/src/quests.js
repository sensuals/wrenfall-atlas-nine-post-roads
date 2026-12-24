// The nine letters: one concrete job per road, each naming its sender, its
// keeper, what is inside the envelope and what the vale pays for the ride.

import { landmarkById, nearestNode, planRoute } from './world.js';

export const LETTERS = [
  { to: 'market', item: 'a saffron order', from: 'Postmistress Alba', pay: 18, note: 'Fenwick needs saffron before the bun ovens cool.' },
  { to: 'windmill', item: 'a new sailcloth pattern', from: 'Baker Fenwick', pay: 22, note: 'Sanna\u2019s torn sail can be mended by Friday.' },
  { to: 'lighthouse', item: 'the tide chart', from: 'Miller Sanna', pay: 30, note: 'Odile lights the beam by these numbers.' },
  { to: 'harbor', item: 'a ferry licence', from: 'Keeper Odile', pay: 24, note: 'Cobb may carry passengers again at dawn.' },
  { to: 'orchard', item: 'a pear-grafting knife', from: 'Ferryman Cobb', pay: 28, note: 'Perrin has waited a whole season for this blade.' },
  { to: 'ruins', item: 'a rubbing of the cloister bell', from: 'Orchardist Perrin', pay: 34, note: 'Sister Marrow will know if the bell still rings true.' },
  { to: 'observatory', item: 'a star atlas page', from: 'Sister Marrow', pay: 42, note: 'Vale charts a comet nobody else has seen.' },
  { to: 'station', item: 'the golden-hour timetable', from: 'Astronomer Vale', pay: 38, note: 'Ivo sets the station clock by this page.' },
  { to: 'posthouse', item: 'nine signed receipts', from: 'Stationmaster Ivo', pay: 60, note: 'Bring the vale\u2019s thanks home to Alba.' },
];

export function createQuestState() {
  return {
    index: 0,
    delivered: [],
    coins: 0,
    startedAt: 0,
    finishedAt: null,
    route: [],
    routeTarget: null,
  };
}

export function currentLetter(quest) {
  return LETTERS[quest.index] || null;
}

export function questHeadline(quest) {
  const letter = currentLetter(quest);
  if (!letter) return 'All nine letters delivered — the vale is yours to roam';
  const place = landmarkById(letter.to);
  return `Deliver ${letter.item} to ${place.name}`;
}

export function questDetail(quest) {
  const letter = currentLetter(quest);
  if (!letter) return 'Free roam: light the twelve cairns and find the forty lost stamps.';
  const place = landmarkById(letter.to);
  return `From ${letter.from} · sign with ${place.keeper} · pays ${letter.pay} coins`;
}

// Re-plan the gold route from wherever the rider stands to the letter's door.
export function refreshRoute(quest, player) {
  const letter = currentLetter(quest);
  if (!letter) {
    quest.route = [];
    quest.routeTarget = null;
    return quest.route;
  }
  const from = nearestNode(player.x, player.y);
  const legs = planRoute(from, letter.to);
  const place = landmarkById(letter.to);
  quest.route = [{ x: player.x, y: player.y }, ...legs, { x: place.x, y: place.y }];
  quest.routeTarget = letter.to;
  return quest.route;
}

export function routeDistance(route) {
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    total += Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y);
  }
  return total;
}

// Walking into the keeper's circle with the right letter signs the receipt,
// pays the coins, and hands over the next envelope in the chain.
export function tryDeliver(quest, player, clockMinutes) {
  const letter = currentLetter(quest);
  if (!letter) return null;
  const place = landmarkById(letter.to);
  if (Math.hypot(player.x - place.x, player.y - place.y) > 150) return null;
  const swiftBonus = clockMinutes < 17 * 60 ? 6 : 0;
  quest.delivered.push(letter.to);
  quest.coins += letter.pay + swiftBonus;
  quest.index += 1;
  if (quest.index >= LETTERS.length) quest.finishedAt = clockMinutes;
  refreshRoute(quest, player);
  return {
    place,
    letter,
    paid: letter.pay + swiftBonus,
    swiftBonus,
    next: currentLetter(quest),
    done: quest.index >= LETTERS.length,
  };
}

export function formatClock(minutes) {
  const h = Math.floor(minutes / 60) % 24;
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dayPhase(minutes) {
  if (minutes < 6 * 60) return 'night';
  if (minutes < 8 * 60) return 'dawn';
  if (minutes < 16.5 * 60) return 'day';
  if (minutes < 19 * 60) return 'golden hour';
  if (minutes < 20.5 * 60) return 'dusk';
  return 'night';
}
