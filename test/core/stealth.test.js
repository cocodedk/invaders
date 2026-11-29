import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEALTH_SECS, aimPoint } from '../../src/core/stealth.js';
import { STEALTH_MAX } from '../../src/core/kinds.js';
import { DIVE_LOCK, HANG_ARRIVE } from '../../src/core/course-air.js';
import { DRAGON_LOCK, coilCentre } from '../../src/core/course-dragon.js';
import { LOCK_T, aimOf } from '../../src/core/course-phoenix.js';
import { LIVES } from '../../src/core/ship.js';
import { stepBullet } from '../../src/core/patterns-2.js';
import { input, step, seconds, drain, ofType, bulletOnShip, pickupOnShip } from './world-kit.js';
import { launched, air, turret, col, put } from './course-kit.js';
import { ENTRY as DRAGON } from './course-dragon-kit.js';

const TAP = input({ stealth: true });
const DECOY = { x: 300, y: 700 };
const FAR = { x: 1500, y: 400 };

// A world whose ship stands at DECOY, holds `charges` and is unhurtable.
function ready(spawns = [], charges = 1, opts = {}) {
  const world = launched(spawns, opts);
  Object.assign(world.ship, { ...DECOY, fromX: DECOY.x, fromY: DECOY.y, stealthCharges: charges, invuln: Infinity });
  return world;
}
// Tap, let go, then put the ship at FAR: the enemies now aim at DECOY, not at the ship.
function stealthed(spawns, opts) {
  const world = ready(spawns, 1, opts);
  step(world, 1, TAP);
  step(world);
  Object.assign(world.ship, { ...FAR, fromX: FAR.x, fromY: FAR.y });
  return world;
}
const bulletAim = (b) => Math.atan2(b.vy, b.vx);
const angle = (from, to) => Math.atan2(to.y - from.y, to.x - from.x);

test('a tap with a charge starts stealth for STEALTH_SECS, spends one and fixes the decoy where the ship was', () => {
  const world = ready();
  drain(world);
  step(world, 1, TAP);
  assert.equal(world.ship.stealth, STEALTH_SECS);
  assert.equal(world.ship.stealthCharges, 0);
  assert.deepEqual(world.ship.decoy, DECOY);
  assert.equal(ofType(drain(world), 'stealthOn').length, 1);
});

test('a tap with no charge does nothing', () => {
  const world = ready([], 0);
  step(world, 1, TAP);
  assert.equal(world.ship.stealth, 0);
  assert.equal(world.ship.decoy, null);
});

test('a tap while stealthed does nothing, and a held key is one tap', () => {
  const world = ready([], 2);
  step(world, 1, TAP);
  step(world, 5, TAP);
  assert.equal(world.ship.stealthCharges, 1);
  step(world);
  step(world, 1, TAP);
  assert.equal(world.ship.stealthCharges, 1);
});

test('stealth runs out after STEALTH_SECS: the decoy goes and stealthOff is said', () => {
  const world = ready();
  step(world, 1, TAP);
  drain(world);
  seconds(world, STEALTH_SECS + 0.1);
  assert.equal(world.ship.stealth, 0);
  assert.equal(world.ship.decoy, null);
  assert.equal(ofType(drain(world), 'stealthOff').length, 1);
});

test('aimPoint is the decoy while stealthed and the ship otherwise', () => {
  const world = ready();
  assert.equal(aimPoint(world), world.ship);
  step(world, 1, TAP);
  Object.assign(world.ship, FAR);
  assert.deepEqual(aimPoint(world), DECOY);
});

test('a catch adds a charge, up to STEALTH_MAX', () => {
  const world = ready([], STEALTH_MAX - 1);
  pickupOnShip(world, 'stealth');
  step(world);
  assert.equal(world.ship.stealthCharges, STEALTH_MAX);
  pickupOnShip(world, 'stealth');
  step(world);
  assert.equal(world.ship.stealthCharges, STEALTH_MAX);
});

// The first enemy bullet `go` makes, after `prep` has readied the world; its heading and where it came from.
function firstShot(world, prep) {
  world.bullets.length = 0;
  for (let i = 0; i < 20 && !world.bullets.length; i++) { prep(world); step(world); }
  assert.ok(world.bullets.length > 0, 'something fired');
  return world.bullets[0];
}
const aimsAt = (b, to) => Math.abs(bulletAim(b) - angle(b, to)) < 0.05;

test('a hang craft fires at the decoy while stealthed, at the ship otherwise', () => {
  const spawn = air({ path: 'hang', x: col(0.5), pattern: 'aimed' });
  const ready1 = (w) => { for (const a of w.aliens) { a.cool = 0; a.t = HANG_ARRIVE + 0.1; } };
  assert.ok(aimsAt(firstShot(stealthed([spawn]), ready1), DECOY));
  const plain = ready([spawn], 0);
  Object.assign(plain.ship, { ...FAR });
  assert.ok(aimsAt(firstShot(plain, ready1), FAR));
});

test('a dive locks on the decoy while stealthed, on the ship otherwise; one locked before stealth keeps its aim', () => {
  const spawn = air({ path: 'dive', x: col(0.5), pattern: 'aimed' });
  const world = stealthed([spawn]);
  seconds(world, DIVE_LOCK + 0.1);
  assert.equal(world.aliens[0].aim, DECOY.x);
  const plain = ready([spawn], 0);
  Object.assign(plain.ship, { x: FAR.x });
  seconds(plain, DIVE_LOCK + 0.1);
  assert.equal(plain.aliens[0].aim, FAR.x);
  const early = ready([spawn], 1);
  Object.assign(early.ship, { x: FAR.x });
  seconds(early, DIVE_LOCK + 0.1);
  step(early, 1, TAP);
  Object.assign(early.ship, { x: 100 });
  seconds(early, 0.5);
  assert.equal(early.aliens[0].aim, FAR.x);
});

test('a turret fires at the decoy while stealthed, at the ship otherwise', () => {
  const prep = (w) => { const g = w.course.ground[0]; put(w, g, 300); g.cool = 0; };
  assert.ok(aimsAt(firstShot(stealthed([turret(900, 50)]), prep), DECOY));
  const plain = ready([turret(900, 50)], 0);
  Object.assign(plain.ship, { ...FAR });
  assert.ok(aimsAt(firstShot(plain, prep), FAR));
});

test('a dragon coils round the decoy and breathes at it while stealthed', () => {
  const world = stealthed([DRAGON]);
  seconds(world, DRAGON_LOCK + 0.1);
  const head = world.aliens.find((a) => a.i === 0);
  assert.deepEqual(head.aim, coilCentre(DECOY));
  head.cool = 0;
  world.bullets.length = 0;
  step(world);
  const b = world.bullets.find((x) => x.breath);
  assert.ok(Math.abs(bulletAim(b) - angle(head, DECOY)) < 0.5);
});

test('a phoenix stoops at the decoy while stealthed', () => {
  const world = stealthed([{ kind: 'air', at: 0, role: 'u', path: 'phoenix', x: col(0.5), pattern: 'heavy' }]);
  seconds(world, LOCK_T + 0.2);
  const body = world.aliens.find((a) => a.aim);
  assert.deepEqual(body.aim, aimOf(DECOY));
});

test('a homing bullet steers to the decoy while stealthed, to the ship otherwise', () => {
  const world = ready();
  step(world, 1, TAP);
  Object.assign(world.ship, { x: 1500, y: 700 });
  const b = { pattern: 'homing', x: 900, y: 700, vx: 0, vy: -100, r: 8, life: 6, turn: Math.PI };
  const free = { ...b };
  stepBullet(b, 0.1, world);
  assert.ok(b.vx < 0, 'turns toward the decoy on the left');
  const plain = ready([], 0);
  Object.assign(plain.ship, { x: 1500, y: 700 });
  stepBullet(free, 0.1, plain);
  assert.ok(free.vx > 0, 'turns toward the ship on the right');
});

test('a bullet still hits a stealthed ship', () => {
  const world = ready();
  world.ship.invuln = 0;
  step(world, 1, TAP);
  bulletOnShip(world);
  step(world);
  assert.equal(world.ship.lives, LIVES - 1);
  assert.ok(world.hits >= 1);
});

test('a respawn ends stealth and keeps the charges', () => {
  const world = ready([], 2);
  world.ship.invuln = 0;
  step(world, 1, TAP);
  drain(world);
  world.ship.lives = 1;
  world.ship.invuln = 0;
  bulletOnShip(world);
  step(world);
  assert.equal(world.ship.alive, false);
  seconds(world, 5);
  assert.equal(world.ship.alive, true);
  assert.equal(world.ship.stealth, 0);
  assert.equal(world.ship.decoy, null);
  assert.equal(world.ship.stealthCharges, 1);
  assert.ok(ofType(drain(world), 'stealthOff').length >= 1);
});
