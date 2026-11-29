import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOCK_HALF_W, LOCK_SECS, LOCK_MAX_SECS, MISSILE_LOCKS, MISSILE_DMG } from '../../src/core/missiles.js';
import { MISSILES } from '../../src/core/kinds.js';
import { COOLDOWN } from '../../src/core/ship.js';
import { level, wave, playing, step, seconds, holdAlien, addAlien, input, drain, ofType, FIRE, TICK } from './world-kit.js';

// Guided missiles (world 22): under the 'missiles' power a tap of the lock key starts a sweep, the targets in the column over the ship lock
// one by one, and a second tap (or the cap, or the sweep's time) sends one missile at each. The gun fires as usual throughout.
const TAP = input({ lock: true });
const LOTS = 1000;
const SHIP = { x: 900, y: 950 };
const lv = () => level([wave({ rows: 1, cols: 1, roles: ['grunt'] })]);
const flying = (world) => world.shots.filter((s) => s.pattern === 'missile');

// A quiet world whose ship holds the missiles power and stands at SHIP; the aliens' ids and hp are theirs to give.
function armed() {
  const world = playing(lv());
  Object.assign(world.ship, { ...SHIP, fromX: SHIP.x, fromY: SHIP.y, invuln: Infinity, power: { kind: MISSILES, left: 600 } });
  return world;
}
// `n` aliens in the lock column, one above the next, the nearest first.
function column(world, n, hp = LOTS) {
  const list = [holdAlien(world, SHIP.x, 700, hp)];
  for (let i = 1; i < n; i++) list.push(addAlien(world, SHIP.x + (i % 2) * 20, 700 - i * 50, { hp }));
  return list;
}
const tap = (world) => { step(world, 1, TAP); step(world); };
const sweepTicks = (secs) => Math.round(secs / TICK) + 1;

test('the numbers', () => {
  assert.equal(MISSILE_LOCKS, 6);
  assert.equal(MISSILE_DMG, 6);
});

test('a tap under the missiles power starts the sweep; without the power, or with the key held on, it does not', () => {
  const world = armed();
  column(world, 2);
  world.ship.power = { kind: 'rapid', left: 60 };
  tap(world);
  assert.equal(world.ship.lock, null, 'no power, no sweep');
  world.ship.power = { kind: MISSILES, left: 600 };
  step(world, 1, TAP);
  assert.ok(world.ship.lock, 'a tap starts it');
  step(world, 20, TAP);
  assert.equal(flying(world).length, 0, 'the key held on is no second tap');
});

test('targets in the column lock one every LOCK_SECS, nearest first, up to MISSILE_LOCKS; one outside the column is passed over', () => {
  const world = armed();
  const list = column(world, MISSILE_LOCKS + 2);
  const aside = addAlien(world, SHIP.x + LOCK_HALF_W + 400, 720, { hp: LOTS });
  step(world, 1, TAP);
  assert.deepEqual(world.ship.lock.ids, [`a${list[0].id}`], 'one at once, the nearest');
  step(world, sweepTicks(2 * LOCK_SECS) - 1);
  assert.equal(world.ship.lock.ids.length, 3, 'one more each LOCK_SECS');
  assert.ok(!world.ship.lock.ids.includes(`a${aside.id}`));
  for (let i = 0; i < sweepTicks(MISSILE_LOCKS * LOCK_SECS) && world.ship.lock; i++) step(world);
  assert.equal(world.ship.lock, null, 'the cap launched them');
  assert.equal(flying(world).length, MISSILE_LOCKS);
  assert.equal(drain(world).filter((e) => e.type === 'lockOn').length, MISSILE_LOCKS);
});

test('a second tap sends one missile at each lock, none when nothing is locked', () => {
  const world = armed();
  const list = column(world, 2);
  step(world, sweepTicks(LOCK_SECS), TAP);
  step(world);
  drain(world);
  step(world, 1, TAP);
  assert.equal(world.ship.lock, null);
  const m = flying(world);
  assert.equal(m.length, 2);
  assert.deepEqual(m.map((s) => s.targetId).sort(), list.map((a) => `a${a.id}`).sort());
  assert.equal(ofType(drain(world), 'missileLaunch').length, 2);
  const empty = armed();
  holdAlien(empty, 100, 300, LOTS); // far from the column
  step(empty, 1, TAP);
  step(empty);
  step(empty, 1, TAP);
  assert.equal(empty.ship.lock, null);
  assert.equal(flying(empty).length, 0, 'no lock, no missile');
});

test('LOCK_MAX_SECS ends the sweep and launches what it has', () => {
  const world = armed();
  column(world, 1);
  step(world, sweepTicks(LOCK_MAX_SECS) - 3, TAP);
  assert.ok(world.ship.lock, 'still sweeping just before');
  step(world, 6);
  assert.equal(world.ship.lock, null);
  assert.equal(flying(world).length, 1);
});

test('a missile steers to its target and hits for MISSILE_DMG; one outside its path is reached', () => {
  const world = armed();
  const [a] = column(world, 1);
  step(world, 1, TAP);
  step(world, 1, TAP);
  step(world);
  step(world, 1, TAP);
  assert.equal(flying(world).length, 1);
  Object.assign(a, { x: SHIP.x + 450, y: 450 }); // the target slid out of a straight path
  seconds(world, 2);
  assert.equal(a.hp, LOTS - MISSILE_DMG);
  assert.equal(flying(world).length, 0, 'spent on it');
});

test('its target dead, a missile turns to the nearest target ahead; with none it flies on', () => {
  const world = armed();
  const [a] = column(world, 1);
  const b = addAlien(world, SHIP.x + 350, 300, { hp: LOTS });
  step(world, 1, TAP);
  step(world, 1, TAP);
  step(world);
  step(world, 1, TAP);
  a.hp = 0;
  seconds(world, 2);
  assert.equal(b.hp, LOTS - MISSILE_DMG, 'the other target took it');
  const alone = armed();
  const [c] = column(alone, 1);
  step(alone, 1, TAP);
  step(alone);
  step(alone, 1, TAP);
  c.hp = 0;
  const [m] = flying(alone);
  const x = m.x;
  step(alone, 10);
  assert.equal(flying(alone).length, 1, 'still flying');
  assert.equal(m.x, x, 'straight on');
});

test('the power displaced drops the sweep; missiles already flying fly on', () => {
  const world = armed();
  column(world, 2);
  step(world, sweepTicks(LOCK_SECS), TAP);
  step(world);
  assert.ok(world.ship.lock.ids.length >= 1);
  drain(world);
  world.ship.power = { kind: 'rapid', left: 60 };
  step(world);
  assert.equal(world.ship.lock, null);
  assert.equal(ofType(drain(world), 'missileLaunch').length, 0, 'no launch');
  const flier = armed();
  column(flier, 1);
  step(flier, 1, TAP);
  step(flier);
  step(flier, 1, TAP);
  flier.ship.power = { kind: 'rapid', left: 60 };
  step(flier, 5);
  assert.equal(flying(flier).length, 1, 'the missile flies on');
});

test('a death mid-sweep clears the locks and nothing is launched at the respawn', () => {
  const world = armed();
  column(world, 3);
  step(world, sweepTicks(LOCK_SECS), TAP);
  assert.ok(world.ship.lock);
  drain(world);
  world.ship.alive = false;
  step(world);
  assert.equal(world.ship.lock, null);
  world.ship.alive = true;
  step(world, 30);
  assert.equal(flying(world).length, 0);
  assert.equal(ofType(drain(world), 'missileLaunch').length, 0);
});

test('the gun fires as usual under the power', () => {
  const world = armed();
  column(world, 1);
  drain(world);
  step(world, Math.round(COOLDOWN / TICK) + 2, FIRE);
  const fired = ofType(drain(world), 'fire').filter((e) => e.side === 'ship');
  assert.equal(fired.length, 2, 'a bolt now and one after the cooldown');
  assert.ok(fired.every((e) => e.power === MISSILES));
});
