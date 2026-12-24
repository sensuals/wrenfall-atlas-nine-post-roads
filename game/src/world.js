// Wrenfall Atlas world data: one coastal valley, nine post-road landmarks,
// a road graph the route planner walks, and seeded scenery that never moves.

export const WORLD = { width: 4800, height: 3200, name: 'Wrenfall Vale' };

// The nine places a letter must reach. x/y are world pixels; `kind` picks the
// building the renderer raises there, `keeper` is who signs for the letter.
export const LANDMARKS = [
  { id: 'posthouse', name: 'Wrenfall Post House', short: 'Post House', x: 2350, y: 2050, kind: 'posthouse', keeper: 'Postmistress Alba', roof: '#b8452e', blurb: 'Where every road in the vale begins.' },
  { id: 'market', name: 'Bramblewick Market', short: 'Market', x: 2050, y: 1650, kind: 'market', keeper: 'Baker Fenwick', roof: '#d97b29', blurb: 'Saffron buns, kettle drums and gossip.' },
  { id: 'lighthouse', name: 'Gullwatch Lighthouse', short: 'Lighthouse', x: 620, y: 2380, kind: 'lighthouse', keeper: 'Keeper Odile', roof: '#e8e3d5', blurb: 'Its beam sweeps the bay at dusk.' },
  { id: 'harbor', name: 'Saltmere Harbor', short: 'Harbor', x: 980, y: 2620, kind: 'harbor', keeper: 'Ferryman Cobb', roof: '#2e6f8e', blurb: 'Fishing boats ride the morning tide.' },
  { id: 'windmill', name: 'Tern Hill Windmill', short: 'Windmill', x: 1500, y: 980, kind: 'windmill', keeper: 'Miller Sanna', roof: '#8a5a33', blurb: 'Four sails grind the vale\u2019s wheat.' },
  { id: 'observatory', name: 'Cinderpeak Observatory', short: 'Observatory', x: 3950, y: 620, kind: 'observatory', keeper: 'Astronomer Vale', roof: '#4a4e7a', blurb: 'A brass dome above the pine line.' },
  { id: 'ruins', name: 'The Sunken Cloister', short: 'Cloister', x: 3300, y: 1500, kind: 'ruins', keeper: 'Sister Marrow', roof: '#7d7466', blurb: 'Old stones hum when the river is high.' },
  { id: 'orchard', name: 'Perrin Orchard', short: 'Orchard', x: 3150, y: 2350, kind: 'orchard', keeper: 'Orchardist Perrin', roof: '#5d8a3c', blurb: 'Pear rows run down to the marsh.' },
  { id: 'station', name: 'Kestrel Ford Station', short: 'Station', x: 4150, y: 2050, kind: 'station', keeper: 'Stationmaster Ivo', roof: '#6b3f5e', blurb: 'One train a day, always at golden hour.' },
];

export function landmarkById(id) {
  return LANDMARKS.find((place) => place.id === id);
}

// Road junctions that are not landmarks: bridges, fords and crossroads.
export const JUNCTIONS = [
  { id: 'westbridge', x: 1280, y: 2280 },
  { id: 'ford', x: 2750, y: 1880 },
  { id: 'northcross', x: 2350, y: 1120 },
  { id: 'eastcross', x: 3650, y: 1980 },
  { id: 'lakeshore', x: 1750, y: 2520 },
  { id: 'pinegate', x: 3350, y: 980 },
];

// Each road is a walked polyline. The route planner treats landmark and
// junction ids as graph nodes and these polylines as weighted edges.
export const ROADS = [
  { a: 'posthouse', b: 'market', pts: [[2350, 2050], [2220, 1880], [2120, 1760], [2050, 1650]] },
  { a: 'market', b: 'windmill', pts: [[2050, 1650], [1880, 1400], [1680, 1180], [1500, 980]] },
  { a: 'market', b: 'northcross', pts: [[2050, 1650], [2200, 1400], [2350, 1120]] },
  { a: 'northcross', b: 'pinegate', pts: [[2350, 1120], [2850, 1020], [3350, 980]] },
  { a: 'pinegate', b: 'observatory', pts: [[3350, 980], [3680, 800], [3950, 620]] },
  { a: 'pinegate', b: 'ruins', pts: [[3350, 980], [3320, 1240], [3300, 1500]] },
  { a: 'posthouse', b: 'ford', pts: [[2350, 2050], [2560, 1960], [2750, 1880]] },
  { a: 'ford', b: 'ruins', pts: [[2750, 1880], [3020, 1700], [3300, 1500]] },
  { a: 'ford', b: 'orchard', pts: [[2750, 1880], [2960, 2120], [3150, 2350]] },
  { a: 'orchard', b: 'eastcross', pts: [[3150, 2350], [3420, 2160], [3650, 1980]] },
  { a: 'eastcross', b: 'station', pts: [[3650, 1980], [3920, 2020], [4150, 2050]] },
  { a: 'eastcross', b: 'ruins', pts: [[3650, 1980], [3500, 1740], [3300, 1500]] },
  { a: 'posthouse', b: 'lakeshore', pts: [[2350, 2050], [2050, 2320], [1750, 2520]] },
  { a: 'lakeshore', b: 'westbridge', pts: [[1750, 2520], [1500, 2420], [1280, 2280]] },
  { a: 'westbridge', b: 'lighthouse', pts: [[1280, 2280], [940, 2340], [620, 2380]] },
  { a: 'westbridge', b: 'harbor', pts: [[1280, 2280], [1120, 2460], [980, 2620]] },
  { a: 'harbor', b: 'lighthouse', pts: [[980, 2620], [800, 2540], [620, 2380]] },
  { a: 'market', b: 'westbridge', pts: [[2050, 1650], [1720, 1900], [1450, 2120], [1280, 2280]] },
];

export function nodePosition(id) {
  const place = landmarkById(id) || JUNCTIONS.find((j) => j.id === id);
  return { x: place.x, y: place.y };
}

function roadLength(pts) {
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  }
  return total;
}

// Dijkstra over the post-road graph: returns the walked route as points, so
// the gold dotted line on screen follows real roads, bridges and fords.
export function planRoute(fromId, toId) {
  const dist = new Map([[fromId, 0]]);
  const prev = new Map();
  const open = new Set([fromId]);
  while (open.size) {
    let node = null;
    let best = Infinity;
    for (const id of open) if (dist.get(id) < best) { best = dist.get(id); node = id; }
    open.delete(node);
    if (node === toId) break;
    for (const road of ROADS) {
      const next = road.a === node ? road.b : road.b === node ? road.a : null;
      if (!next) continue;
      const alt = best + roadLength(road.pts);
      if (alt < (dist.get(next) ?? Infinity)) {
        dist.set(next, alt);
        prev.set(next, { from: node, road });
        open.add(next);
      }
    }
  }
  if (!prev.has(toId) && fromId !== toId) return [];
  const legs = [];
  let node = toId;
  while (node !== fromId) {
    const step = prev.get(node);
    const pts = step.road.a === step.from ? step.road.pts : [...step.road.pts].reverse();
    legs.unshift(pts);
    node = step.from;
  }
  const route = [];
  for (const pts of legs) {
    for (const [x, y] of pts) {
      const last = route[route.length - 1];
      if (!last || last.x !== x || last.y !== y) route.push({ x, y });
    }
  }
  return route;
}

export function nearestNode(x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const place of [...LANDMARKS, ...JUNCTIONS]) {
    const d = Math.hypot(place.x - x, place.y - y);
    if (d < bestDist) { bestDist = d; best = place.id; }
  }
  return best;
}

// Terrain is a handful of distance fields, so the minimap, the full map and
// the ground under your boots all describe the same vale.
export const RIVER = [[4300, 180], [3950, 620], [3600, 1050], [3300, 1500], [2980, 1780], [2750, 1880], [2400, 2240], [1980, 2480], [1500, 2620], [980, 2760], [420, 2920]];
export const LAKE = { x: 1680, y: 2720, rx: 430, ry: 250 };
export const SEA_EDGE = 430; // west of this wobbling line is open sea

export function seaLineY(y) {
  return SEA_EDGE + Math.sin(y / 420) * 130 + Math.sin(y / 137) * 42;
}

export function distanceToRiver(x, y) {
  let best = Infinity;
  for (let i = 1; i < RIVER.length; i++) {
    const [ax, ay] = RIVER[i - 1];
    const [bx, by] = RIVER[i];
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - (ax + dx * t), y - (ay + dy * t)));
  }
  return best;
}

export function isWater(x, y) {
  if (x < seaLineY(y)) return true;
  const lakeD = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (lakeD < 1) return true;
  if (y > 2960 + Math.sin(x / 520) * 90) return true; // south bay
  return distanceToRiver(x, y) < 46;
}

export function biomeAt(x, y) {
  if (isWater(x, y)) return 'water';
  if (x < seaLineY(y) + 130 || y > 2830) return 'sand';
  if (y < 780 && x > 2900) return 'highland';
  if (x > 3000 && y < 1500) return 'pine';
  if (x > 2700 && y > 2400) return 'marsh';
  if (x < 1900 && y < 1450) return 'wheat';
  if (distanceToRiver(x, y) < 150) return 'meadow';
  return 'grass';
}

// Deterministic scenery: the same seed grows the same vale on every load,
// which is what makes the screenshots honest renders of the shipped game.
export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function growScenery() {
  const rand = seededRandom(20261224);
  const trees = [];
  const rocks = [];
  const flowers = [];
  const houses = [];
  const lamps = [];
  const fences = [];
  const nearRoad = (x, y, pad) => ROADS.some((road) => {
    for (let i = 1; i < road.pts.length; i++) {
      const [ax, ay] = road.pts[i - 1];
      const [bx, by] = road.pts[i];
      const dx = bx - ax;
      const dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
      if (Math.hypot(x - (ax + dx * t), y - (ay + dy * t)) < pad) return true;
    }
    return false;
  });
  const nearPlace = (x, y, pad) => LANDMARKS.some((p) => Math.hypot(p.x - x, p.y - y) < pad);

  for (let i = 0; i < 2600 && trees.length < 1150; i++) {
    const x = 120 + rand() * (WORLD.width - 240);
    const y = 120 + rand() * (WORLD.height - 240);
    const biome = biomeAt(x, y);
    if (biome === 'water' || biome === 'sand' || biome === 'wheat') continue;
    const density = biome === 'pine' ? 0.92 : biome === 'highland' ? 0.3 : biome === 'marsh' ? 0.35 : 0.55;
    if (rand() > density || nearRoad(x, y, 95) || nearPlace(x, y, 215)) continue;
    trees.push({ x, y, r: 26 + rand() * 30, pine: biome === 'pine' || biome === 'highland', tone: rand() });
  }
  for (let i = 0; i < 420; i++) {
    const x = 100 + rand() * (WORLD.width - 200);
    const y = 100 + rand() * (WORLD.height - 200);
    if (biomeAt(x, y) === 'water') continue;
    rocks.push({ x, y, r: 10 + rand() * 26, tone: rand() });
  }
  for (let i = 0; i < 1500; i++) {
    const x = 100 + rand() * (WORLD.width - 200);
    const y = 100 + rand() * (WORLD.height - 200);
    const biome = biomeAt(x, y);
    if (biome === 'water' || biome === 'sand' || biome === 'highland') continue;
    flowers.push({ x, y, tone: rand() });
  }
  // Cottages cluster around the market, the post house and the harbor.
  for (const town of ['market', 'posthouse', 'harbor', 'station', 'orchard']) {
    const center = landmarkById(town);
    const count = town === 'market' ? 26 : 15;
    for (let i = 0; i < count; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 190 + rand() * 330;
      const x = center.x + Math.cos(angle) * radius;
      const y = center.y + Math.sin(angle) * radius * 0.78;
      if (isWater(x, y) || nearRoad(x, y, 80) || nearPlace(x, y, 270)) continue;
      houses.push({ x, y, w: 74 + rand() * 52, tone: rand(), roof: ['#b8452e', '#d97b29', '#7a4a2b', '#2e6f8e', '#8a5a33'][Math.floor(rand() * 5)] });
    }
  }
  for (const road of ROADS) {
    for (let i = 1; i < road.pts.length; i++) {
      const [ax, ay] = road.pts[i - 1];
      const [bx, by] = road.pts[i];
      const steps = Math.max(1, Math.floor(Math.hypot(bx - ax, by - ay) / 260));
      for (let s = 1; s <= steps; s++) {
        lamps.push({ x: ax + ((bx - ax) * s) / (steps + 1) + 34, y: ay + ((by - ay) * s) / (steps + 1) - 20 });
      }
    }
  }
  for (let i = 0; i < 46; i++) {
    const x = 900 + rand() * 3200;
    const y = 700 + rand() * 2100;
    if (biomeAt(x, y) === 'water' || nearRoad(x, y, 120)) continue;
    fences.push({ x, y, len: 120 + rand() * 220, angle: rand() * Math.PI });
  }
  return { trees, rocks, flowers, houses, lamps, fences };
}

// Forty lost stamps glint off the roads; twelve cairns mark viewpoints.
export function scatterCollectibles() {
  const rand = seededRandom(777001);
  const stamps = [];
  while (stamps.length < 40) {
    const x = 240 + rand() * (WORLD.width - 480);
    const y = 240 + rand() * (WORLD.height - 480);
    if (isWater(x, y)) continue;
    stamps.push({ x, y, taken: false, tone: rand() });
  }
  const cairns = [
    [820, 1420], [1180, 720], [2050, 620], [2780, 560], [4380, 980], [4480, 1780],
    [3920, 2620], [2620, 2780], [1420, 2920], [560, 1780], [2380, 1420], [3520, 2380],
  ].map(([x, y]) => ({ x, y, lit: false }));
  return { stamps, cairns };
}
