import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIVES } from '../../src/core/ship.js';
import { RESPAWN_DELAY } from '../../src/core/course-check.js';
import { lastHoldBroken, HOLD_FLIGHTS_MAX } from '../../src/core/course-hold.js';
import { FLOCK_N } from '../../src/core/course-flock.js';
import { BIRD_HP, birdPos, isBirdHold } from '../../src/core/course-bird.js';
import { stateHash } from '../../src/core/state-hash.js';
import { TICK, step, seconds, ofType, bulletOnShip } from './world-kit.js';
import { flight, until, FAST, HOLD_PERIOD, WAIT, kite, hold, stopOf, legLength, legStanding } from './course-kit.js';

// The gateless bird hold (world 22, Leg 7): a hold with `elder: 'bird'` and no gates stops the scroll, brings the bird and breaks when its body falls.
const STARTS = ['seed', 'line', 'lasso', 'brush', 'voice', 'light']; // the six abilities
const FLOCK = kite(0, { path: 'flock' });
const birdHold = (o = {}) => hold({ elder: 'bird', targets: [], flights: [kite(0), kite(1, { x: 1400 })], ...o });
const bodies = (w) => w.aliens.filter((a) => a.path === 'bird' && a.i === 0);
const body = (w) => bodies(w)[0];
const others = (w) => w.aliens.filter((a) => a.path !== 'bird' && a.hp > 0);
const groups = (w, path) => new Set(w.aliens.filter((a) => a.path === path && a.hp > 0).map((a) => a.group)).size;
const fightOf = (e = birdHold(), opts = {}) => {
  const w = legStanding([e], { starts: STARTS, ...opts });
  w.ship.invuln = Infinity;
  w.ship.cooldown = Infinity;
  return w;
};
const lastLife = (w) => Object.assign(w.ship, { lives: 1, invuln: 0 });

test('the scroll stops within a tick of the line, and one bird body comes, whole, at the top of its fall', () => {
  const e = birdHold();
  assert.ok(isBirdHold(e) && !isBirdHold(hold()) && !isBirdHold(hold({ elder: true })));
  const w = flight([e], { speed: FAST, length: legLength(e) });
  assert.ok(until(w, () => w.course.held), 'the scroll stops with no gate');
  assert.ok(w.course.dist >= stopOf(e) && w.course.dist - FAST * TICK < stopOf(e));
  assert.equal(bodies(w).length, 1);
  assert.deepEqual([body(w).hp, body(w).x, body(w).y, body(w).elder], [BIRD_HP, birdPos(0).x, birdPos(0).y, true]);
  const { dist } = w.course;
  step(w, WAIT);
  assert.equal(w.course.dist, dist, 'and stands still while the bird lives');
  assert.equal(bodies(w).length, 1, 'one bird, never another');
});

test('lastHoldBroken is false from the entry coming up to the fall, then true', () => {
  const e = birdHold();
  const w = flight([e], { speed: FAST, length: legLength(e) });
  assert.ok(until(w, () => w.course.next > 0));
  assert.equal(lastHoldBroken(w), false, 'the entry has come up, no bird yet');
  assert.ok(until(w, () => w.course.held));
  assert.equal(lastHoldBroken(w), false, 'the bird flies');
  body(w).hp = 0;
  step(w);
  assert.equal(lastHoldBroken(w), true, 'it fell');
});

test('the body at hp 0 breaks the hold once, sets felled, washes the sky, and the scroll runs END_RUN more and clears', () => {
  const e = birdHold();
  const w = fightOf(e);
  seconds(w, HOLD_PERIOD);
  assert.ok(others(w).length > 0);
  assert.equal(w.course.felled, undefined);
  body(w).hp = 0;
  step(w);
  assert.equal(ofType(w.events, 'holdBreak').length, 1);
  assert.deepEqual([w.course.felled, w.course.held, w.aliens.length, w.bullets.length], [true, null, 0, 0]);
  const felled = stateHash(w);
  delete w.course.felled;
  assert.notEqual(stateHash(w), felled, 'felled is in the hash once set');
  w.course.felled = true;
  assert.ok(until(w, () => w.state === 'cleared'));
  assert.ok(w.course.dist >= legLength(e) && w.course.dist - FAST * TICK < legLength(e));
  assert.equal(ofType(w.events, 'holdBreak').length, 1, 'never again');
});

test('the hold\'s flights keep coming while the body lives', () => {
  const w = fightOf();
  assert.ok(until(w, () => others(w).length >= 2, Math.ceil(HOLD_PERIOD / TICK)), 'both flights came');
  assert.ok(body(w).hp > 0);
  for (const a of others(w)) a.hp = 0;
  step(w);
  assert.ok(until(w, () => others(w).length > 0, Math.ceil((HOLD_PERIOD * 2) / TICK)), 'and come again');
});

test('a flock flight counts as one flight, and the bird as one, within HOLD_FLIGHTS_MAX', () => {
  const three = fightOf(birdHold({ flights: [FLOCK, FLOCK, FLOCK] }));
  step(three);
  assert.equal(groups(three, 'flock'), 3, `three flocks of ${FLOCK_N} motes all came`);
  const many = fightOf(birdHold({ flights: Array(HOLD_FLIGHTS_MAX + 1).fill(FLOCK) }));
  step(many);
  assert.equal(groups(many, 'flock'), HOLD_FLIGHTS_MAX - 1, 'the bird takes one place');
});

test('a flock whose head mote is dead still counts as one flight', () => {
  const w = fightOf(birdHold({ flights: Array(HOLD_FLIGHTS_MAX + 1).fill(FLOCK) }));
  step(w);
  const full = groups(w, 'flock');
  assert.equal(full, HOLD_FLIGHTS_MAX - 1);
  for (const a of w.aliens) if (a.path === 'flock' && a.i === 0) a.hp = 0;
  assert.ok(w.aliens.some((a) => a.path === 'flock' && a.hp > 0), 'the rest of each flock lives');
  seconds(w, HOLD_PERIOD);
  assert.equal(groups(w, 'flock'), full, 'no flight came past the cap');
});

test('a death mid-fight takes the leg back to its start after RESPAWN_DELAY, and the hold stops again whole', () => {
  const e = birdHold();
  const w = fightOf(e);
  w.score = 1234;
  body(w).hp = BIRD_HP - 1;
  lastLife(w);
  bulletOnShip(w);
  step(w);
  assert.equal(w.ship.alive, false);
  seconds(w, RESPAWN_DELAY);
  assert.equal(ofType(w.events, 'respawn').length, 1);
  assert.deepEqual([w.course.dist, w.score, w.ship.lives, w.course.abilities, w.course.held], [0, 0, LIVES, STARTS, null]);
  assert.equal(bodies(w).length, 0);
  assert.equal(lastHoldBroken(w), false);
  assert.ok(until(w, () => w.course.held));
  assert.equal(bodies(w).length, 1);
  assert.equal(body(w).hp, BIRD_HP, 'the bird is whole again');
});

test('a death on the tick of the break clears, with no respawn', () => {
  const e = birdHold();
  const w = fightOf(e);
  body(w).hp = 0;
  lastLife(w);
  bulletOnShip(w);
  step(w);
  assert.deepEqual([w.ship.alive, w.course.felled, w.course.respawn], [false, true, null]);
  assert.ok(until(w, () => w.state === 'cleared'));
  assert.deepEqual([ofType(w.events, 'respawn').length, ofType(w.events, 'cleared').length], [0, 1]);
});
