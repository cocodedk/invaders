import { test } from 'node:test';
import assert from 'node:assert/strict';
import { THORNS_T } from '../../src/core/trophy.js';
import { THORNS_R, THORNS_DPS, stepThorns } from '../../src/core/trophy-thorns.js';
import { POWER_TIME } from '../../src/core/powerups.js';
import { ALIEN_R, TICK } from '../../src/core/kinds.js';
import { launched, turret, put } from './course-kit.js';
import { step, holdAlien, addAlien } from './world-kit.js';

// A hedge's trophy: under 'thorns' every enemy body within THORNS_R of the glider takes THORNS_DPS a second, through the shot's hurt path.
const LOTS = 1000;
const TICKS = 30;
const flown = (spawns = [], power = { kind: THORNS_T, left: POWER_TIME }) => {
  const w = launched(spawns, { starts: ['line', 'lasso', 'brush'], fireMult: 0 });
  Object.assign(w.ship, { x: 900, y: 800, invuln: Infinity, cooldown: Infinity, power });
  return w;
};
const burnt = (a) => LOTS - a.hp;
const expected = THORNS_DPS * TICKS * TICK;

test('a body within THORNS_R takes THORNS_DPS a second, one beyond it takes none', () => {
  const w = flown();
  const inside = holdAlien(w, 0, 0, LOTS);
  const far = addAlien(w, 0, 0, { hp: LOTS });
  Object.assign(inside, { x: w.ship.x + THORNS_R, y: w.ship.y });
  Object.assign(far, { x: w.ship.x + THORNS_R + ALIEN_R + 40, y: w.ship.y });
  step(w, TICKS);
  assert.ok(Math.abs(burnt(inside) - expected) <= 1, `burnt ${burnt(inside)}, expected about ${expected}`);
  assert.equal(burnt(far), 0);
});

test('a ground object that stands within the ring is hurt, one beyond it is not', () => {
  const w = flown([turret(900, LOTS), turret(100, LOTS)]);
  step(w);
  const [near, far] = w.course.ground;
  put(w, near, 800 - THORNS_R / 2);
  put(w, far, 800 - THORNS_R / 2);
  Object.assign(near, { x: 900 });
  Object.assign(far, { x: 100 });
  step(w, TICKS);
  assert.ok(Math.abs(burnt(near) - expected) <= 1);
  assert.equal(burnt(far), 0);
});

test('a boss part that takes no damage takes none, an armoured one takes the shot\'s quarter', () => {
  const w = flown();
  const part = (o) => ({ part: true, x: w.ship.x, y: w.ship.y - 50, w: 100, h: 40, hp: LOTS, ...o });
  w.boss = { kind: 'mothership', enter: 0, dying: null, phase: 0, x: w.ship.x, y: 0, hp: 2 * LOTS, maxHp: 2 * LOTS, parts: [part({ id: 1 }), part({ id: 2, armor: true }), part({ id: 3, weak: true, x: 0, y: 0 })] }; // a weak point far away, so the plates are not cracked open
  for (let i = 0; i < TICKS; i++) stepThorns(w, TICK); // the boss's own step needs its whole data: only the ring is under test
  const [hull, armoured] = w.boss.parts;
  assert.equal(burnt(hull), 0, 'a bare hull');
  assert.ok(burnt(armoured) > 0 && burnt(armoured) < expected, `armour turns each point into a fraction: ${burnt(armoured)}`);
});

test('without the power the same body takes nothing', () => {
  const w = flown([], null);
  const a = holdAlien(w, 0, 0, LOTS);
  Object.assign(a, { x: w.ship.x, y: w.ship.y - 20 });
  step(w, TICKS);
  assert.equal(burnt(a), 0);
});
