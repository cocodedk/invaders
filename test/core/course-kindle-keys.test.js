import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelById } from '../../src/core/levels.js';
import { stepWorld, createWorld } from '../../src/core/world.js';
import { IDLE } from '../../src/core/input-codec.js';
import { SHIP_SPEED, FREE_ZONE } from '../../src/core/ship.js';
import { phoenix } from '../../src/core/levels-8-kit.js';
import { ASH_FLOOR_Y } from '../../src/core/course-ash.js';
import { flight } from './course-kit.js';
import { TICK } from './world-kit.js';

// The kindle measure (world 22, Leg 6) at the leg's own speed with the gun on: a lone phoenix is downed from below, then a loop is drawn round a
// centre led ahead of the heap (the heap drifts to ASH_FLOOR_Y and waits). Each start is a way in: how far under the body the gun waits, the loop's
// radius, how far ahead its centre is led (s of scroll) and how long the ship waits before it flies in. Keys fly dx, dy; the pointer a target.
const LEVEL = levelById('w22-6');
const SPEED = LEVEL.course.speed;
const STARTS = ['seed', 'line', 'lasso', 'brush', 'voice', 'light'];
const UNDER = [250, 300]; // px below the body the gun waits
const RADII = [130, 150]; // px: the loop's radius
const LEADS = [0.6, 1, 1.4]; // s of scroll the centre is led ahead of the heap
const DELAYS = [0, 0.5]; // s the ship waits after the fold
export const KINDLE_STARTS = UNDER.length * RADII.length * LEADS.length * DELAYS.length; // runs a mode makes
export const KEYS_MIN = 18; // of KINDLE_STARTS, the ship unhurtable after the fold
export const POINTER_MIN = 23; // of KINDLE_STARTS, the ship hurtable throughout
const DEAD_ZONE = 6; // px a key waits inside before it stops steering
const FLY = SHIP_SPEED * TICK;
const LAP_MAX = 400; // ticks a loop may take
const WALK_MAX = 300; // ticks the way in may take
const HUNT_MAX = 1200; // ticks the gun may take to down the bird

const sgn = (v) => (Math.abs(v) < DEAD_ZONE ? 0 : Math.sign(v));
function steer(w, to, mode, fire = false) {
  if (mode === 'keys') return { ...IDLE, dx: sgn(to.x - w.ship.x), dy: sgn(to.y - w.ship.y), fire };
  const s = w.ship;
  const d = Math.hypot(to.x - s.x, to.y - s.y);
  const k = Math.min(1, (2 * FLY) / (d || 1));
  return { ...IDLE, fire, target: { x: Math.round(s.x + (to.x - s.x) * k), y: Math.round(s.y + (to.y - s.y) * k) } };
}

function run(mode, under, radius, lead, delay) {
  const w = flight([phoenix(0, 960)], { speed: SPEED, d: LEVEL.d, fireMult: 1, starts: STARTS, length: 60000 });
  w.scale.fireMult = createWorld(LEVEL).scale.fireMult;
  const bag = [];
  const go = (input) => { stepWorld(w, TICK, input); bag.push(...w.events.splice(0)); };
  go(IDLE);
  const body = w.aliens.find((a) => a.path === 'phoenix' && a.i === 0);
  for (let i = 0; i < HUNT_MAX && body.hp > 0; i++) go(steer(w, { x: body.x, y: Math.min(FREE_ZONE.y1, body.y + under) }, mode, true));
  const heap = w.course.ground.find((g) => g.kind === 'ash' && g.hp > 0);
  if (!heap) return 'no heap';
  if (mode === 'keys') w.ship.invuln = Infinity;
  for (let i = 0; i < Math.round(delay / TICK); i++) go(steer(w, w.ship, mode));
  const c = { x: heap.x, y: Math.min(heap.y + SPEED * lead, ASH_FLOOR_Y) };
  const at = (a) => ({ x: c.x + radius * Math.cos(a), y: c.y + radius * Math.sin(a) });
  let a = Math.atan2(w.ship.y - c.y, w.ship.x - c.x);
  for (let g = 0; g < WALK_MAX && Math.hypot(w.ship.x - at(a).x, w.ship.y - at(a).y) > 10; g++) go(steer(w, at(a), mode));
  const da = ((mode === 'keys' ? 1 : 2) * FLY) / radius;
  const n0 = bag.length;
  for (let k = 0; k < LAP_MAX; k++) {
    if (bag.slice(n0).some((e) => e.type === 'kindle' || e.type === 'phoenixRise')) break;
    if (!w.course.ground.includes(heap) || heap.hp <= 0) break;
    a += da;
    go(steer(w, at(a), mode));
  }
  return bag.slice(n0).some((e) => e.type === 'kindle') ? 'kindle' : 'miss';
}

function measure(mode) {
  const out = [];
  for (const under of UNDER) for (const r of RADII) for (const lead of LEADS) for (const delay of DELAYS) out.push(run(mode, under, r, lead, delay));
  return out;
}

test('the measure has KINDLE_STARTS starts, and keys and pointer each kindle a heap that waits on the floor', () => {
  const keys = measure('keys');
  const ptr = measure('ptr');
  assert.equal(keys.length, KINDLE_STARTS);
  assert.equal(KINDLE_STARTS, UNDER.length * RADII.length * LEADS.length * DELAYS.length, 'one start per combination of the parts');
  const n = (list) => list.filter((r) => r === 'kindle').length;
  assert.ok(n(ptr) >= POINTER_MIN, 'pointer ' + n(ptr) + ' of ' + KINDLE_STARTS + ': ' + ptr);
  assert.ok(n(keys) >= KEYS_MIN, 'keys ' + n(keys) + ' of ' + KINDLE_STARTS + ': ' + keys);
});
