import { test } from 'node:test';
import assert from 'node:assert/strict';
import { levelById } from '../../src/core/levels.js';
import { SHIP_SPEED, FREE_ZONE } from '../../src/core/ship.js';
import { hurtAlien } from '../../src/core/aliens.js';
import { phoenix } from '../../src/core/levels-8-kit.js';
import { ORBIT_R, FIRE_SECS } from '../../src/core/course-firebird.js';
import { RUN_HOPS } from '../../src/core/course-run.js';
import { stepWorld } from '../../src/core/world.js';
import { TICK, at, ofType } from './world-kit.js';
import { launched } from './course-kit.js';

// Your light at the leg's own speed (world 22, Leg 6), through stepWorld with the enemy's fire on: the ship flown by the pointer, a tick's
// reach at the keys' top speed. A phoenix is downed high and a loop drawn round its ash kindles it (the firebird); the firebird's ring cuts a
// second phoenix and kindles that ash, freed; and a coal that a phoenix lit is put out by a brush run.
const SPEED = levelById('w22-6').course.speed;
const FLY = SHIP_SPEED * TICK; // px the pointer moves the ship a tick
const STARTS = ['seed', 'line', 'lasso', 'brush', 'voice', 'light'];
const [X1, X2] = [700, 1250]; // the two phoenixes' columns
const LATE = 3; // s the second phoenix comes after the first: its fall meets the ring
const HIGH_Y = 250; // the first phoenix is downed when its body falls this far
const LOOP_R = 170; // px: the loop's radius, wide enough to hold a heap that the land has moved a little off its centre
const SECS = 20; // s any wait may take

const sky = (p) => ({ x: Math.min(Math.max(p.x, FREE_ZONE.x0), FREE_ZONE.x1), y: Math.min(Math.max(p.y, FREE_ZONE.y0), FREE_ZONE.y1) });
const along = (p, v, d) => ({ x: p.x + v.x * d, y: p.y + v.y * d });
const bodies = (w) => w.aliens.filter((a) => a.path === 'phoenix' && a.i === 0);

// The ship flown a tick at a time toward (x, y), the pointer no more than FLY ahead of it, the world's events gathered into `events`.
function tick(world, events, to) {
  const { ship } = world;
  const d = Math.hypot(to.x - ship.x, to.y - ship.y);
  const k = Math.min(1, FLY / (d || 1));
  stepWorld(world, TICK, at(ship.x + (to.x - ship.x) * k, ship.y + (to.y - ship.y) * k));
  events.push(...world.events.splice(0));
}
function fly(world, events, to) {
  while (Math.hypot(to.x - world.ship.x, to.y - world.ship.y) > 1) tick(world, events, to);
}

// A world of two phoenixes, the first downed high and a loop flown round its heap: the firebird flies.
function kindled() {
  const world = launched([phoenix(0, X1), phoenix(SPEED * LATE, X2)], { speed: SPEED, starts: STARTS, fireMult: 1 });
  world.ship.invuln = Infinity;
  world.ship.cooldown = Infinity;
  const events = [];
  const first = bodies(world)[0];
  for (let i = 0; i < SECS * 60 && first.y < HIGH_Y; i++) tick(world, events, world.ship);
  hurtAlien(world, first, first.hp);
  tick(world, events, world.ship);
  const heap = world.course.ground.find((g) => g.kind === 'ash');
  assert.ok(heap, 'the fold left a heap');
  assert.equal(ofType(events, 'phoenixFold').length, 1);
  const lap = Math.ceil((2 * Math.PI * LOOP_R) / FLY); // ticks a lap takes; the loop closes as the lap ends
  // The loop starts on the side of its circle that faces the ship, so the way in does not cut across it. The land carries the heap down while the ship
  // flies in and round, so the circle is centred where the heap will be when the loop closes.
  const [x0, y0] = [world.ship.x, world.ship.y];
  let c = { x: heap.x, y: heap.y };
  let a0 = 0;
  for (let k = 0; k < 3; k++) {
    a0 = Math.atan2(y0 - c.y, x0 - c.x);
    const start = { x: c.x + LOOP_R * Math.cos(a0), y: c.y + LOOP_R * Math.sin(a0) };
    c = { x: heap.x, y: heap.y + SPEED * (Math.ceil(Math.hypot(start.x - x0, start.y - y0) / FLY) + lap) * TICK };
  }
  fly(world, events, { x: c.x + LOOP_R * Math.cos(a0), y: c.y + LOOP_R * Math.sin(a0) });
  for (let i = 1; i <= 2 * lap && !ofType(events, 'lasso').length; i++) {
    const a = a0 + (i / lap) * 2 * Math.PI;
    tick(world, events, { x: c.x + LOOP_R * Math.cos(a), y: c.y + LOOP_R * Math.sin(a) });
  }
  return { world, events, heap };
}

test('a phoenix downed high and a loop flown round its ash kindle it: the firebird flies, with the enemy firing', () => {
  const { world, events, heap } = kindled();
  assert.equal(ofType(events, 'lasso').length, 1, 'the loop closed');
  assert.deepEqual(ofType(events, 'kindle').map((e) => e.freed), [false]);
  assert.equal(heap.hp, 0);
  assert.equal(world.course.kindled, 1);
  assert.ok(world.course.fire, 'the firebird flies');
});

test('its ring cuts a second phoenix and kindles that ash, freed: no second ring', () => {
  const { world, events } = kindled();
  const fire = world.course.fire;
  for (let i = 0; i < SECS * 60 && world.course.fire === fire && ofType(events, 'kindle').length < 2; i++) {
    world.course.line.length = 0; // the ship flies without ink: the ring is the only thing here that cuts or washes
    const heap = world.course.ground.find((g) => g.kind === 'ash' && g.hp > 0);
    const second = bodies(world).find((a) => a.x0 === X2);
    const aim = second && second.hp > 0 ? second : heap; // the ring is a circle: the ship stands one radius off, so that it passes through what it means to cut
    tick(world, events, aim ? sky({ x: aim.x + ORBIT_R, y: aim.y }) : world.ship);
  }
  assert.ok(ofType(events, 'fire').some((e) => e.pattern === 'rain'), 'the second phoenix shed its ash');
  assert.equal(ofType(events, 'phoenixFold').length, 2, 'the ring folded the second bird');
  assert.equal(ofType(events, 'brushCut').length > 0, true);
  assert.deepEqual(ofType(events, 'kindle').map((e) => e.freed), [false, true]);
  assert.equal(world.course.kindled, 2);
  assert.equal(world.course.fire, fire, 'the same firebird, no second ring');
  assert.ok(fire.t < FIRE_SECS, 'within its flight');
});

// The stoop, the stroke and the loop (world 22, Leg 6): the ship parks, the phoenix locks on it and rears at the swoop's end. The ship then lays a stroke
// across the dive, which the diving body lights (the coal eats it toward the glider), and closes a small loop on the stroke's far end before the coal
// has come that far: the brush's colour runs back along the ink to meet it.
const PARK = { x: 1000, y: 800 }; // where the ship waits for the lock
const [HALF_NEAR, HALF_FAR, LOOP_LONG, LOOP_SHORT, CROSS] = [250, 450, 150, 100, 80]; // px: the stroke's reach either side of the dive, the loop's sides, and where the loop crosses the stroke (short of its end)

test('a coal that a phoenix lit is put out by the brush run of a loop: it never reaches the glider', () => {
  const world = launched([phoenix(0, X1)], { speed: SPEED, starts: STARTS.filter((s) => s !== 'light'), fireMult: 1 });
  world.ship.invuln = Infinity;
  world.ship.cooldown = Infinity;
  const events = [];
  const body = bodies(world)[0];
  for (let i = 0; i < SECS * 60 && !body.aim; i++) tick(world, events, PARK);
  const [from, aim] = [{ x: body.x, y: body.y }, body.aim];
  assert.deepEqual([aim.x, aim.y], [PARK.x, PARK.y], 'it locked on the parked ship');
  const len = Math.hypot(aim.x - from.x, aim.y - from.y);
  const dir = { x: (aim.x - from.x) / len, y: (aim.y - from.y) / len };
  const across = { x: dir.y, y: -dir.x }; // the stroke runs across the dive
  const q = { x: (from.x + aim.x) / 2, y: (from.y + aim.y) / 2 }; // the dive's middle
  const end = along(q, across, HALF_FAR);
  const cross = along(end, across, -CROSS);
  const lives = world.ship.lives;
  for (const p of [along(q, across, -HALF_NEAR), end, along(end, dir, LOOP_LONG), along(cross, dir, LOOP_LONG), along(cross, dir, -LOOP_SHORT)]) fly(world, events, p);
  assert.equal(ofType(events, 'lasso').length, 1, 'the loop closed on the stroke');
  assert.ok(ofType(events, 'singe').length > 0, 'the diving phoenix lit the ink');
  const inked = world.course.line.length;
  let ticks = 0;
  for (; ticks < SECS * 60 && !ofType(events, 'emberOut').length; ticks++) tick(world, events, world.ship);
  assert.equal(ofType(events, 'emberOut').length, 1, 'the brush run put the coal out');
  assert.ok(ticks <= Math.ceil(inked / RUN_HOPS) + 1, 'the colour met the coal head-on: far sooner than the coal could eat to the end of the ink');
  assert.equal(ofType(events, 'emberPen').length, 0);
  assert.ok(world.course.line.every((s) => s.c === undefined), 'no coal is left on the line');
  assert.equal(world.ship.lives, lives);
});
