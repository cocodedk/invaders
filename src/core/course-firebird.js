import { TICK, ALIEN_R } from './kinds.js';
import { SPAWN_Y } from './course-kinds.js';
import { CLIMB_V } from './course-voice.js';
import { washAt, cutAlien } from './course-run.js';

// Your light's reward, the firebird (world 22, Leg 6): the heap that a kindle (course-kindle.js) turns into a bird when none flies yet,
// course.fire = { t, x, y, a, trail: [{ x, y }] } (plain data, hashed while it flies, state-hash.js), or null, beside course.ally; the two may fly at once.
//   t      s it has flown since it was kindled
//   x, y   where the bird is; a is its angle (rad) on the circle round the ship it is making for, a lap every ORBIT_SECS
//   trail  its last TRAIL_N places, one a tick, the newest last: a whole lap, the ring of fire round the glider
// The bird steers for its place on the circle (the ship's place plus ORBIT_R at the angle a) at no more than FIRE_V, so a pointer jump does not
// yank it (only the firebird is capped, never the ship, R68). For FIRE_SECS each place of the ring stops the enemy bullets it touches (a laser
// passes), cuts the air craft it touches (a hostile dragon's head and an elder's parts excepted: a phoenix's body included, which folds), and
// washes the ground (course-run.js washAt, which kindles ash). Every place cuts before any washes, so ash a cut leaves is kindled by the same ring.
// It never touches the ship. When FIRE_SECS is up it climbs off the top and is gone. No rng is drawn; it says no event of its own.
// A respawn drops it (course-check.js).

export const ORBIT_R = 150; // px: the ring's radius round the ship, clear of the ship's own disc
export const ORBIT_SECS = 1.2; // s a lap takes
export const ORBIT_W = (2 * Math.PI) / ORBIT_SECS; // rad/s
export const FIRE_V = 1.5 * ORBIT_R * ORBIT_W; // px/s: the bird's top speed, over the lap's own so it keeps up while the ship stands, under a jump's
export const TRAIL_N = Math.round(ORBIT_SECS / TICK); // places in the ring: a lap's
export const FIRE_SECS = 5; // s it flies with you
const REACH = ALIEN_R;

// The heap kindled at (x, y) becomes the firebird, unless one flies. Returns whether it did.
export function lightFire(world, x, y) {
  const { course, ship } = world;
  if (course.fire) return false;
  course.fire = { t: 0, x, y, a: Math.atan2(y - ship.y, x - ship.x), trail: [{ x, y }] };
  return true;
}

const touches = (p, x, y, r) => (p.x - x) ** 2 + (p.y - y) ** 2 <= (REACH + r) ** 2;
const spared = (a) => a.elder === true || (a.path === 'dragon' && a.i === 0);

// What the place p stops and cuts this tick.
function cut(world, p) {
  for (const b of world.bullets) {
    if (b.life <= 0 || b.pattern === 'laser' || !touches(p, b.x, b.y, b.r)) continue;
    b.life = 0;
    b.near = true;
  }
  for (const a of world.aliens) if (a.hp > 0 && !spared(a) && touches(p, a.x, a.y, ALIEN_R)) cutAlien(world, a);
}

// One tick of the firebird, `dt` the real time (it is the player's): it steers, the ring follows, then the ring cuts and stops, then washes.
export function stepFire(world, dt) {
  const { course, ship } = world;
  const fire = course.fire;
  if (!fire) return;
  fire.t += dt;
  const flying = fire.t < FIRE_SECS;
  let to;
  if (flying) {
    fire.a += ORBIT_W * dt;
    to = { x: ship.x + ORBIT_R * Math.cos(fire.a), y: ship.y + ORBIT_R * Math.sin(fire.a) };
  } else to = { x: fire.x, y: fire.y - CLIMB_V * dt };
  const [dx, dy] = [to.x - fire.x, to.y - fire.y];
  const k = Math.min(1, ((flying ? FIRE_V : CLIMB_V) * dt) / (Math.hypot(dx, dy) || 1));
  fire.x += dx * k;
  fire.y += dy * k;
  fire.trail.push({ x: fire.x, y: fire.y });
  if (fire.trail.length > TRAIL_N) fire.trail.shift();
  if (!flying) {
    fire.trail.length = 0; // the ring is out
    if (fire.y <= SPAWN_Y) course.fire = null;
    return;
  }
  for (const p of fire.trail) cut(world, p);
  for (const p of fire.trail) washAt(world, p);
}
