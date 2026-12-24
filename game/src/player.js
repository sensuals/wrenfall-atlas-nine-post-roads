// Wren the post-rider: boots for the lanes, a red post-bike for the long
// roads, stamina for the hills, and a waypoint wherever the mouse clicks.

import { WORLD, isWater } from './world.js';

export const WALK_SPEED = 165;
export const SPRINT_SPEED = 255;
export const BIKE_SPEED = 430;

export function createPlayer() {
  return {
    x: 2350,
    y: 2180,
    vx: 0,
    vy: 0,
    facing: -Math.PI / 2,
    moving: 0,
    mounted: false,
    stamina: 1,
    waypoint: null,
    name: 'Wren, post-rider',
  };
}

export function createBike() {
  return { x: 2420, y: 2210, angle: -0.4, parked: true };
}

function blocked(x, y, scenery) {
  if (x < 60 || y < 60 || x > WORLD.width - 60 || y > WORLD.height - 60) return true;
  if (isWater(x, y)) {
    // Bridges and the ford are the dry crossings: near a road node is dry.
    const crossings = [[1280, 2280], [2750, 1880], [620, 2380], [980, 2620], [1750, 2520]];
    if (!crossings.some(([cx, cy]) => Math.hypot(cx - x, cy - y) < 210)) return true;
  }
  for (const house of scenery.houses) {
    if (Math.abs(house.x - x) < house.w * 0.42 && Math.abs(house.y - y) < 34) return true;
  }
  return false;
}

// One physics step. Keyboard vector wins; otherwise the rider walks or rides
// toward the clicked waypoint and stops inside its ring.
export function stepPlayer(player, bike, input, dt, scenery, weather) {
  let dx = input.x;
  let dy = input.y;
  if (dx === 0 && dy === 0 && player.waypoint) {
    const wx = player.waypoint.x - player.x;
    const wy = player.waypoint.y - player.y;
    const d = Math.hypot(wx, wy);
    if (d < 36) player.waypoint = null;
    else { dx = wx / d; dy = wy / d; }
  }
  const wantsSprint = input.sprint && !player.mounted && player.stamina > 0.04;
  let speed = player.mounted ? BIKE_SPEED : wantsSprint ? SPRINT_SPEED : WALK_SPEED;
  if (weather.raining) speed *= player.mounted ? 0.86 : 0.94;
  if (dx !== 0 || dy !== 0) {
    const len = Math.hypot(dx, dy);
    dx /= len;
    dy /= len;
    player.facing = Math.atan2(dy, dx);
    const ease = player.mounted ? 3.2 : 9;
    player.vx += (dx * speed - player.vx) * Math.min(1, ease * dt);
    player.vy += (dy * speed - player.vy) * Math.min(1, ease * dt);
    if (wantsSprint) player.stamina = Math.max(0, player.stamina - dt * 0.22);
  } else {
    const friction = player.mounted ? 1.6 : 8;
    player.vx -= player.vx * Math.min(1, friction * dt);
    player.vy -= player.vy * Math.min(1, friction * dt);
  }
  if (!wantsSprint) player.stamina = Math.min(1, player.stamina + dt * 0.16);

  const nextX = player.x + player.vx * dt;
  const nextY = player.y + player.vy * dt;
  if (!blocked(nextX, player.y, scenery)) player.x = nextX;
  else player.vx = 0;
  if (!blocked(player.x, nextY, scenery)) player.y = nextY;
  else player.vy = 0;

  player.moving = Math.hypot(player.vx, player.vy);
  if (player.mounted) {
    bike.x = player.x;
    bike.y = player.y;
    bike.angle = player.facing;
    bike.parked = false;
  }
  return player;
}

// F mounts or parks the bike. Whistling (R) rolls it back to the rider, so
// a bike left at the lighthouse never strands anyone at the observatory.
export function toggleMount(player, bike) {
  if (player.mounted) {
    player.mounted = false;
    bike.parked = true;
    bike.x = player.x + 44;
    bike.y = player.y + 18;
    return 'You park the post-bike and stretch your legs.';
  }
  if (Math.hypot(bike.x - player.x, bike.y - player.y) > 150) {
    return 'The post-bike is too far away — whistle with R to call it.';
  }
  player.mounted = true;
  player.waypoint = player.waypoint;
  return 'You swing onto the red post-bike. The long roads shrink.';
}

export function whistleBike(player, bike) {
  if (player.mounted) return 'You are already riding.';
  bike.x = player.x + 52;
  bike.y = player.y + 22;
  bike.parked = true;
  return 'A two-note whistle, and the post-bike rattles to your side.';
}
