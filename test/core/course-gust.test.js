import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stateHash } from '../../src/core/state-hash.js';
import { GUST_V_MAX, gustAt, stepGusts } from '../../src/core/course-gust.js';
import { SPAWN_Y } from '../../src/core/course-kinds.js';
import { TICK, IDLE, step, drain, ofType, bulletAt, shotAt } from './world-kit.js';
import { flight, air, col } from './course-kit.js';

// Gust lanes (course-gust.js): a lane [at, h, v] pushes enemy bullets sideways at v px/s, and nothing else.
const V = GUST_V_MAX / 2;
const LANE_AT = -600; // a lane that covers a good part of the screen at the start of play
const LANE_H = 800;
const lane = [LANE_AT, LANE_H, V];
const SPEED = 100;
const bottomOf = (w, at) => SPAWN_Y + w.course.dist - at; // a lane's lower edge, a screen row
const IN_Y = 300; // inside the lane, where the ship (y 620 and below) is not
const OUT_Y = 900; // below the lane's lower edge
const lit = (o = {}) => { const w = flight([], { speed: SPEED, gusts: [lane], ...o }); w.ship.invuln = Infinity; return w; };

test('GUST_V_MAX is the data rule\'s top speed, and a lane is read at its rows from the scroll', () => {
  const w = lit();
  assert.ok(bottomOf(w, LANE_AT) - LANE_H < IN_Y && IN_Y < bottomOf(w, LANE_AT) && bottomOf(w, LANE_AT) < OUT_Y, 'the rows sit as the tests mean');
  assert.equal(gustAt(w, IN_Y), V);
  assert.equal(gustAt(w, OUT_Y), 0);
  assert.equal(gustAt(w, bottomOf(w, LANE_AT) - LANE_H - 1), 0);
  const none = flight([], { speed: SPEED });
  assert.equal(gustAt(none, IN_Y), 0, 'a course without gusts has no lane');
});

test('an enemy bullet inside a lane moves v * slow sideways each tick; outside it, none', () => {
  const w = lit();
  bulletAt(w, 800, IN_Y);
  bulletAt(w, 800, OUT_Y);
  step(w, 10);
  assert.ok(Math.abs(w.bullets[0].x - (800 + V * TICK * 10)) < 1e-9, 'inside');
  assert.equal(w.bullets[1].x, 800, 'outside');
  const back = lit({ gusts: [[LANE_AT, LANE_H, -V]] });
  bulletAt(back, 800, IN_Y);
  step(back, 10);
  assert.ok(Math.abs(back.bullets[0].x - (800 - V * TICK * 10)) < 1e-9, 'a negative v blows left');
  const slowed = lit();
  bulletAt(slowed, 800, IN_Y);
  stepGusts(slowed, 0.5);
  assert.equal(slowed.bullets[0].x, 800 + V * 0.5, 'in enemy time');
});

test('a laser does not drift in a lane; neither do the ship, its shots, its ink or an air craft (Review Focus 5)', () => {
  const spawns = [air({ at: 0, path: 'hang', x: col(0.5), role: 'g' })];
  const opts = { speed: SPEED, starts: ['line'] };
  const w = flight(spawns, { ...opts, gusts: [lane] });
  const twin = flight(spawns, opts);
  for (const x of [w, twin]) {
    x.ship.invuln = Infinity;
    x.ship.y = IN_Y;
    x.shots.push({ pattern: 'shot', x: 700, y: IN_Y, vx: 0, vy: 0, r: 5, life: 5, dmg: 1 });
    x.course.line.push({ x1: 500, y1: IN_Y, x2: 600, y2: IN_Y, t: 0, w: 0, n: 1 });
  }
  const laser = { pattern: 'laser', x: 900, y: IN_Y, vx: 0, vy: 1, r: 10, life: 10, warn: 5 };
  w.bullets.push(laser);
  bulletAt(w, 800, IN_Y);
  step(w, 30);
  step(twin, 30);
  assert.equal(laser.x, 900, 'the beam stays');
  assert.ok(w.bullets.some((b) => b.pattern === 'aimed' && b.x > 800), 'the bullet drifted, so the lane was live');
  assert.deepEqual([w.ship.x, w.ship.y], [twin.ship.x, twin.ship.y]);
  assert.deepEqual(w.shots.map((s) => s.x), twin.shots.map((s) => s.x));
  assert.deepEqual(w.course.line, twin.course.line);
  assert.deepEqual(w.aliens.map((a) => [a.x, a.y]), twin.aliens.map((a) => [a.x, a.y]));
});

test('a course without gusts, or with lanes far down the course, hashes as it did', () => {
  const a = flight([air({ at: 0 })], { speed: SPEED });
  const b = flight([air({ at: 0 })], { speed: SPEED, gusts: [[1e6, 100, V]] });
  const c = flight([air({ at: 0 })], { speed: SPEED, gusts: [] });
  step(a, 60); step(b, 60); step(c, 60);
  assert.equal(stateHash(b), stateHash(a));
  assert.equal(stateHash(c), stateHash(a));
  assert.equal(Object.hasOwn(a.level.course, 'gusts'), false, 'no key');
});

test("one 'gustIn' { v } per lane, on the tick its front scrolls onto the screen, and none for a lane that is already there", () => {
  const FIRST = 400;
  const SECOND = 900;
  const w = flight([], { speed: SPEED, gusts: [[FIRST, 200, V], [SECOND, 200, -V], [LANE_AT, 100, V]] });
  const heard = [];
  while (w.course.dist < SECOND + 500) {
    step(w);
    for (const e of ofType(drain(w), 'gustIn')) heard.push([e.v, w.course.dist - SPAWN_Y >= (e.v > 0 ? FIRST : SECOND)]);
  }
  assert.deepEqual(heard, [[V, true], [-V, true]]);
});
