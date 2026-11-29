import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KITES_T } from '../../src/core/trophy.js';
import { KITE_N, KITE_LAG, kitesOf } from '../../src/core/trophy-kites.js';
import { POWER_TIME } from '../../src/core/powerups.js';
import { SHOT_SPEED } from '../../src/core/ship.js';
import { TICK } from '../../src/core/kinds.js';
import { launched } from './course-kit.js';
import { step, seconds, at, FIRE, input } from './world-kit.js';

// The Kite Train's trophy: under 'kites' KITE_N kites trail the glider along its own path, KITE_LAG s apart, and each fires one base bolt on
// each trigger pull.
const LAG_TICKS = Math.round(KITE_LAG / TICK);
const flown = (power = { kind: KITES_T, left: POWER_TIME }) => {
  const w = launched([], { starts: ['line', 'lasso', 'brush'], fireMult: 0 });
  Object.assign(w.ship, { x: 300, y: 900, fromX: 300, fromY: 900, invuln: Infinity, power });
  return w;
};
const fly = (w, x) => step(w, 1, at(x, 900));

test('the kites follow the glider along its own path, KITE_LAG s apart each', () => {
  const w = flown();
  const trail = [];
  for (let i = 0; i < 6 * KITE_N * LAG_TICKS; i++) {
    fly(w, 300 + i * 4);
    trail.push(w.ship.x);
  }
  const k = kitesOf(w.ship);
  assert.equal(k.length, KITE_N);
  k.forEach((p, i) => assert.equal(p.x, trail[trail.length - 1 - (i + 1) * LAG_TICKS], `kite ${i}`));
});

test('no kites without the power, and the path is forgotten', () => {
  const w = flown();
  for (let i = 0; i < 4 * KITE_N * LAG_TICKS; i++) fly(w, 300 + i);
  w.ship.power = null;
  step(w);
  assert.deepEqual(kitesOf(w.ship), []);
  assert.deepEqual(w.ship.kitePath, []);
});

test('each kite fires one base bolt on each trigger pull, beside the glider\'s own', () => {
  const w = flown();
  for (let i = 0; i < 4 * KITE_N * LAG_TICKS; i++) fly(w, 300 + i * 4);
  w.ship.cooldown = 0;
  const before = w.shots.length;
  step(w, 1, input({ fire: true, target: { x: w.ship.x + 4, y: 900 } }));
  const fresh = w.shots.slice(before);
  assert.equal(fresh.length, 1 + KITE_N);
  assert.ok(fresh.every((s) => s.pattern === 'shot' && s.vx === 0 && s.vy === -SHOT_SPEED && s.dmg === 1));
  assert.equal(w.ship.cooldown > 0, true, 'one pull, one volley');
  seconds(w, 0);
});

test('in the plain gun no kite fires', () => {
  const w = flown(null);
  w.ship.cooldown = 0;
  const before = w.shots.length;
  step(w, 1, FIRE);
  assert.equal(w.shots.length - before, 1);
});
