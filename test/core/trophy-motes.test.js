import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOTES_T, COIL_T } from '../../src/core/trophy.js';
import { MOTE_N, MOTE_COOL, MOTE_DMG, MOTE_LIFE, moteShots } from '../../src/core/trophy-motes.js';
import { POWER_TIME } from '../../src/core/powerups.js';
import { TICK } from '../../src/core/kinds.js';
import { launched, col } from './course-kit.js';
import { step, seconds, holdAlien, addAlien } from './world-kit.js';

// The Flock's trophy: under 'motes' MOTE_N motes circle the glider; every MOTE_COOL s one darts at the nearest target in view as a homing
// shot of MOTE_DMG, and with no target they only circle.
const LOTS = 1000;
const flown = (power = { kind: MOTES_T, left: POWER_TIME }) => {
  const w = launched([], { starts: ['line', 'lasso', 'brush'], fireMult: 0 });
  Object.assign(w.ship, { x: 900, y: 900, fromX: 900, fromY: 900, invuln: Infinity, cooldown: Infinity, power });
  return w;
};
const darting = (w) => moteShots(w);
const burnt = (a) => LOTS - a.hp;

test('MOTE_N motes circle the glider, and none without the power', () => {
  const w = flown();
  step(w);
  assert.equal(w.ship.motes.length, MOTE_N);
  w.ship.power = null;
  step(w);
  assert.deepEqual(w.ship.motes, []);
});

test('every MOTE_COOL s one mote darts at the nearest target in view, a homing shot of MOTE_DMG', () => {
  const w = flown();
  const near = holdAlien(w, 900, 600, LOTS);
  const far = addAlien(w, 300, 300, { hp: LOTS });
  seconds(w, MOTE_COOL - 2 * TICK);
  assert.equal(darting(w).length, 0, 'not before the wait');
  seconds(w, 4 * TICK);
  const [m] = darting(w);
  assert.ok(m, 'one darted');
  assert.equal(m.dmg, MOTE_DMG);
  assert.equal(m.targetId, `a${near.id}`, 'the nearest');
  assert.equal(darting(w).length, 1);
  seconds(w, MOTE_LIFE);
  assert.ok(burnt(near) >= MOTE_DMG, 'it hurt what it was sent at');
  assert.equal(burnt(far) % MOTE_DMG, 0);
});

test('a mote steers to its target', () => {
  const w = flown();
  const a = holdAlien(w, 1500, 700, LOTS);
  seconds(w, MOTE_COOL + 0.1);
  seconds(w, MOTE_LIFE);
  assert.ok(burnt(a) >= MOTE_DMG, 'it found a target off its line');
});

test('with no target in view no mote darts', () => {
  const w = flown();
  seconds(w, 3 * MOTE_COOL);
  assert.equal(darting(w).length, 0);
  assert.equal(w.ship.motes.length, MOTE_N);
});

test('a mote\'s kill of a dragon drops the coil', () => {
  const w = launched([{ kind: 'air', at: 0, role: 'u', path: 'dragon', x: col(0.5), pattern: 'heavy' }], { starts: ['line', 'lasso', 'brush'], fireMult: 0 });
  Object.assign(w.ship, { x: 900, y: 900, fromX: 900, fromY: 900, invuln: Infinity, cooldown: Infinity, power: { kind: MOTES_T, left: POWER_TIME } });
  seconds(w, 0.5);
  const head = w.aliens.filter((a) => a.path === 'dragon')[0];
  head.hp = MOTE_DMG;
  seconds(w, 3 * MOTE_COOL);
  assert.ok(w.pickups.some((p) => p.kind === COIL_T), 'the coil fell');
});
